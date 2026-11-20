import { prisma } from '../db';

export interface GstStateInfo {
  stateName: string;
  stateCode: string; // e.g. "MH"
  numericCode: string; // e.g. "27"
}

export interface GstTaxpayerResult {
  success: boolean;
  gstin: string;
  isValidFormat: boolean;
  isValidChecksum: boolean;
  pan: string;
  state: string;
  stateCode: string;
  numericCode: string;
  entityType: string;
  companyName?: string;
  tradeName?: string;
  legalName?: string;
  billingAddress?: string;
  city?: string;
  pincode?: string;
  gstStatus?: string; // ACTIVE, INACTIVE, CANCELLED
  constitutionOfBusiness?: string;
  registrationDate?: string;
  source: 'GST_API' | 'CRM_CACHE' | 'OFFLINE_DECODER';
  message?: string;
}

// -----------------------------------------------------------------------------
// Official Indian GST State Code Registry (01 to 38, 97, 99)
// -----------------------------------------------------------------------------
export const GST_STATE_MAP: Record<string, { stateName: string; stateCode: string }> = {
  '01': { stateName: 'Jammu & Kashmir', stateCode: 'JK' },
  '02': { stateName: 'Himachal Pradesh', stateCode: 'HP' },
  '03': { stateName: 'Punjab', stateCode: 'PB' },
  '04': { stateName: 'Chandigarh', stateCode: 'CH' },
  '05': { stateName: 'Uttarakhand', stateCode: 'UK' },
  '06': { stateName: 'Haryana', stateCode: 'HR' },
  '07': { stateName: 'Delhi', stateCode: 'DL' },
  '08': { stateName: 'Rajasthan', stateCode: 'RJ' },
  '09': { stateName: 'Uttar Pradesh', stateCode: 'UP' },
  '10': { stateName: 'Bihar', stateCode: 'BR' },
  '11': { stateName: 'Sikkim', stateCode: 'SK' },
  '12': { stateName: 'Arunachal Pradesh', stateCode: 'AR' },
  '13': { stateName: 'Nagaland', stateCode: 'NL' },
  '14': { stateName: 'Manipur', stateCode: 'MN' },
  '15': { stateName: 'Mizoram', stateCode: 'MZ' },
  '16': { stateName: 'Tripura', stateCode: 'TR' },
  '17': { stateName: 'Meghalaya', stateCode: 'ML' },
  '18': { stateName: 'Assam', stateCode: 'AS' },
  '19': { stateName: 'West Bengal', stateCode: 'WB' },
  '20': { stateName: 'Jharkhand', stateCode: 'JH' },
  '21': { stateName: 'Odisha', stateCode: 'OD' },
  '22': { stateName: 'Chhattisgarh', stateCode: 'CG' },
  '23': { stateName: 'Madhya Pradesh', stateCode: 'MP' },
  '24': { stateName: 'Gujarat', stateCode: 'GJ' },
  '26': { stateName: 'Dadra & Nagar Haveli and Daman & Diu', stateCode: 'DD' },
  '27': { stateName: 'Maharashtra', stateCode: 'MH' },
  '28': { stateName: 'Andhra Pradesh', stateCode: 'AP' },
  '29': { stateName: 'Karnataka', stateCode: 'KA' },
  '30': { stateName: 'Goa', stateCode: 'GA' },
  '31': { stateName: 'Lakshadweep', stateCode: 'LD' },
  '32': { stateName: 'Kerala', stateCode: 'KL' },
  '33': { stateName: 'Tamil Nadu', stateCode: 'TN' },
  '34': { stateName: 'Puducherry', stateCode: 'PY' },
  '35': { stateName: 'Andaman & Nicobar Islands', stateCode: 'AN' },
  '36': { stateName: 'Telangana', stateCode: 'TS' },
  '37': { stateName: 'Andhra Pradesh', stateCode: 'AP' },
  '38': { stateName: 'Ladakh', stateCode: 'LA' },
  '97': { stateName: 'Other Territory', stateCode: 'OT' },
  '99': { stateName: 'Centre Jurisdiction', stateCode: 'CJ' }
};

// -----------------------------------------------------------------------------
// PAN 4th Character -> Entity Type Mapping
// -----------------------------------------------------------------------------
export const PAN_ENTITY_TYPE_MAP: Record<string, string> = {
  'C': 'Company (Private / Public Limited)',
  'P': 'Individual / Sole Proprietorship',
  'H': 'Hindu Undivided Family (HUF)',
  'F': 'Partnership Firm / LLP',
  'A': 'Association of Persons (AOP)',
  'T': 'Trust',
  'B': 'Body of Individuals (BOI)',
  'L': 'Local Authority',
  'J': 'Artificial Juridical Person',
  'G': 'Government Agency'
};

const GST_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export class GstinService {
  /**
   * Validate GSTIN format using standard Indian regex
   */
  public static isValidFormat(gstin: string): boolean {
    if (!gstin || typeof gstin !== 'string') return false;
    const clean = gstin.trim().toUpperCase();
    const regex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    return regex.test(clean);
  }

  /**
   * Calculate and verify Indian Mod-36 checksum
   */
  public static verifyChecksum(gstin: string): boolean {
    const clean = gstin.trim().toUpperCase();
    if (clean.length !== 15) return false;

    let factor = 1;
    let sum = 0;
    const checkChar = clean[14];

    for (let i = 0; i < 14; i++) {
      const codePoint = GST_CHARS.indexOf(clean[i]);
      if (codePoint === -1) return false;

      let addend = factor * codePoint;
      factor = factor === 2 ? 1 : 2;
      addend = Math.floor(addend / 36) + (addend % 36);
      sum += addend;
    }

    const remainder = sum % 36;
    const checkCodePoint = (36 - remainder) % 36;
    return GST_CHARS[checkCodePoint] === checkChar;
  }

  /**
   * Offline decode PAN, State, State Code, and Business Entity Type
   */
  public static decodeOffline(gstin: string): Partial<GstTaxpayerResult> {
    const clean = gstin.trim().toUpperCase();
    const stateNum = clean.slice(0, 2);
    const pan = clean.length >= 12 ? clean.slice(2, 12) : '';
    const entityChar = pan.length >= 4 ? pan[3] : '';
    const stateInfo = GST_STATE_MAP[stateNum] || { stateName: 'Maharashtra', stateCode: 'MH' };
    const entityType = PAN_ENTITY_TYPE_MAP[entityChar] || 'Business Entity';

    return {
      gstin: clean,
      pan,
      state: stateInfo.stateName,
      stateCode: stateInfo.stateCode,
      numericCode: stateNum,
      entityType
    };
  }

  /**
   * Comprehensive GST Lookup:
   * 1. Offline decode (State, PAN, Entity Type)
   * 2. CRM Database match (find existing customer/vendor with verified address)
   * 3. External API query (if API key or open provider available)
   */
  public static async lookup(rawGstin: string): Promise<GstTaxpayerResult> {
    const clean = (rawGstin || '').trim().toUpperCase().replace(/[^0-9A-Z]/g, '');

    const isValidFmt = this.isValidFormat(clean);
    const isChecksumValid = isValidFmt ? this.verifyChecksum(clean) : false;
    const offline = this.decodeOffline(clean);

    const baseResult: GstTaxpayerResult = {
      success: true,
      gstin: clean,
      isValidFormat: isValidFmt,
      isValidChecksum: isChecksumValid,
      pan: offline.pan || '',
      state: offline.state || 'Maharashtra',
      stateCode: offline.stateCode || 'MH',
      numericCode: offline.numericCode || '27',
      entityType: offline.entityType || 'Business Entity',
      source: 'OFFLINE_DECODER',
      gstStatus: isValidFmt ? 'ACTIVE' : 'UNKNOWN'
    };

    if (!isValidFmt) {
      return {
        ...baseResult,
        success: false,
        message: 'Invalid GSTIN format. Must be 15 alphanumeric characters (e.g. 27AAWCA1592J1Z2).'
      };
    }

    // Step 2: Check CRM Master Database for existing verified record
    try {
      const existingCustomer = await prisma.customerMaster.findFirst({
        where: { gstin: clean }
      });
      if (existingCustomer) {
        return {
          ...baseResult,
          companyName: existingCustomer.companyName,
          tradeName: existingCustomer.companyName,
          legalName: existingCustomer.companyName,
          billingAddress: existingCustomer.billingAddress,
          city: existingCustomer.city,
          pincode: existingCustomer.pincode || undefined,
          state: existingCustomer.state || baseResult.state,
          stateCode: existingCustomer.stateCode || baseResult.stateCode,
          source: 'CRM_CACHE',
          gstStatus: 'ACTIVE',
          message: 'Retrieved verified details from existing Customer Master record.'
        };
      }

      const existingVendor = await prisma.vendorMaster.findFirst({
        where: { gstin: clean }
      });
      if (existingVendor) {
        return {
          ...baseResult,
          companyName: existingVendor.companyName,
          tradeName: existingVendor.companyName,
          legalName: existingVendor.companyName,
          billingAddress: existingVendor.address,
          city: existingVendor.city,
          state: existingVendor.state || baseResult.state,
          source: 'CRM_CACHE',
          gstStatus: 'ACTIVE',
          message: 'Retrieved verified details from existing Vendor Master record.'
        };
      }
    } catch (e: any) {
      console.warn('Notice: CRM Cache check skipped:', e.message);
    }

    // Step 3: Query external GST provider if configured
    const apiKey = process.env.GST_API_KEY || process.env.GSTIN_API_KEY;
    if (apiKey) {
      try {
        // Support 1: GSTINCheck (Simple REST endpoint)
        const url1 = `https://sheet.gstincheck.co.in/check/${apiKey}/${clean}`;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 6000);

        const res = await fetch(url1, { signal: controller.signal });
        clearTimeout(timeout);

        if (res.ok) {
          const json: any = await res.json();
          if (json && json.flag && json.data) {
            const d = json.data;
            const addr = d.pradr?.addr || {};
            const addressParts = [
              addr.bno,
              addr.bnm,
              addr.st,
              addr.loc,
              addr.dst
            ].filter(Boolean);

            return {
              ...baseResult,
              companyName: d.tradeNam || d.lgnm,
              tradeName: d.tradeNam,
              legalName: d.lgnm,
              billingAddress: addressParts.join(', ') || addr.st || baseResult.state,
              city: addr.dst || addr.loc || 'Pune',
              pincode: addr.pncd || '',
              gstStatus: d.sts || 'ACTIVE',
              constitutionOfBusiness: d.ctb || baseResult.entityType,
              registrationDate: d.rgdt,
              source: 'GST_API',
              message: 'Verified live with Goods and Services Tax Network (GSTN).'
            };
          }
        }
      } catch (err: any) {
        console.warn('Notice: External GST API query failed:', err.message);
      }
    }

    // Fallback: return rich offline decoded details
    return {
      ...baseResult,
      message: `Decoded 15-digit GSTIN: PAN ${baseResult.pan}, State ${baseResult.state} (${baseResult.stateCode}), Type: ${baseResult.entityType}. (Connect GST_API_KEY for live Business Name & Street Address).`
    };
  }
}
