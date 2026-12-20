export type DingliStatusCategory = 'ACTIVE' | 'HOLD' | 'CLOSED' | 'ORDER';

export interface DingliLineItem {
  id?: string;
  product: string;
  modelNumber: string;
  platformHeight: string;
  qty: number;
  value: number;
  specifications?: string;
}

export interface DingliQuotationRecord {
  id: string;
  srNo: number;
  salesPerson: string; // 'Unassigned' for newly fetched > 2026-10-08
  quotNo: string;
  quotDate: string; // YYYY-MM-DD
  customerName: string;
  contactPerson: string;
  contactNo: string;
  mailId: string;
  place: string;
  product: string;
  modelNumber: string;
  platformHeight: string;
  qty: number;
  value: number; // Offered Price / UPR Offered total
  expectedPoValue: number;
  poExpectedBy: string;
  status: string;
  statusCategory: DingliStatusCategory;
  remarks: string;
  source: 'GOOGLE_SHEET_SEED' | 'GMAIL_DINGLI_FETCH' | 'MANUAL_ENTRY';
  isPriorityFollowup?: boolean;
  pdfAttachmentName?: string;
  emailMessageId?: string;
  emailReplyMessageId?: string;
  emailReferences?: string[];
  emailSenderEmail?: string;
  loopToEmails?: string[];
  loopCcEmails?: string[];
  emailThreadSubject?: string;
  specifications?: string;
  costBreakdown?: string;
  pdfParsedAt?: string;
  leadId?: string;
  lastFollowupAt?: string;
  followupCount?: number;
  lastFollowupTemplate?: 'STATUS_CHECK' | 'TECH_SUPPORT' | 'ADDITIONAL_SUPPORT';
  followupLogs?: Array<{
    sentAt: string;
    toEmail: string;
    templateType: string;
    subject: string;
    senderEmail: string;
  }>;
  lineItems: DingliLineItem[];
  createdAt?: string;
  updatedAt?: string;
}

type RawRow = [
  number, // srNo
  string, // salesPerson
  string, // quotNo
  string, // quotDate YYYY-MM-DD
  string, // product
  string, // modelNumber
  string, // platformHeight
  number, // uprOffered
  string, // customerName
  string, // contactPerson
  string, // contactNo
  string, // email
  string, // place
  string, // status
  string, // remarks
  boolean? // inSheet6
];

// Cutoff date from the uploaded Google Sheet (Row 179: DAP/SAL/SQ-26/00530 dated 08-10-2026)
export const DINGLI_SHEET_CUTOFF_DATE = '2026-10-08';

function formatPoDatePlusDays(quotDateStr: string, days = 18): string {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(quotDateStr) ? new Date(`${quotDateStr}T00:00:00Z`) : new Date();
  if (isNaN(base.getTime())) return '';
  base.setUTCDate(base.getUTCDate() + days);
  const dd = String(base.getUTCDate()).padStart(2, '0');
  const mm = String(base.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = base.getUTCFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export function classifyDingliStatus(statusText: string, remarksText: string): DingliStatusCategory {
  const combined = `${statusText} ${remarksText}`.toLowerCase();
  if (/\border\s*(received|recd|confirmed)\b/i.test(combined)) {
    return 'ORDER';
  }
  if (
    /\b(cancel|not\s*requir|order\s*gone|purchased\s*(some|directly|used|from)|china|chinese|other\s*dealer|higher\s*price|no\s*budget|not\s*responding|no\s*responce|used\s*machine|fulfilled\s*by\s*another|lost|closed)\b/i.test(
      combined
    )
  ) {
    return 'CLOSED';
  }
  if (/\b(hold|deferred?)\b/i.test(combined)) {
    return 'HOLD';
  }
  return 'ACTIVE';
}

// Complete extracted rows (5..180, excluding blank spacer row 47) from the user's Dingli Google Sheet ("Customer List" + Sheet6 priority markers)
const RAW_SHEET_ROWS: RawRow[] = [
  [1, 'Akshay Pashan', 'DAWPIL/226', '2025-11-22', 'Scissor Lift', 'JCPT1012AC+', '8 Mtr', 1311008.00, 'UNO Mindarika Pvt Ltd', 'Ritesh Kharpus', '9923867968', 'rkharpas@mindalika.net', 'Pune', 'Require platform ht 10 mtr', 'Enquiry Hold', false],
  [2, 'Akshay Pashan', 'DAWPIL/226', '2025-11-22', 'Scissor Lift', 'S1212AC+', '10 Mtr', 1320473.00, 'UNO Mindarika Pvt Ltd', 'Ritesh Kharpus', '9923867968', '', 'Pune', 'Demo required', 'Enquiry Hold', false],
  [3, 'Akshay Pashan', 'DAWPIL/249', '2025-12-06', 'Scissor Lift', 'S1412AC+', '11.8 Mtr', 1659504.00, 'The Orchid Hotel', 'Appasaheb Bhosale', '9765411051', 'chiefeng.pune@orchidhotel.com', 'Pune', 'Demo required', 'Enquiry Cancel', false],
  [4, 'Akshay Pashan', 'DAWPIL/249', '2025-12-06', 'Scissor Lift', 'S1614AC+', '13.7 Mtr', 1918803.00, 'The Orchid Hotel', 'Appasaheb Bhosale', '9765411051', 'chiefeng.pune@orchidhotel.com', 'Pune', 'Demo required', 'Enquiry Cancel', false],
  [5, 'Akshay Pashan', 'DAWPIL/235', '2025-12-23', 'Scissor Lift', 'JCPT2223DC', '20 Mtr', 9540250.00, 'Taj Hotel - Delhi', '', '', '', 'Chennai', 'Reseller, under discussion', 'Not Responding', false],
  [6, 'Akshay Pashan', 'DAWPIL/318', '2025-12-26', 'Vertical Mast', 'AMWP8-1200', '6 Mtr', 1079240.00, 'MEL MHE Mobility', 'SUNIL K GOPALAN', '9822775764', 'sunilgopalan@melmhemobility.com', 'Pune', 'Not required', 'Cancel', false],
  [7, 'Akshay Pashan', 'DAWPIL/318', '2025-12-26', 'Scissor Lift', 'S0807AC+', '5.8 Mtr', 875384.00, 'MEL MHE Mobility', 'SUNIL K GOPALAN', '9822775764', 'sunilgopalan@melmhemobility.com', 'Pune', 'Higher Price', 'Cancel', false],
  [8, 'Akshay Pashan', 'DAWPIL/319', '2025-12-26', 'Scissor Lift', 'S0807AC+', '5.8 Mtr', 875384.00, 'Shubham EPC', 'Basavaraj Gheji', '8805729600', 'basavaraj.gheji@shubham.biz', 'Pune', '', 'Not Responding', false],
  [9, 'Akshay Pashan', 'DAWPIL/323', '2025-12-30', 'AWP', 'GTWY12.5-2100', '10.5 Mtr', 702438.00, 'Cady Renewtech', 'Raman', '8668779539', 'itsolutions@cadyrenewtech.in', 'Pune', '', 'Higher Price', false],
  [10, 'Akshay Pashan', 'DAWPIL/324', '2025-12-30', 'Vertical Mast', 'AMWP11.5-8200AC', '9.2 Mtr', 2268854.00, 'KP Enterprises', 'Kiran Patil', '7744002663', 'kpfitter999@gmail.com', 'Pune', '', 'Used Machine require', false],
  [11, 'Akshay Pashan', 'DAP/SAL/SQ-25/00234', '2026-02-27', 'Scissor Lift', 'S0807AC+', '6 Mtr', 946436.20, 'Adhia & Sons', 'Tanmay Adhia', '7020257497', 'adhiaandsonspune@gmail.com', 'Wagholi', '', '(28-7-26) He wanted rental inquiry for scissor lift and boom lift only. He going to confirm order qty for more discount. We have offered S1612AC+ - 22 Lac Including GST ++', false],
  [12, 'Akshay Pashan', 'DAP/SAL/SQ-25/00234', '2026-02-27', 'Scissor Lift', 'S1412AC+', '12 Mtr', 1659504.05, 'Adhia & Sons', 'Tanmay Adhia', '7020257497', 'adhiaandsonspune@gmail.com', 'Wagholi', '', '(28-7-26) He wanted rental inquiry for scissor lift and boom lift only. He going to confirm order qty for more discount. We have offered S1612AC+ - 22 Lac Including GST ++', false],
  [13, 'Akshay Pashan', 'DAP/SAL/SQ-25/00238', '2026-02-28', 'Scissor Lift', 'S1212ac+', '10 Mtr', 1331972.55, 'Synergia', 'Shahaji khaire', '8390323411', 'shahajikhaire007@gmail.com', 'Pune', 'Towable Scissor Lift', 'Enquiry hold', true],
  [14, 'Akshay Pashan', 'DAP/SAL/SQ-25/00251', '2026-03-06', 'Vertical Mast', 'S1212ac+', '10 Mtr', 2268853.40, 'Synergia', 'Shahaji khaire', '8390323411', 'shahajikhaire007@gmail.com', 'Pune', 'Towable Scissor Lift', 'Enquiry hold', true],
  [15, 'Akshay Pashan', 'DAP/SAL/SQ-25/00235', '2026-02-27', 'Boom lift', 'BT24CMRT2', '22 Mtr', 8038225.15, 'MV Sugar', 'Ranjit Shinde', '9850684355', 'ranjitshindemail@gmail.com', 'MV Sugar', '', 'Enquiry cancel', true],
  [16, 'Akshay Pashan', 'DAP/SAL/SQ-25/00235', '2026-02-27', 'Scissor Lift', 'JCPT1823RTL', '16 Mtr', 5459769.90, 'MV Sugar', 'Ranjit Shinde', '9850684355', 'ranjitshindemail@gmail.com', 'MV Sugar', '', 'Enquiry cancel', true],
  [17, 'Akshay Pashan', 'DAP/SAL/SQ-25/00272', '2026-03-17', 'Boom lift', 'BA16NE', '14 Mtr', 4298000.00, 'Merck', 'Kalpesh Patil', '7795970856', 'kalpesh.patil@merckgroup.com', 'Patalganga', '', 'Enquiry hold', true],
  [18, 'Akshay Pashan', 'DAP/SAL/SQ-25/00284', '2026-03-26', 'Scissor Lift', 'S1612AC+', '14 Mtr', 1918802.60, 'Titan', 'Santosh Jogdand', '9145009545', '', 'Pune', '', 'Enquiry cancel', false],
  [19, 'Akshay Pashan', 'DAP/SAL/SQ-25/00266', '2026-03-14', 'Scissor Lift', 'JCPT0607DCH', '3.6 Mtr', 655633.40, 'Vedant', 'Umesh Rathod', '9022618982', 'vedantlift@gmail.com', 'Pune', '', 'Enquiry cancel', false],
  [20, 'Akshay Pashan', 'DAP/SAL/SQ-25/00281', '2026-03-23', 'Boom lift', 'BT16CRT2', '14 Mtr', 4991478.40, 'Harsh Construction', 'Pravin Khardekar', '8530866672', 'maintenance@hcpl.co.in', 'Nashik', '', 'Order gone to SANY due to lowest prices', false],
  [21, 'Akshay Pashan', 'DAP/SAL/SQ-25/00293', '2026-03-30', 'Boom lift', 'BT16CERT', '14 Mtr', 6562996.96, 'Harsh Construction', 'Pravin Khardekar', '8530866672', 'maintenance@hcpl.co.in', 'Nashik', '', 'Order gone to SANY due to lowest prices', false],
  [22, 'Akshay Pashan', 'DAP/SAL/SQ-25/00260', '2026-03-11', 'Scissor Lift', 'S1012AC+', '8 Mtr', 1359107.95, 'BG Shirke', 'Dnyanesh Kale', '9359724459', '', 'Pune', '', 'Order gone to JCB due to lowest prices', false],
  [23, 'Akshay Pashan', 'DAP/SAL/SQ-25/00260', '2026-03-11', 'Scissor Lift', 'S1212AC+', '10 Mtr', 1320472.55, 'BG Shirke', 'Deshpande', '9049004132', 'msdeshpande@shirke.co.in', 'Pune', '', 'Order gone to JCB due to lowest prices', false],
  [24, 'Akshay Pashan', 'DAP/SAL/SQ-25/00300', '2026-03-31', 'Boom lift', 'BA18CERT2', '16 Mtr', 7078258.64, 'Harsh Construction', 'Pravin Khardekar', '8530866672', 'maintenance@hcpl.co.in', 'Nashik', '', 'Order gone to SANY due to lowest prices', false],
  [25, 'Akshay Pashan', 'DAP/SAL/SQ-26/00032', '2026-04-17', 'Scissor Lift', 'S0807AC+', '6 Mtr', 951073.00, 'Air Technics MEP Consult', 'Shankar Ghime', '9730014130', 'sgghime@gmail.com', 'Nagpur', '', 'Their contractor want machine, they have forwarded our offer to them', true],
  [26, 'Akshay Pashan', 'DAP/SAL/SQ-26/00060', '2026-04-24', 'Scissor Lift', 'S1412AC+', '11.8 Mtr', 1667635.00, 'Sp Equipment And Engineering Solution', 'Prashant Gund', '9325459645', 'spequipmentengineering@gmail.com', 'Pune', '', 'Client is visiting to us by 25th September', false],
  [27, 'Akshay Pashan', 'DAP/SAL/SQ-26/00060', '2026-04-24', 'Boom lift', 'BA16NE', '14 Mtr', 4234320.00, 'Sp Equipment And Engineering Solution', 'Prashant Gund', '9325459645', 'spequipmentengineering@gmail.com', 'Pune', '', 'Client is visiting to us by 26th September', false],
  [28, 'Akshay Pashan', 'DAP/SAL/SQ-26/00063', '2026-04-24', 'Scissor Lift', 'S1412AC+', '11.8 Mtr', 1667635.00, 'SK Engineering & Solution', 'Pappu Karanjekar', '8600298615', 'pappukaranjekar87@gmail.com', 'Talawade', '', 'They purchased used DINGLI machine from China at lowest price', false],
  [29, 'Akshay Pashan', 'DAP/SAL/SQ-26/00064', '2026-04-24', 'Scissor Lift', 'S1412AC+', '11.8 Mtr', 1667635.00, 'SD Engineering Solution', 'Santosh Darekar', '9503021906', 'sdengineeringsolution2023@gmail.com', 'Pimpri Chinchwad', '', 'Enquiry cancel', false],
  [30, 'Akshay Pashan', 'DAP/SAL/SQ-26/00066', '2026-04-24', 'Scissor Lift', 'S1212ac+', '10 Mtr', 1350000.00, 'AR CRANE SERVICE', 'Rehman', '8291369550', 'arcraneservice013@gmail.com', 'Navi Mumbai', '', 'They purchased some other Chinese brand at lowest price', false],
  [31, 'Akshay Pashan', 'DAP/SAL/SQ-26/00066', '2026-04-24', 'AWP', 'GTWY14-2100', '12 Mtr', 750000.00, 'AR CRANE SERVICE', 'Rehman', '8291369550', 'arcraneservice013@gmail.com', 'Navi Mumbai', '', 'They purchased some other Chinese brand at lowest price', false],
  [32, 'Akshay Pashan', 'DAP/SAL/SQ-26/00067', '2026-04-24', 'Vertical Mast', 'AMWP11.5-8200AC', '9.20 Mtr', 2279970.00, 'Bharti Real Estate', 'Bhupender Jangra', '9999614681', 'bhupender.jangra@bharticare.com', 'Delhi', '', 'Dingli machine purchased from UP dealer', false],
  [33, 'Akshay Pashan', 'DAP/SAL/SQ-26/00066', '2026-04-24', 'Scissor Lift', 'S1612AC+', '13.70 Mtr', 1928203.00, 'Adarsh Engineer', 'Dhananjay MORE', '9588442373', 'sales@adharshengineer.com', 'Nashik', '', 'NO REQUIRE', false],
  [34, 'Akshay Pashan', 'DAP/SAL/SQ-26/00070', '2026-04-24', 'Scissor Lift', 'JCPT0607C', '3.90 Mtr', 346431.00, 'NEXZU', 'Navnath Dendage', '8956347887', 'quality1@nexzu.co.uk', 'Pune', '', 'project is currently on hold', true],
  [35, 'Akshay Pashan', 'DAP/SAL/SQ-26/00071', '2026-04-24', 'Scissor Lift', 'S1612AC+', '13.70 Mtr', 2095000.00, 'Haldirams Food International Pvt Ltd.', 'Ajinkya Gadge', '8459390976', 'ajinkya.gadge@haldiram.com', 'Nagpur', '15-09-2026', 'matter under discussion', false],
  [36, 'Akshay Pashan', 'DAP/SAL/SQ-26/00072', '2026-04-24', 'Scissor Lift', 'S1212ac+', '10 Mtr', 1326912.00, 'Deepak Crane Service', 'Deepak Yadav', '7738287315', 'deepakcrane@gmail.com', 'Thane', '15-09-2026', 'NOT REQUIRE', true],
  [37, 'Akshay Pashan', 'DAP/SAL/SQ-26/00073', '2026-04-24', 'AWP', 'GTWY14-2100', '12 Mtr', 705395.00, 'Chakole Industries', 'Sachin Patil', '9284947479', 'chairman@chakoleindustries.com', 'Nashik', '15-09-2026', 'NOT REQUIRE', false],
  [38, 'Akshay Pashan', 'DAP/SAL/SQ-26/00074', '2026-04-24', 'Scissor Lift', 'S1212ac+', '10 Mtr', 1266597.00, 'Perfect Lifters', 'Anil Handal', '9527695151', 'handalanil@gmail.com', 'Pimpri-Chinchwad', '15-09-2026', 'NO RESPONCE', false],
  [39, 'Akshay Pashan', 'DAP/SAL/SQ-26/00075', '2026-04-25', 'Boom lift', 'BA16NE', '14.30 Mtr', 4234230.00, 'Harsh constructions', 'Pravin Khardekar', '8530866672', 'aware@hcpl.co.in', 'Nashik', '', 'Enquiry Hold / Review', false],
  [40, 'Akshay Pashan', 'DAP/SAL/SQ-26/00075', '2026-04-25', 'Boom lift', 'BA18NE', '16 Mtr', 4820508.00, 'Harsh constructions', 'Pravin Khardekar', '8530866672', 'aware@hcpl.co.in', 'Nashik', '', 'Enquiry Hold / Review', false],
  [41, 'Akshay Pashan', 'DAP/SAL/SQ-26/00076', '2026-04-25', 'Boom lift', 'BT41RT', '39.54 Mtr', 14331240.00, 'Hare Krishna Movement', 'Krishnan P', '8056058471', 'krishnan.p@hkmjaipur.org', 'Jaipur', '', '', false],
  [42, 'Akshay Pashan', 'DAP/SAL/SQ-26/00077', '2026-04-25', 'AWP', 'GTWY14-2100DC', '12 Mtr', 705395.00, 'RETROFIT', 'Shirish Ghadge', '9921185509', 'shirishghadge07@gmail.com', 'Pune', '', 'NOT REQUIRE', false],
  [44, 'Akshay Pashan', 'DAP/SAL/SQ-26/00079', '2026-04-25', 'Scissor Lift', 'S1212ac+', '10 Mtr', 1326912.00, 'Indo Infra Solution LLP', 'Satish Dhotre', '8454008830', 'indoinfrasolution@gmail.com', 'Mumbai', '', 'Enquiry cancel', false],
  [45, 'Akshay Pashan', 'DAP/SAL/SQ-26/00079', '2026-04-25', 'AWP', 'GTWY12.5-2100DC', '10.50 Mtr', 688272.00, 'Indo Infra Solution LLP', 'Satish Dhotre', '8454008830', 'indoinfrasolution@gmail.com', 'Mumbai', '', 'Enquiry cancel', false],
  [46, 'Akshay Pashan', 'DAP/SAL/SQ-26/00080', '2026-04-25', 'Scissor Lift', 'JCPT2212DC', '20 Mtr', 9848850.00, 'Archer Cranes LLP.', 'Ashish Charlu', '9820396863', 'ashish.c@archercranes.com', 'Mumbai', '', '', false],
  [47, 'Akshay Pashan', 'DAP/SAL/SQ-26/00080', '2026-04-25', 'Scissor Lift', 'JCPT2814DC', '26 Mtr', 39389485.00, 'Archer Cranes LLP.', 'Ashish Charlu', '9820396863', 'ashish.c@archercranes.com', 'Mumbai', '', 'Call after rain season in October', false],
  [48, 'Akshay Pashan', 'DAP/SAL/SQ-26/00080', '2026-04-25', 'Scissor Lift', 'S1212ac+', '10 Mtr', 1326912.00, 'Archer Cranes LLP.', 'Ashish Charlu', '9820396863', 'ashish.c@archercranes.com', 'Mumbai', '', '', false],
  [49, 'Akshay Pashan', 'DAP/SAL/SQ-26/00082', '2026-04-25', 'AWP', 'GTWY14-2100DC', '12 Mtr', 725000.00, 'ULTRA CORPOTECH PVT. LTD', 'Chandrashekhar Singh', '9767107876', 'ssingh@ultracorpotech.com', 'Pune', '', 'Not Require. If require will contact us.', false],
  [50, 'Akshay Pashan', 'DAP/SAL/SQ-26/00082', '2026-04-25', 'Scissor Lift', 'S0807AC+', '5.8 Mtr', 951073.00, 'ULTRA CORPOTECH PVT. LTD', 'Chandrashekhar Singh', '9767107876', 'ssingh@ultracorpotech.com', 'Pune', '', 'Not Require. If require will contact us.', false],
  [51, 'Akshay Pashan', 'DAP/SAL/SQ-26/00083', '2026-04-25', 'AWP', 'GTWY14-2100DC', '12 Mtr', 705395.00, 'Kaushbh Construction', 'Kaustubh Rathi', '9175195566', 'kaustubhrathi@kaustubhconstruction.com', 'Nashik', '', 'Purchase plan cancelled', false],
  [52, 'Akshay Pashan', 'DAP/SAL/SQ-26/00083', '2026-04-25', 'Boom Lift', 'BT16CRT2', '14.33 Mtr', 5015934.00, 'Kaushbh Construction', 'Kaustubh Rathi', '9175195566', 'kaustubhrathi@kaustubhconstruction.com', 'Nashik', '', 'Purchase plan cancelled', false],
  [53, 'Akshay Pashan', 'DAP/SAL/SQ-26/00083', '2026-04-25', 'Scissor Lift', 'S1412AC+', '11.8 Mtr', 1667635.00, 'Kaushbh Construction', 'Kaustubh Rathi', '9175195566', 'kaustubhrathi@kaustubhconstruction.com', 'Nashik', '', 'Purchase plan cancelled', false],
  [54, 'Akshay Pashan', 'DAP/SAL/SQ-26/00092', '2026-04-28', 'Scissor Lift', 'S1612AC+', '13.7 Mtr', 1928203.00, 'Skyline Enterprises', 'Swapnil Jadhav', '7756024611', 'swapniljadhav1417@gmail.com', 'Pune', '', 'Not Require. If require will contact us.', false],
  [55, 'Akshay Pashan', 'DAP/SAL/SQ-26/00092', '2026-04-28', 'Scissor Lift', 'JCPT1823RTL', '16 Mtr', 5349337.00, 'Skyline Enterprises', 'Swapnil Jadhav', '7756024611', 'swapniljadhav1417@gmail.com', 'Pune', '', 'Not Require. If require will contact us.', false],
  [56, 'Akshay Pashan', 'DAP/SAL/SQ-26/00094', '2026-04-28', 'Boom Lift', 'BA16NE', '14.3 Mtr', 4234230.00, 'SK Engineering & Solution', 'Pappu Karanjekar', '8600298615', 'pappukaranjekar87@gmail.com', 'Talawade', '', 'Machine purchased directly from China', false],
  [57, 'Akshay Pashan', 'DAP/SAL/SQ-26/00100', '2026-04-29', 'Scissor Lift', 'S1612AC+', '13.7 Mtr', 1928203.00, 'Date Lifters', 'Akhay Date', '8055991616', 'datelifters@gmail.com', 'Parner', '', 'Machine purchased directly from China', false],
  [58, 'Akshay Pashan', 'DAP/SAL/SQ-26/00100', '2026-04-29', 'Scissor Lift', 'JCPT1823DCL', '16 Mtr', 5687331.00, 'Date Lifters', 'Akhay Date', '8055991616', 'datelifters@gmail.com', 'Parner', '', 'Machine purchased directly from China', false],
  [59, 'Akshay Pashan', 'DAP/SAL/SQ-26/00108', '2026-04-30', 'Boom Lift', 'BA24CERT2', '22.27 Mtr', 9215288.04, 'Haldirams Food International Pvt Ltd.', 'Ajinkya Gadge', '8459390976', 'ajinkya.gadge@haldiram.com', 'Nagpur', '', '', false],
  [60, 'Akshay Pashan', 'DAP/SAL/SQ-26/00141', '2026-05-11', 'Scissor Lift', 'S1012AC+', '8 Mtr', 1398258.00, 'Sneha Enterprises', 'Sukumar Pattanyak', '9561166135', 'snehaenterprises17@gmail.com', 'Pune', '', 'Purchase plan cancelled', false],
  [61, 'Akshay Pashan', 'DAP/SAL/SQ-26/00141', '2026-05-11', 'Scissor Lift', 'S1212ac+', '10 Mtr', 1326912.00, 'Sneha Enterprises', 'Sukumar Pattanyak', '9561166135', 'snehaenterprises17@gmail.com', 'Pune', '', 'Purchase plan cancelled', false],
  [62, 'Akshay Pashan', 'DAP/SAL/SQ-26/00141', '2026-05-11', 'Scissor Lift', 'S1412AC+', '11.8 Mtr', 1667635.00, 'Sneha Enterprises', 'Sukumar Pattanyak', '9561166135', 'snehaenterprises17@gmail.com', 'Pune', '', 'Purchase plan cancelled', false],
  [63, 'Akshay Pashan', 'DAP/SAL/SQ-26/00155', '2026-05-14', 'Boom Lift', 'BA16CERT2', '14 Mtr', 5805504.34, 'Mahalaxmi Engineering', 'Rakesh Mishra', '9451608280', 'mahalaxmiengineering49@yahoo.in', 'Bijapur', '', 'Not require', true],
  [64, 'Akshay Pashan', 'DAP/SAL/SQ-26/00155', '2026-05-14', 'Boom Lift', 'BA16NE', '14 Mtr', 4309455.15, 'Mahalaxmi Engineering', 'Rakesh Mishra', '9451608280', 'mahalaxmiengineering49@yahoo.in', 'Bijapur', '', 'Not require', true],
  [65, 'Akshay Pashan', 'DAP/SAL/SQ-26/00156', '2026-05-14', 'Scissor Lift', 'S0807AC+', '5.8 Mtr', 967969.92, 'SD Engineering Solution', 'Santosh Darekar', '9503021906', 'sdengineeringsolution2023@gmail.com', 'Pimpri Chinchwad', '', 'Purchase plan cancelled', false],
  [66, 'Akshay Pashan', 'DAP/SAL/SQ-26/00157', '2026-05-14', 'Scissor Lift', 'S1412AC+', '11.8 Mtr', 1696020.00, 'NLMK India Coating Pvt Ltd.', 'Urvish Agnihotri', '7087505876', 'urvish.agnihotri@in.nlmk.com', 'Chh Sambhaji Nagar', '', 'Order Received', false],
  [67, 'Akshay Pashan', 'DAP/SAL/SQ-26/00162', '2026-05-18', 'Boom Lift', 'AMWP11.5-8200AC', '9.20 Mtr', 2500000.00, 'Haldirams Food International Pvt Ltd.', 'Ajinkya Gadge', '8459390976', 'ajinkya.gadge@haldiram.com', 'Nagpur', '', 'Order confirmed', false],
  [68, 'Akshay Pashan', 'DAP/SAL/SQ-26/00162', '2026-05-18', 'Vertical Mast Lift', 'Amwp13-9200', '10.40 Mtr', 4550000.00, 'Haldirams Food International Pvt Ltd.', 'Ajinkya Gadge', '8459390976', 'ajinkya.gadge@haldiram.com', 'Nagpur', '', 'Order confirmed', false],
  [69, 'Akshay Pashan', 'DAP/SAL/SQ-26/00167', '2026-05-18', 'Boom Lift', 'BA16CRT2', '14.27 Mtr', 5312313.60, 'HP Pelzer Automotive Pvt. Ltd.', 'Manesh Gawali', '9552511161', 'purchase@hp-pelzer.in', 'Chakan', '', 'Machine purchase plan hold', false],
  [70, 'Akshay Pashan', 'DAP/SAL/SQ-26/00167', '2026-05-18', 'Boom Lift', 'BT16CRT2', '14.33 Mtr', 5122656.00, 'HP Pelzer Automotive Pvt. Ltd.', 'Manesh Gawali', '9552511161', 'purchase@hp-pelzer.in', 'Chakan', '', 'Machine purchase plan hold', false],
  [71, 'Akshay Pashan', 'DAP/SAL/SQ-26/00167', '2026-05-18', 'Boom Lift', 'BA16NE', '14.30 Mtr', 4324320.00, 'HP Pelzer Automotive Pvt. Ltd.', 'Manesh Gawali', '9552511161', 'purchase@hp-pelzer.in', 'Chakan', '', 'Machine purchase plan hold', false],
  [72, 'Akshay Pashan', 'DAP/SAL/SQ-26/00177', '2026-05-20', 'Boom Lift', 'BA12NE', '10 Mtr', 4033260.00, 'Innova Rubbers Private Limited', 'Rakesh Baviskar', '9922404280', 'rakesh.baviskar@innovarubbers.com', 'Nashik', '', '', false],
  [73, 'Akshay Pashan', 'DAP/SAL/SQ-26/00194', '2026-05-23', 'Scissor Lift', 'S1212ac+', '10 Mtr', 1355164.80, 'Grasim Industries Limited', 'Mayur Gupta', '6357565120', 'mayur.gupta@adityabirla.com', 'Bharuch', '', 'No Responce on call/mail', true],
  [74, 'Akshay Pashan', 'DAP/SAL/SQ-26/00203', '2026-05-25', 'Scissor Lift', 'S1412AC+', '11.80 Mtr', 1685376.00, 'Archer Cranes LLP', 'Rizwan Bulakhi', '9820883877', 'rizwan@archercranes.co', 'Pune', '', 'Enquiry cancel', false],
  [75, 'Akshay Pashan', 'DAP/SAL/SQ-26/00206', '2026-05-26', 'Scissor Lift', 'S1612AC+', '13.7 Mtr', 1948716.00, 'Celebration Studio', 'Hitesh Pitroda', '9167921264', 'hiteshpitroda193@gmail.com', 'Mumbai', '', 'His customer has no budget for higher amount. Fulfilled by another solution.', false],
  [76, 'Akshay Pashan', 'DAP/SAL/SQ-26/00207', '2026-05-26', 'Scissor Lift', 'S1212ac+', '11.80 Mtr', 1341048.50, 'Shree Industry', 'VIKAS RAJPURKAR', '9821318597', 'shreeindustrykd@gmail.com', 'Mumbai', '', 'No Responce on call/mail', false],
  [77, 'Akshay Pashan', 'DAP/SAL/SQ-26/00208', '2026-05-26', 'Scissor Lift', 'S0807AC+', '6 Mtr', 961191.00, 'Koaba Supply Chain', 'Sahil Mujavar', '9987265403', 'sahil.mujavar@koaba.com', '', '', 'Cancel - He has no budget', false],
  [78, 'Akshay Pashan', 'DAP/SAL/SQ-26/00208', '2026-05-26', 'Scissor Lift', 'S1012AC+', '8 Mtr', 1413153.00, 'Koaba Supply Chain', 'Sahil Mujavar', '9987265403', 'sahil.mujavar@koaba.com', '', '', 'Cancel - He has no budget', false],
  [79, 'Akshay Pashan', 'DAP/SAL/SQ-26/00209', '2026-05-26', 'Scissor Lift', 'S1212ac+', '10 Mtr', 1341048.50, 'Mrityunjaya Seeds Corporation', 'MRITYUNJAYA S', '8660265760', 'mrityunjayaseeds@rediffmail.com', 'Dharwad', '', '', true],
  [80, 'Akshay Pashan', 'DAP/SAL/SQ-26/00211', '2026-05-26', 'Scissor Lift', 'S1212ac+', '10 Mtr', 1341048.50, 'Innova Rubbers Private Limited', 'Rakesh Baviskar', '9922404280', 'rakesh.baviskar@innovarubbers.com', 'Nashik', '2-7-26', 'Call next week on 13-7-26', false],
  [81, 'Akshay Pashan', 'DAP/SAL/SQ-26/00212', '2026-05-26', 'Scissor Lift', 'S1212ac+', '10 Mtr', 1341048.50, 'Kalpak Traders', 'TT Kandge', '9850217234', 'ttkandge@gmail.com', '', 'Cancel', '', false],
  [82, 'Akshay Pashan', 'DAP/SAL/SQ-26/00212', '2026-05-26', 'Vertical Mast Lift', 'AMWP11.5-8200AC', '9.20 Mtr', 2304225.00, 'Kalpak Traders', 'TT Kandge', '9850217234', 'ttkandge@gmail.com', '', 'Cancel', '', false],
  [83, 'Akshay Pashan', 'DAP/SAL/SQ-26/00226', '2026-05-29', 'Vertical Mast Lift', 'AMWP11.5-8200AC', '9.20 Mtr', 2304225.00, 'Merck Life Science Private Limited', 'Kalpesh Patil', '7795970856', 'kalpesh.patil@merckgroup.com', 'Patalganga', '', 'It will take time- not sure', true],
  [84, 'Akshay Pashan', 'DAP/SAL/SQ-26/00238', '2026-06-02', 'Boom Lift', 'BT18CRT2', '16 Mtr', 5925150.00, 'Sairaj Crane Service', 'Parmanand', '9762230129', 'pparmanand72@gmail.com', 'Pune', 'Not Ans 2-7-26', '', false],
  [85, 'Akshay Pashan', 'DAP/SAL/SQ-26/00242', '2026-06-02', 'Scissor Lift', 'S0807AC+', '5.80 Mtr', 961191.00, 'SCON PROJECTS PVT. LTD.', 'Sushant Shelke', '', 'sushant.shelke@sconprojects.com', 'Pune', '', '', true],
  [86, 'Akshay Pashan', 'DAP/SAL/SQ-26/00242', '2026-06-02', 'Scissor Lift', 'S1212ac+', '10 Mtr', 1341048.50, 'SCON PROJECTS PVT. LTD.', 'Sushant Shelke', '', 'sushant.shelke@sconprojects.com', 'Pune', '', '', true],
  [87, 'Akshay Pashan', 'DAP/SAL/SQ-26/00242', '2026-06-02', 'Scissor Lift', 'S1412AC+', '11.20 Mtr', 1685376.00, 'SCON PROJECTS PVT. LTD.', 'Sushant Shelke', '', 'sushant.shelke@sconprojects.com', 'Pune', '', '', true],
  [88, 'Akshay Pashan', 'DAP/SAL/SQ-26/00242', '2026-06-02', 'AWP', 'X16EW', '', 1948716.00, 'SCON PROJECTS PVT. LTD.', 'Sushant Shelke', '', 'sushant.shelke@sconprojects.com', 'Pune', '', '', true],
  [89, 'Akshay Pashan', 'DAP/SAL/SQ-26/00242', '2026-06-02', 'Boom Lift', 'BA16CRT', '14.27 Mtr', 5256977.00, 'SCON PROJECTS PVT. LTD.', 'Sushant Shelke', '', 'sushant.shelke@sconprojects.com', 'Pune', '', '', true],
  [90, 'Akshay Pashan', 'DAP/SAL/SQ-26/00242', '2026-06-02', 'Boom Lift', 'BA20CRT', '18.15 Mtr', 6846840.00, 'SCON PROJECTS PVT. LTD.', 'Sushant Shelke', '', 'sushant.shelke@sconprojects.com', 'Pune', '', '', true],
  [91, 'Akshay Pashan', 'DAP/SAL/SQ-26/00242', '2026-06-02', 'Boom Lift', 'BA22CRT2', '20.04 Mtr', 7667916.00, 'SCON PROJECTS PVT. LTD.', 'Sushant Shelke', '', 'sushant.shelke@sconprojects.com', 'Pune', '', 'Mr. Omkar will taking followups', true],
  [92, 'Akshay Pashan', 'DAP/SAL/SQ-26/00247', '2026-06-04', 'Boom Lift', 'BT18CRT', '16.26 Mtr', 5987520.00, 'M G Painting Art', 'Aniket Humane', '8766940207', 'anikethumane6@gmail.com', 'Nagpur', 'Looking for used machine', 'Used machine inquiry', true],
  [93, 'Akshay Pashan', 'DAP/SAL/SQ-26/00248', '2026-06-04', 'Scissor Lift', 'S0808AC+', '5.80 Mtr', 971308.00, 'TM Automotive Seating Systems Private Limited', 'Nilesh Yadav', '7507584387', 'nilesh.yadav@tm-rp.com', 'Chinchwad', '', 'Order Received', false],
  [94, 'Akshay Pashan', 'DAP/SAL/SQ-26/00248', '2026-06-04', 'Scissor Lift', 'S1212ac+', '10 Mtr', 1355164.80, 'TM Automotive Seating Systems Private Limited', 'Nilesh Yadav', '7507584387', 'nilesh.yadav@tm-rp.com', 'Chinchwad', '', 'Not Required', false],
  [95, 'Akshay Pashan', 'DAP/SAL/SQ-26/00257', '2026-06-05', 'Boom Lift', 'BT36RT', '36 Mtr', 12773376.00, 'Ayoki Fabricon Pvt Ltd', 'Shailesh Kohinkar', '7410005669', 'shailesh@ayokifabricon.com', 'Mundhawa', '', '', true],
  [96, 'Akshay Pashan', 'DAP/SAL/SQ-26/00257', '2026-06-05', 'Boom Lift', 'BT41RT', '41 Mtr', 14636160.00, 'Ayoki Fabricon Pvt Ltd', 'Shailesh Kohinkar', '7410005669', 'shailesh@ayokifabricon.com', 'Mundhawa', 'Hold for Buget - 2-7-26', 'Mr. Omkar will taking folloups', true],
  [97, 'Akshay Pashan', 'DAP/SAL/SQ-26/00266', '2026-06-08', 'Scissor Lift', 'JCPT0607DCH', '3.60 Mtr', 672883.20, 'Flash Electronics Pvt Ltd', 'Sachin Patil', '9975917339', 'adk.maint@flashgroup.in', 'Chakan', '', '', false],
  [98, 'Akshay Pashan', 'DAP/SAL/SQ-26/00266', '2026-06-08', 'Scissor Lift', 'S0807AC+', '5.80 Mtr', 961191.00, 'Flash Electronics Pvt Ltd', 'Sachin Patil', '9975917339', 'adk.maint@flashgroup.in', 'Chakan', '', '', false],
  [99, 'Akshay Pashan', 'DAP/SAL/SQ-26/00268', '2026-06-08', 'Scissor Lift', 'S1212ac+', '10 Mtr', 1355164.80, 'Ishwar enterprises', 'Mahadeo Bhoyar', '9175303380', 'bhoyarmahadeo@gmail.com', 'Pune', '2-7-26', 'Not recd confirmation from his customer', true],
  [100, 'Akshay Pashan', 'DAP/SAL/SQ-26/00270', '2026-06-08', 'Scissor Lift', 'S0807AC+', '5.80 Mtr', 971308.80, 'Shantanu Crane Service', 'Amol Sonawane', '9175805781', 'amolsonawane5781@gmail.com', 'Chakan', '', '', false],
  [101, 'Akshay Pashan', 'DAP/SAL/SQ-26/00270', '2026-06-08', 'Scissor Lift', 'S1012AC+', '8 Mtr', 1428028.80, 'Shantanu Crane Service', 'Amol Sonawane', '9175805781', 'amolsonawane5781@gmail.com', 'Chakan', '', '', false],
  [102, 'Akshay Pashan', 'DAP/SAL/SQ-26/00270', '2026-06-08', 'Scissor Lift', 'S1212ac+', '10 Mtr', 1355164.80, 'Shantanu Crane Service', 'Amol Sonawane', '9175805781', 'amolsonawane5781@gmail.com', 'Chakan', '', '', false],
  [103, 'Akshay Pashan', 'DAP/SAL/SQ-26/00270', '2026-06-08', 'Scissor Lift', 'S1412AC+', '12 Mtr', 1703116.00, 'Shantanu Crane Service', 'Amol Sonawane', '9175805781', 'amolsonawane5781@gmail.com', 'Chakan', 'Not ANS - 2-7-26', '', false],
  [104, 'Akshay Pashan', 'DAP/SAL/SQ-26/00271', '2026-06-08', 'Boom Lift', 'BT44HRT', '42.44 Mtr', 19424380.80, 'Empire Steel buildings Pvt Ltd', 'Mangesh Kolhe', '9822054038', 'mangeshkolhe.esbpl@gmail.com', 'Chinchwad', '', '', true],
  [105, 'Akshay Pashan', 'DAP/SAL/SQ-26/00271', '2026-06-08', 'Boom Lift', 'BT44ERT', '42.44 Mtr', 18097939.00, 'Empire Steel buildings Pvt Ltd', 'Mangesh Kolhe', '9822054038', 'mangeshkolhe.esbpl@gmail.com', 'Chinchwad', 'Not Ans 2-7-26', 'Mr. Omkar will taking folloups', true],
  [106, 'Akshay Pashan', 'DAP/SAL/SQ-26/00276', '2026-06-09', 'Scissor Lift', 'JCPT1823DCL', '16 Mtr', 5808316.80, 'Innovative Vastunirman Private Limited', 'Laxman Patel', '7888004714', 'laxmankumar.patel@innovastu.com', 'Kothrud', '', '', false],
  [107, 'Akshay Pashan', 'DAP/SAL/SQ-26/00276', '2026-06-09', 'Scissor Lift', 'JCPT1823RTL', '16 Mtr', 5463110.40, 'Innovative Vastunirman Private Limited', 'Laxman Patel', '7888004714', 'laxmankumar.patel@innovastu.com', 'Kothrud', 'Not ANS - 2-7-26', '', false],
  [108, 'Akshay Pashan', 'DAP/SAL/SQ-26/00279', '2026-06-10', 'Scissor Lift', 'S1212ac+', '10 Mtr', 1341048.50, 'TEXAM PROJECTS LLP', 'Babasaheb Thube', '9272133551', 'BGT@texam.co.in', 'Baner', '', '', true],
  [109, 'Akshay Pashan', 'DAP/SAL/SQ-26/00279', '2026-06-10', 'Boom Lift', 'BA20CHRT2', '18.15 Mtr', 8013791.50, 'TEXAM PROJECTS LLP', 'Babasaheb Thube', '9272133551', 'BGT@texam.co.in', 'Baner', 'Not Yet - 2-7-26', 'Mr. Omkar will taking followups', true],
  [110, 'Akshay Pashan', 'DAP/SAL/SQ-26/00279', '2026-06-10', 'Boom Lift', 'BA20CERT2', '18.15 Mtr', 7230146.00, 'TEXAM PROJECTS LLP', 'Babasaheb Thube', '9272133551', 'BGT@texam.co.in', 'Baner', '', '', true],
  [111, 'Akshay Pashan', 'DAP/SAL/SQ-26/00295', '2026-06-15', 'Boom Lift', 'BT28RT', '26.60 Mtr', 5100000.00, 'MV Sugar and Infrastructure Limited', 'Ranjith Shinde', '9850684355', 'ranjitshindemail@gmail.com', 'Solapur', '', '', true],
  [112, 'Akshay Pashan', 'DAP/SAL/SQ-26/00303', '2026-06-15', 'Boom Lift', 'BA18NE', '16 Mtr', 4871790.00, 'Empire Steel buildings Pvt Ltd', 'Mangesh Kolhe', '9822054038', 'empireconstco@gmail.com', 'Chinchwadgaon', '', '', true],
  [113, 'Akshay Pashan', 'DAP/SAL/SQ-26/00303', '2026-06-15', 'Boom Lift', 'BT24CERT2', '22.20 Mtr', 8986582.00, 'Empire Steel buildings Pvt Ltd', 'Mangesh Kolhe', '9822054038', 'empireconstco@gmail.com', 'Chinchwadgaon', '', '', true],
  [114, 'Akshay Pashan', 'DAP/SAL/SQ-26/00303', '2026-06-15', 'Boom Lift', 'BT22CERT', '20.22 Mtr', 8311094.00, 'Empire Steel buildings Pvt Ltd', 'Mangesh Kolhe', '9822054038', 'empireconstco@gmail.com', 'Chinchwadgaon', '', '', true],
  [115, 'Akshay Pashan', 'DAP/SAL/SQ-26/00303', '2026-06-15', 'Boom Lift', 'BT20CERT', '18.23 Mtr', 7192108.00, 'Empire Steel buildings Pvt Ltd', 'Mangesh Kolhe', '9822054038', 'empireconstco@gmail.com', 'Chinchwadgaon', 'Not ANS - 2-7-26', 'Mr. Omkar will taking followups', true],
  [116, 'Akshay Pashan', 'DAP/SAL/SQ-26/00310', '2026-06-16', 'Scissor Lift', 'JCPT1212AC', '10 Mtr', 1476480.50, 'Wether Controlling Solutions', 'Yogiraj Chopade', '9881719453', 'yogiraj@wcsipl.com', 'Chincwad', '', '', false],
  [117, 'Akshay Pashan', 'DAP/SAL/SQ-26/00310', '2026-06-16', 'Scissor Lift', 'JCPT1412AC', '11.80 Mtr', 1676493.50, 'Wether Controlling Solutions', 'Yogiraj Chopade', '9881719453', 'yogiraj@wcsipl.com', 'Chincwad', '', '', false],
  [118, 'Akshay Pashan', 'DAP/SAL/SQ-26/00310', '2026-06-16', 'Scissor Lift', 'JCPT1823DCL', '16 Mtr', 5791390.00, 'Wether Controlling Solutions', 'Yogiraj Chopade', '9881719453', 'yogiraj@wcsipl.com', 'Chincwad', 'Not Look yet - 2-7-26', 'Mr. Omkar will taking followup', false],
  [119, 'Akshay Pashan', 'DAP/SAL/SQ-26/00311', '2026-06-16', 'Scissor Lift', 'S1212ac+', '10 Mtr', 1341048.50, 'Jash Enterprises', 'Nirav Dadia', '7977659913', 'jashenterprises16@gmail.com', 'Mumbai', 'Higher price', 'Go for Local and chinese equipment', false],
  [120, 'Akshay Pashan', 'DAP/SAL/SQ-26/00312', '2026-06-16', 'Boom Lift', 'BA18NE', '16 Mtr', 4871490.00, 'Infinity Engineering Co', 'Pankaj Rakte', '8459641612', 'pankajk@infinityengineering.co.in', 'Pune', '', 'Demo Require', true],
  [121, 'Akshay Pashan', 'DAP/SAL/SQ-26/00312', '2026-06-16', 'Boom Lift', 'BA18CRT2', '16.11 Mtr', 5925150.00, 'Infinity Engineering Co', 'Pankaj Rakte', '8459641612', 'pankajk@infinityengineering.co.in', 'Pune', '', 'Demo Require', true],
  [122, 'Akshay Pashan', 'DAP/SAL/SQ-26/00312', '2026-06-16', 'Boom Lift', 'BA18CERT2', '16.11 Mtr', 6346598.50, 'Infinity Engineering Co', 'Pankaj Rakte', '8459641612', 'pankajk@infinityengineering.co.in', 'Pune', '', 'Demo Require', true],
  [123, 'Akshay Pashan', 'DAP/SAL/SQ-26/00312', '2026-06-16', 'Boom Lift', 'BA15NE', '13 Mtr', 5003460.00, 'Infinity Engineering Co', 'Pankaj Rakte', '8459641612', 'pankajk@infinityengineering.co.in', 'Pune', '', 'Demo Require', true],
  [124, 'Akshay Pashan', 'DAP/SAL/SQ-26/00317', '2026-06-16', 'Boom Lift', 'BA28BRT', '26.15 Mtr', 9743580.00, 'Sunflag Iron Steel', 'Nishant Kumar', '8969075234', 'nishant_kumar@sunflagsteel.com', 'Bhandara', 'Call 27/7/26', 'Require offer for 36 mtr and 41 mtr electric and diesel', true],
  [125, 'Akshay Pashan', 'DAP/SAL/SQ-26/00317', '2026-06-16', 'Boom Lift', 'BA28BERT', '26.15 Mtr', 9743580.00, 'Sunflag Iron Steel', 'Nishant Kumar', '8969075234', 'nishant_kumar@sunflagsteel.com', 'Bhandara', 'Call 27/7/26', '', true],
  [126, 'Akshay Pashan', 'DAP/SAL/SQ-26/00317', '2026-06-16', 'Boom Lift', 'BA28BHRT', '26.15 Mtr', 9743580.00, 'Sunflag Iron Steel', 'Nishant Kumar', '8969075234', 'nishant_kumar@sunflagsteel.com', 'Bhandara', 'Call 27/7/26', '', true],
  [127, 'Akshay Pashan', 'DAP/SAL/SQ-26/00330', '2026-06-18', 'Scissor Lift', 'S1612AC+', '14 Mtr', 1928203.00, 'K&K Infra', 'Kalpana Balsubramanian', '9840528775', 'spbkalpana@gmail.com', 'Chennai', 'Call not ANS', '', false],
  [128, 'Akshay Pashan', 'DAP/SAL/SQ-26/00337', '2026-06-19', 'Boom Lift', 'BA22CERT2', '20.4 Mtr', 8261122.00, 'Visiontek services', 'GIRISH .', '8983750903', 'visiontekservice28@gmail.com', 'Pune', '', '', true],
  [129, 'Akshay Pashan', 'DAP/SAL/SQ-26/00349', '2026-06-22', 'Boom Lift', 'BA18CERT2', '16 Mtr', 6346598.00, 'Radiix Assosiates Pvt Ltd', 'Tadeeb Siddiqui', '8857044074', 'info.Radiix@gmail.com', 'Sambhaji Nagar', '', 'Call on 26th august', true],
  [130, 'Akshay Pashan', 'DAP/SAL/SQ-26/00350', '2026-06-23', 'Scissor Lift', 'S1612AC+', '14 Mtr', 1948716.00, 'Radiix Assosiates Pvt Ltd', 'Tadeeb Siddiqui', '8857044074', 'info.Radiix@gmail.com', 'Sambhaji Nagar', '', 'Mr. Omkar will taking folloups', true],
  [131, 'Akshay Pashan', 'DAP/SAL/SQ-26/00352', '2026-06-23', 'Scissor Lift', 'S1212ac+', '10 mtr', 1476480.00, 'Onepoint Infotech Pvt Ltd', 'Pramod Kardile', '7276079939', 'onpointinfotech@gmail.com', 'Shirur', 'Call 20/8/26', 'August mid', true],
  [132, 'Akshay Pashan', 'QT/00142/26-27 (Ver 1)', '2026-06-26', 'Scissor Lift', 'JCPT1212AC', '10 mtr', 1476480.00, 'Shree Bapuji Fabrication', 'Abhijit Lohar', '9850214499', 'abhijit.lohar1312@gmail.com', 'Sangli', '', '', false],
  [133, 'Akshay Pashan', 'QT/00142/26-27 (Ver 1)', '2026-06-26', 'Scissor Lift', 'JCPT1412AC', '12 mtr', 1676493.00, 'Shree Bapuji Fabrication', 'Abhijit Lohar', '9850214499', 'abhijit.lohar1312@gmail.com', 'Sangli', 'Price are higher side - 2-7-26', 'Mr. Omkar will taking followup', false],
  [134, 'Akshay Pashan', 'QT/00149/26-27 (Ver 1)', '2026-06-29', 'Boom Lift', 'BT20CRT2', '18 Mtr', 6040440.00, 'Guru Crane', '', '9096201080', 'gurubhaicrane313@gmail.com', 'Sambhaji Nagar', 'Under Discussion-2-7-26', 'Mr. Omkar will taking followup', false],
  [135, 'Akshay Pashan', 'QT/00151/26-27', '2026-06-30', 'Boom Lift', 'BA16CERT2', '14 mtr', 5764847.00, 'Infinity Engineering Co', 'Pankaj Rakte', '8459641612', 'pankajk@infinityengineering.co.in', 'Pune', '', 'Demo Require - 3&4th Sept', true],
  [136, 'Akshay Pashan', 'QT/00151/26-27', '2026-06-30', 'Boom Lift', 'BA20CERT2', '18 mtr', 7230146.00, 'Infinity Engineering Co', 'Pankaj Rakte', '8459641612', 'pankajk@infinityengineering.co.in', 'Pune', '', 'Demo Require - 3&4th Sept', true],
  [137, 'Akshay Pashan', 'QT/00222/26-27 (Ver 1)', '2026-07-03', 'Vertical mast lift', 'AMWP11.5-8200AC', '9.2 Mtr', 2304225.00, 'Excellent handling systems', 'Yogesh', '9850299803', 'yogesh@ecranes.in', 'Pune', 'Call August mid', 'For Project / Submit Final Offer', true],
  [138, 'Akshay Pashan', 'QT/00254/26-27 (Ver 1)', '2026-07-09', 'Boom Lift', 'BA16CRT2', '14 mtr', 5843587.00, 'Satyadev Transport', '', '9849976111', 'balunekkanti@gmail.com', '', '', 'Not require - If require will contact', false],
  [139, 'Akshay Pashan', 'QT/00254/26-27 (Ver 1)', '2026-07-09', 'Boom Lift', 'BA16NE', '14 mtr', 4756752.00, 'Satyadev Transport', '', '9849976111', 'balunekkanti@gmail.com', '', '', 'Not require - If require will contact', false],
  [140, 'Akshay Pashan', 'QT/00255/26-27 (Ver 1)', '2026-07-09', 'Boom Lift', 'BA16CRT2', '14 mtr', 5843587.00, 'TFL QUINN INDIA Pvt Ltd', 'Venkatnagireddy', '918886973336', 'venkatanagireddy.duggasani@tfl.com', '', '', '', true],
  [141, 'Akshay Pashan', 'QT/00255/26-27 (Ver 1)', '2026-07-09', 'Boom Lift', 'BA16NE', '14 mtr', 4756752.00, 'TFL QUINN INDIA Pvt Ltd', 'Venkatnagireddy', '918886973336', 'venkatanagireddy.duggasani@tfl.com', '', '', '', true],
  [142, 'Akshay Pashan', 'QT/00256/26-27 (Ver 1)', '2026-07-09', 'Boom Lift', 'BA18NE', '16 Mtr', 5415379.00, 'Construction Corporation', 'Jenson Alex', '6238353905', 'constructioncorporation@yahoo.co.in', 'Vishakhapattanam', '', '', false],
  [143, 'Akshay Pashan', 'QT/00256/26-27 (Ver 1)', '2026-07-09', 'Boom Lift', 'BA20CRT2', '16 Mtr', 7610803.00, 'Construction Corporation', 'Jenson Alex', '6238353905', 'constructioncorporation@yahoo.co.in', 'Vishakhapattanam', '', '', false],
  [144, 'Akshay Pashan', 'QT/00276/26-27', '2026-07-14', 'Scissor Lift', 'JCPT1212AC', '10 Mtr', 1430000.00, 'Wether controlling solutions', 'Yogiraj Chopade', '9881719453', 'yogiraj@wcsipl.com', 'Pune', '', 'Mr. Omkar - Taking followup', false],
  [145, 'Akshay Pashan', 'QT/00276/26-27', '2026-07-14', 'Scissor Lift', 'JCPT1412AC', '12 Mtr', 1630000.00, 'Wether controlling solutions', 'Yogiraj Chopade', '9881719453', 'yogiraj@wcsipl.com', 'Pune', '', 'Mr. Omkar - Taking followup', false],
  [146, 'Akshay Pashan', 'QT/00295/26-27', '2026-07-15', 'Vertical Mast Lift', 'AMWP11.5-8200AC', '9.2 mtr', 2328480.00, 'Owens Corning India Pvt Ltd', 'Ajay Singh', '7770055556', 'ajay.singh2@owenscorning.com', 'Mumbai', '', 'Call on 3-8-26 / August End', true],
  [147, 'Akshay Pashan', 'QT/00309/26-27', '2026-07-17', 'AWP - DM', 'GTWY12.5-2100', '10.5 Mtr', 702873.60, 'BVG India Limited', 'Ashok', '9975211170', 'ashok.m@bvgindia.com', 'Pune', '', 'Buy through other dealer', false],
  [148, 'Akshay Pashan', 'QT/00309/26-27', '2026-07-17', 'AWP - SM', 'GTWY14-1300', '12 Mtr', 585446.40, 'BVG India Limited', 'Ashok', '9975211170', 'ashok.m@bvgindia.com', 'Pune', '', 'Buy through other dealer', false],
  [149, 'Akshay Pashan', 'QT/00309/26-27', '2026-07-17', 'Vertical Mast Lift', 'AMWP8-8100L', '6 Mtr', 1169625.60, 'BVG India Limited', 'Ashok', '9975211170', 'ashok.m@bvgindia.com', 'Pune', '', 'Buy through other dealer', false],
  [150, 'Akshay Pashan', 'QT/00309/26-27', '2026-07-17', 'Scissor Lift', 'JCPT0708DCH', '6 Mtr', 796540.80, 'BVG India Limited', 'Ashok', '9975211170', 'ashok.m@bvgindia.com', 'Pune', '', 'Buy through other dealer', false],
  [151, 'Akshay Pashan', 'QT/00319/26-27', '2026-07-18', 'Boom Lift', 'BA16NE', '14 Mtr', 3931200.00, 'Soundmindz', 'Jeeterndra More', '9821345834', 'soundmindz89@gmail.com', 'Mumbai', '', 'Not confirmed yet his customer / August End', true],
  [152, 'Akshay Pashan', 'QT/00328/26-27', '2026-07-20', 'Vertical Mast Lift', 'AMWP8-8100L', '6 Mtr', 1169625.60, 'BVG India Limited', 'Ashok', '9975211170', 'ashok.m@bvgindia.com', 'Pune', '', 'Buy through other dealer', false],
  [153, 'Akshay Pashan', 'QT/00328/26-27', '2026-07-20', 'AWP - SM', 'GTWY9.5-1300', '7.5 Mtr', 426201.60, 'BVG India Limited', 'Ashok', '9975211170', 'ashok.m@bvgindia.com', 'Pune', '', 'Buy through other dealer', false],
  [154, 'Akshay Pashan', 'QT/00388/26-27', '2026-08-04', 'AWP - DM', 'GTWY12.5-2100', '10.5 Mtr', 695552.00, 'Givaudan (India)', 'Moiz Mansoor', '60125530396', 'moiz.mansoor@givaudan.com', 'Bangalore', '', '', false],
  [155, 'Akshay Pashan', 'QT/00426/26-27', '2026-08-11', 'Scissor Lift', 'S1412AC+', '14 Mtr', 3940590.00, 'Mangalmurti ent', 'VISHAL KASHID', '8849671063', 'mangalmurtienterprises002@gmail.com', 'Pune', '', '', false],
  [156, 'Akshay Pashan', 'QT/00426/26-27', '2026-08-11', 'Scissor Lift - Rough Terrain', 'JCPT1418RT', '14 Mtr', 1685000.00, 'Mangalmurti ent', 'VISHAL KASHID', '8849671063', 'mangalmurtienterprises002@gmail.com', 'Pune', '', '', false],
  [157, 'Akshay Pashan', 'QT/00469/26-27', '2026-08-21', 'Boom Lift', 'BA41RT', '39 Mtr', 17031000.00, 'Sunflag Iron Steel', 'Nishant Kumar', '8969075234', 'nishant_kumar@sunflagsteel.com', 'Bhandara', '', '', false],
  [158, 'Akshay Pashan', 'QT/00469/26-27', '2026-08-21', 'Boom Lift', 'BA36RT', '34 Mtr', 15035000.00, 'Sunflag Iron Steel', 'Nishant Kumar', '8969075234', 'nishant_kumar@sunflagsteel.com', 'Bhandara', '', '', false],
  [159, 'Akshay Pashan', 'QT/00477/26-27', '2026-08-24', 'Boom Lift', 'BA12NE', '10 Mtr', 3991000.00, 'Om Enterprise', 'Gopal Patel', '9930776355', 'om_enterprise@yahoo.co.in', 'Mumbai', '', '', false],
  [160, 'Akshay Pashan', 'QT/00477/26-27', '2026-08-24', 'Boom Lift', 'BA12RT', '10 Mtr', 5421820.00, 'Om Enterprise', 'Gopal Patel', '9930776355', 'om_enterprise@yahoo.co.in', 'Mumbai', '', '', false],
  [161, 'Vilas Bhujbal', 'QT/00523/26-27', '2026-09-04', 'Scissor Lift', 'S1212AC+', '10 Mtr', 1350000.00, 'Shivraj Enterprises', 'Rohidas Lawande', '9923731999', 'shivrajenterprises1368@gmail.com', 'Ranjangaon', '', '', false],
  [162, 'Vilas Bhujbal', 'QT/00543/26-27', '2026-09-08', 'Scissor Lift', 'S1614AC+', '14 Mtr', 2037294.00, 'SAMARTH EQUIPMENTS', 'Rajesh Ghadge', '9890584558', 'samarthequipments1@gmail.com', 'Chakan', '', '', false],
  [163, 'Vilas Bhujbal', 'QT/00547/26-27', '2026-09-09', 'Scissor Lift', 'S1012AC+', '8 Mtrs', 1477387.00, 'Shandong Heavy Industry India Pvt.Ltd.', 'Prakash Dunge', '8956412563', 'prakashdunge@weichai.com', 'Hinjewadi', 'Under Discussion-11-9-26', '', false],
  [164, 'Vilas Bhujbal', 'QT/00547/26-27', '2026-09-09', 'Scissor Lift', 'JCPT1012AC', '8 Mtrs', 1406921.00, 'Shandong Heavy Industry India Pvt.Ltd.', 'Prakash Dunge', '8956412563', 'prakashdunge@weichai.com', 'Hinjewadi', '', 'Not require', false],
  [165, 'Vilas Bhujbal', 'DAP/SAL/SQ-26/00361', '2026-09-09', 'Boom Lift', 'BA18CRT2', '18 Mtrs', 5925150.00, 'SV Enterprises', 'Kishor Sanugale', '9820103563', 'sparshtrading22@gmail.com', 'Mumbai', '', 'Their contractor want machine, they have forwarded our offer to them', false],
  [166, 'Vilas Bhujbal', 'DAP/SAL/SQ-26/00444', '2026-09-19', 'Scissor Lift', 'S1412AC+', '12 Mtrs', 1780531.00, 'Instor India Private Limited', 'Prashant Zatkawde', '7709341347', 'Prashant.z@instorindia.com', 'Koregaon Bhima', '', '', false],
  [167, 'Vilas Bhujbal', 'DAP/SAL/SQ-26/00445', '2026-09-19', 'Boom Lift', 'BA22CERT2', '20 Mtrs', 8820386.00, 'Satguru Fire Services', 'Musaddique Anwar', '8625039591', 'info@satgurufireservices.com', 'Sambhaji Nagar', '', '', false],
  [168, 'Vilas Bhujbal', 'DAP/SAL/SQ-26/00445', '2026-09-19', 'Boom Lift', 'BA22CRT2', '20 Mtrs', 8417779.00, 'Satguru Fire Services', 'Musaddique Anwar', '8625039591', 'info@satgurufireservices.com', 'Sambhaji Nagar', '', '', false],
  [169, 'Vilas Bhujbal', 'DAP/SAL/SQ-26/00458', '2026-09-23', 'Boom Lift', 'BA24RT (2019)', '22 Mtrs', 4698017.00, 'Infinity Engineering Co', 'Pankaj Rakte', '8459641612', 'pankajk@infinityengineering.co.in', 'Pune', '', '', false],
  [170, 'Vilas Bhujbal', 'DAP/SAL/SQ-26/00458', '2026-09-23', 'Boom Lift', 'BA24RT (2020)', '22 Mtrs', 4846394.00, 'Infinity Engineering Co', 'Pankaj Rakte', '8459641612', 'pankajk@infinityengineering.co.in', 'Pune', '', '', false],
  [171, 'Vilas Bhujbal', 'DAP/SAL/SQ-26/00458', '2026-09-23', 'Boom Lift', 'BT24RT (2019)', '22 Mtrs', 4332019.00, 'Infinity Engineering Co', 'Pankaj Rakte', '8459641612', 'pankajk@infinityengineering.co.in', 'Pune', '', '', false],
  [172, 'Vilas Bhujbal', 'DAP/SAL/SQ-26/00458', '2026-09-23', 'Boom Lift', 'BT24RT (2020)', '22 Mtrs', 4772206.00, 'Infinity Engineering Co', 'Pankaj Rakte', '8459641612', 'pankajk@infinityengineering.co.in', 'Pune', '', '', false],
  [173, 'Vilas Bhujbal', 'AEPL-26-27_GTWY12.5-2100', '2026-09-28', 'Vertical Mast Lift', 'GTWY12.5-2100', '10.5 Mtr', 727000.00, 'Sayaji Hotels Ltd', 'Chinmay Sahastrabudhe', '9130063128', 'purchase.sayajikolhapur@sayajihotels.com', 'Kolhapur', '', 'Gajanan Lad sir will handle this enquiry', false],
  [174, 'Vilas Bhujbal', 'AEPL-26-27_GTWY14-1300', '2026-10-01', 'Vertical Mast Lift', 'GTWY14-1300', '12 Mtr', 696500.00, 'SUROJ BUILDCON PVT. LTD', 'Mayur Ghodele', '9673897265', 'mghodele@suroj.in', 'Pune', '', '', false],
  [175, 'Akshay Pashan', 'DAP/SAL/SQ-26/00530', '2026-10-08', 'AWP', 'GTWY12.5-2100', '10.5 Mtr', 464900.00, 'Cradle Runways India Pvt Ltd', 'Prashant Nagekar', '9699926520', 'maintenance.crlmum@cleanindia.net', 'Mumbai', '', '', false],
  [176, 'Akshay Pashan', 'PENDING-ALFA-180', '2026-10-08', 'AWP / Lift', 'Pending Quote', '-', 0, 'Alfa Tooling Systemz', 'Pandurang Shelar', '8308163183', 'alfatoolingsystemz@rediffmail.com', '', '', 'Awaiting Dingli offer ref', false]
];

function buildInitialDingliQuotations(): DingliQuotationRecord[] {
  const grouped = new Map<string, DingliQuotationRecord>();

  for (const row of RAW_SHEET_ROWS) {
    const [
      srNo,
      salesPerson,
      quotNo,
      quotDate,
      product,
      modelNumber,
      platformHeight,
      uprOffered,
      customerName,
      contactPerson,
      contactNo,
      mailId,
      place,
      statusRaw,
      remarksRaw,
      inSheet6
    ] = row;

    // Preserve distinct group keys even when Excel reused a quotNo across different customers (e.g. DAP/SAL/SQ-26/00066)
    // and split TM Automotive where row 93 was Order Received while row 94 was Not Required
    const category = classifyDingliStatus(statusRaw, remarksRaw);
    const groupKey = `${quotNo.trim().toUpperCase()}::${customerName.trim().toUpperCase()}::${category}`;

    const lineItem: DingliLineItem = {
      id: `dl-item-${srNo}`,
      product,
      modelNumber,
      platformHeight,
      qty: 1,
      value: uprOffered
    };

    const existing = grouped.get(groupKey);
    if (existing) {
      existing.lineItems.push(lineItem);
      existing.qty += 1;
      existing.value = Math.round((existing.value + uprOffered) * 100) / 100;
      existing.expectedPoValue = existing.value;
      if (!existing.remarks && remarksRaw) existing.remarks = remarksRaw;
      if (!existing.status && statusRaw) existing.status = statusRaw;
      if (inSheet6) existing.isPriorityFollowup = true;
      continue;
    }

    const displayStatus = statusRaw || (
      category === 'ORDER'
        ? 'Order Received'
        : category === 'HOLD'
          ? 'Enquiry Hold'
          : category === 'CLOSED'
            ? 'Closed / Lost'
            : 'Under Discussion'
    );

    grouped.set(groupKey, {
      id: `dingli-seed-${srNo}`,
      srNo: grouped.size + 1,
      salesPerson,
      quotNo,
      quotDate,
      customerName,
      contactPerson: contactPerson || customerName,
      contactNo,
      mailId,
      place: place || '—',
      product,
      modelNumber,
      platformHeight,
      qty: 1,
      value: uprOffered,
      expectedPoValue: uprOffered,
      poExpectedBy: formatPoDatePlusDays(quotDate, 18),
      status: displayStatus,
      statusCategory: category,
      remarks: remarksRaw || '',
      source: 'GOOGLE_SHEET_SEED',
      isPriorityFollowup: Boolean(inSheet6),
      lineItems: [lineItem]
    });
  }

  return Array.from(grouped.values()).map((q, idx) => ({ ...q, srNo: idx + 1 }));
}

export const INITIAL_DINGLI_QUOTATIONS: DingliQuotationRecord[] = buildInitialDingliQuotations();
