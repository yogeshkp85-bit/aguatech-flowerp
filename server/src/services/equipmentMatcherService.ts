import { prisma } from '../db';
import {
  MASTER_EQUIPMENT_CATALOG,
  MasterProductDefinition,
  CatalogSpecRow
} from '../data/productCatalog';

export interface MatchedEquipmentModel {
  itemCode: string;
  erpCode?: string;
  modelNumber: string;
  name: string;
  brand: string;
  category: string;
  presetKey?: string;
  loadCapacity: string;
  liftHeight: string;
  dimensions: string;
  powerSupply: string;
  keyHighlights?: string;
  descriptionBullets: string[];
  specRows: CatalogSpecRow[];
  availabilityStatus: 'READY_STOCK' | 'MADE_TO_ORDER';
  availabilityLabel: string;
  matchScore: number;
  matchReason: string;
}

export interface ExtractedInquirySpecs {
  capacityKg: number | null;
  capacityLabel: string | null;
  liftHeightMeters: number | null;
  liftHeightLabel: string | null;
  platformDims: string | null;
  driveType: 'MANUAL' | 'SEMI_ELECTRIC' | 'FULL_ELECTRIC' | 'BATTERY' | 'PNEUMATIC_HYDRAULIC' | null;
  driveLabel: string | null;
  materialGrade: 'SS304' | null;
  mountType: 'PIT' | 'PITLESS' | 'MOBILE' | 'SELF_PROPELLED' | null;
  mountLabel: string | null;
  brandPreference: string | null;
  powerSupplyMention: string | null;
  quantity: number | null;
  cityState: string | null;
  rawSummaryTokens: string[];
}

export interface TailoredChecklist {
  notedSpecs: string[];
  remainingQuestions: string[];
}

export interface EquipmentMatchResult {
  confidence: 'EXACT_MODEL' | 'SPEC_MATCH' | 'CATEGORY_SUGGESTION' | 'NONE';
  detectedFamily: string;
  extractedSpecs: ExtractedInquirySpecs;
  matchedModels: MatchedEquipmentModel[];
}

interface IndexedCatalogEntry {
  itemCode: string;
  erpCode: string;
  modelNumber: string;
  name: string;
  brand: string;
  category: string;
  presetKey: string;
  stockQuantity: number;
  loadCapacity: string;
  liftHeight: string;
  dimensions: string;
  powerSupply: string;
  keyHighlights: string;
  searchAliases: string;
  descriptionBullets: string[];
  specRows: CatalogSpecRow[];
  capacityKgValues: number[];
  liftHeightMetersValues: number[];
  normCode: string;
  normErpCode: string;
  normText: string;
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'your', 'our', 'are', 'you',
  'have', 'has', 'was', 'were', 'will', 'can', 'need', 'needed', 'required', 'require',
  'inquiry', 'enquiry', 'product', 'equipment', 'machine', 'machinery', 'industrial',
  'aguatech', 'engineers', 'pvt', 'ltd', 'private', 'limited', 'india', 'pune',
  'please', 'kindly', 'send', 'share', 'quote', 'quotation', 'price', 'rate', 'best',
  'details', 'detail', 'catalog', 'catalogue', 'indiamart', 'tradeindia', 'whatsapp',
  'email', 'phone', 'mobile', 'buyer', 'seller', 'company', 'address', 'dear', 'sir',
  'madam', 'hello', 'regards', 'thanks', 'thank', 'unit', 'units', 'nos', 'qty'
]);

const BRAND_NAMES = ['AEPL', 'STAKON', 'DINGLI', 'INDEF', 'VANJAX', 'LIUGONG', 'ACE', 'KITO'];

function normalizeTokenText(text: string): string {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeCodeCompact(code: string): string {
  return String(code || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function parseCapacityValuesKg(text: string): number[] {
  const results = new Set<number>();
  const clean = String(text || '')
    .replace(/(\d),(\d{3})/g, '$1$2')
    .toLowerCase();

  // Match ton / tonnes / mt / t
  const tonRegex = /\b(\d+(?:\.\d+)?)\s*(?:tonnes?|tons?|mt|t)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = tonRegex.exec(clean)) !== null) {
    const val = parseFloat(m[1]);
    if (Number.isFinite(val) && val >= 0.1 && val <= 100) {
      results.add(Math.round(val * 1000));
    }
  }

  // Match kg / kgs / kilogram
  const kgRegex = /\b(\d+(?:\.\d+)?)\s*(?:kgs?|kilograms?)\b/gi;
  while ((m = kgRegex.exec(clean)) !== null) {
    const val = parseFloat(m[1]);
    if (Number.isFinite(val) && val >= 25 && val <= 100000) {
      results.add(Math.round(val));
    }
  }

  return Array.from(results);
}

function parseLiftHeightMeters(text: string): number[] {
  const results = new Set<number>();
  const clean = String(text || '')
    .replace(/(\d),(\d{3})/g, '$1$2')
    .toLowerCase();

  // Ignore dimension patterns like 1200 x 800 mm when looking for heights unless height keyword is present
  const mRegex = /\b(\d+(?:\.\d+)?)\s*(?:meters?|metres?|mtrs?|mtr|m)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = mRegex.exec(clean)) !== null) {
    const val = parseFloat(m[1]);
    // Skip very small decimal unless >= 0.4m (e.g. 0.8m high-lift) and <= 60m
    if (Number.isFinite(val) && val >= 0.4 && val <= 60) {
      results.add(Number(val.toFixed(2)));
    }
  }

  const ftRegex = /\b(\d+(?:\.\d+)?)\s*(?:feet|foot|ft)\b/gi;
  while ((m = ftRegex.exec(clean)) !== null) {
    const val = parseFloat(m[1]) * 0.3048;
    if (Number.isFinite(val) && val >= 0.5 && val <= 60) {
      results.add(Number(val.toFixed(2)));
    }
  }

  // For mm, look near lift / raised / platform / working / travel / max / chain / mast
  const mmHeightRegex = /(?:lift(?:ing)?|rais(?:ed|ing)|travel|working|platform|stacking|stroke|max(?:imum)?|height|min(?:imum)?\s*to)\s*[:\-]?\s*(\d{3,5})\s*mm\b|\b(\d{3,5})\s*mm\s*(?:lift(?:ing)?|rais(?:ed|ing)|travel|working|platform|height|max|stacking|clear|high|stroke)/gi;
  while ((m = mmHeightRegex.exec(clean)) !== null) {
    const raw = parseFloat(m[1] || m[2]);
    if (Number.isFinite(raw) && raw >= 400 && raw <= 45000) {
      results.add(Number((raw / 1000).toFixed(2)));
    }
  }

  return Array.from(results);
}

function splitDescriptionBullets(description?: string | null): string[] {
  if (!description) return [];
  return String(description)
    .split(/\r?\n/)
    .map(l => l.replace(/^[•\-\*]\s*/, '').trim())
    .filter(l => l.length > 4)
    .slice(0, 5);
}

function stripMarketplaceNoise(rawBody?: string | null): string {
  if (!rawBody) return '';
  const text = String(rawBody)
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<head[\s\S]*?<\/head>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\r/g, '');

  const noisePatterns = [
    /unsubscribe/i,
    /privacy policy/i,
    /terms of use/i,
    /download.*app/i,
    /call us at/i,
    /indiamart intermesh/i,
    /tradeindia\.com/i,
    /aguatech engineers/i,
    /wagholi/i,
    /disclaimer/i,
    /confidentiality notice/i
  ];

  const lines = text.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const kept: string[] = [];
  for (const line of lines) {
    if (line.length > 260) continue;
    if (noisePatterns.some(p => p.test(line))) continue;
    kept.push(line);
    if (kept.join(' ').length > 1000) break;
  }
  return kept.join(' ').slice(0, 1000);
}

export class EquipmentMatcherService {
  private static catalogCache: IndexedCatalogEntry[] | null = null;
  private static lastRefreshedAt: Date | null = null;

  private static buildEntry(raw: {
    itemCode: string;
    name: string;
    brand?: string;
    category: string;
    presetKey?: string;
    description?: string | null;
    stockQuantity?: number | null;
    specs?: any;
  }): IndexedCatalogEntry {
    const specs = raw.specs || {};
    const itemCode = String(raw.itemCode || '').trim();
    const modelNumber = String(specs.modelNumber || itemCode).trim();
    const erpCode = String(specs.erpCode || '').trim();
    const name = String(raw.name || itemCode).trim();
    const brand = String(specs.brand || raw.brand || (name.split(' ')[0] || 'AEPL')).toUpperCase();
    const category = String(raw.category || 'MATERIAL_HANDLING').trim().toUpperCase();
    const presetKey = String(specs.presetKey || '').trim().toUpperCase();
    const loadCapacity = String(specs.loadCapacity || 'Standard Industrial Rated').trim();
    const liftHeight = String(specs.liftHeight || 'Standard Configuration').trim();
    const dimensions = String(specs.dimensions || 'Standard Industrial Footprint').trim();
    const powerSupply = String(specs.powerSupply || 'Industrial Standard Drive').trim();
    const keyHighlights = String(specs.keyHighlights || '').trim();
    const searchAliases = String(specs.searchAliases || '').trim();
    const descriptionBullets = splitDescriptionBullets(raw.description);
    const specRows: CatalogSpecRow[] = Array.isArray(specs.specRows) ? specs.specRows.slice(0, 8) : [];

    const capacityKgValues = parseCapacityValuesKg(`${loadCapacity} ${name} ${keyHighlights}`);
    const liftHeightMetersValues = parseLiftHeightMeters(`${liftHeight} ${name}`);

    const normText = normalizeTokenText(
      [itemCode, erpCode, modelNumber, name, brand, category, presetKey, loadCapacity, liftHeight, dimensions, powerSupply, keyHighlights, searchAliases, descriptionBullets.join(' ')].join(' ')
    );

    return {
      itemCode,
      erpCode,
      modelNumber,
      name,
      brand,
      category,
      presetKey,
      stockQuantity: Number(raw.stockQuantity || 0),
      loadCapacity,
      liftHeight,
      dimensions,
      powerSupply,
      keyHighlights,
      searchAliases,
      descriptionBullets,
      specRows,
      capacityKgValues,
      liftHeightMetersValues,
      normCode: normalizeCodeCompact(itemCode),
      normErpCode: normalizeCodeCompact(erpCode),
      normText
    };
  }

  private static initializeFromStaticCatalog(): IndexedCatalogEntry[] {
    return MASTER_EQUIPMENT_CATALOG.map((item: MasterProductDefinition) =>
      this.buildEntry({
        itemCode: item.itemCode,
        name: item.name,
        brand: item.brand,
        category: item.category,
        presetKey: item.presetKey,
        description: item.description,
        stockQuantity: item.stockQuantity,
        specs: item.specs
      })
    );
  }

  private static getCatalog(): IndexedCatalogEntry[] {
    if (!this.catalogCache) {
      this.catalogCache = this.initializeFromStaticCatalog();
    }
    return this.catalogCache;
  }

  /**
   * Synchronizes the in-memory matcher index from live Prisma ProductMaster rows
   * so user edits to name/description/stock/specs in Master Data Hub take effect immediately.
   * Never reads or exposes basePrice in First Email matching results.
   */
  public static async refreshFromDatabase(): Promise<{ count: number; refreshedAt: Date }> {
    const dbRows = await prisma.productMaster.findMany({
      where: { isActive: true },
      orderBy: [{ category: 'asc' }, { itemCode: 'asc' }]
    });

    const baseMap = new Map<string, IndexedCatalogEntry>();
    for (const staticEntry of this.initializeFromStaticCatalog()) {
      baseMap.set(staticEntry.itemCode.toUpperCase(), staticEntry);
    }

    for (const row of dbRows) {
      let parsedSpecs: any = {};
      if (row.specsJson) {
        try {
          parsedSpecs = JSON.parse(row.specsJson);
        } catch {
          parsedSpecs = {};
        }
      }
      const existingStatic = baseMap.get(row.itemCode.toUpperCase());
      const mergedEntry = this.buildEntry({
        itemCode: row.itemCode,
        name: row.name,
        brand: parsedSpecs.brand || existingStatic?.brand || 'AEPL',
        category: row.category,
        presetKey: parsedSpecs.presetKey || existingStatic?.presetKey,
        description: row.description || (existingStatic ? existingStatic.descriptionBullets.join('\n') : null),
        stockQuantity: row.stockQuantity,
        specs: Object.keys(parsedSpecs).length > 0 ? parsedSpecs : (existingStatic ? {
          erpCode: existingStatic.erpCode,
          modelNumber: existingStatic.modelNumber,
          brand: existingStatic.brand,
          presetKey: existingStatic.presetKey,
          loadCapacity: existingStatic.loadCapacity,
          liftHeight: existingStatic.liftHeight,
          dimensions: existingStatic.dimensions,
          powerSupply: existingStatic.powerSupply,
          keyHighlights: existingStatic.keyHighlights,
          searchAliases: existingStatic.searchAliases,
          specRows: existingStatic.specRows
        } : {})
      });
      baseMap.set(row.itemCode.toUpperCase(), mergedEntry);
    }

    this.catalogCache = Array.from(baseMap.values());
    this.lastRefreshedAt = new Date();
    return { count: this.catalogCache.length, refreshedAt: this.lastRefreshedAt };
  }

  public static getCacheStats(): { count: number; lastRefreshedAt: Date | null } {
    return {
      count: this.getCatalog().length,
      lastRefreshedAt: this.lastRefreshedAt
    };
  }

  /**
   * Maps free-text inquiry onto likely catalog families / presets
   */
  public static detectCatalogFamily(text: string): {
    familyKey: string;
    preferredCategories: string[];
    preferredPresets: string[];
  } {
    const t = String(text || '').toLowerCase();

    if (/\b(?:car\s*wash|washing\s*lifts?|two\s*post|four\s*post|garage\s*lifts?|vehicle\s*lifts?|workshop\s*press(?:es)?)\b/i.test(t)) {
      return {
        familyKey: 'AUTOMOTIVE_LIFTS',
        preferredCategories: ['AUTOMOTIVE_LIFTS'],
        preferredPresets: ['SCISSOR_LIFT', 'CUSTOM']
      };
    }

    if (/\b(?:goods\s*lifts?|floor\s*lifts?|mezzanine\s*lifts?|cargo\s*lifts?|material\s*lifts?|freight\s*lifts?|cage\s*lifts?)\b/i.test(t)) {
      return {
        familyKey: 'GOODS_LIFTS',
        preferredCategories: ['GOODS_LIFTS'],
        preferredPresets: ['GOODS_LIFT']
      };
    }

    if (/\b(?:boom\s*lifts?|articulating|telescopic\s*booms?|aerial\s*work\s*platforms?|mewps?|cherry\s*pickers?|vertical\s*masts?|self[- ]propelled\s*scissors?|aluminium\s*(?:aerial\s*)?ladders?|aluminum\s*(?:aerial\s*)?ladders?|scaffold(?:ing)?\s*towers?)\b/i.test(t) ||
      (/\b(?:dingli)\b/i.test(t) && !/pallet|stacker/i.test(t))) {
      return {
        familyKey: 'AERIAL_WORK_PLATFORMS',
        preferredCategories: ['AERIAL_WORK_PLATFORMS'],
        preferredPresets: ['AERIAL_WORK_PLATFORM']
      };
    }

    if (/\b(?:scissor\s*lifts?|lift\s*tables?|low[- ]profile\s*(?:scissors?|tables?)|hydraulic\s*tables?|die\s*loading\s*tables?|work\s*positioners?)\b/i.test(t)) {
      return {
        familyKey: 'SCISSOR_LIFTS',
        preferredCategories: ['SCISSOR_LIFTS', 'AERIAL_WORK_PLATFORMS'],
        preferredPresets: ['SCISSOR_LIFT', 'MOBILE_SCISSOR_LIFT', 'LOW_PROFILE_SCISSOR']
      };
    }

    if (/\b(?:reach\s*trucks?|reach\s*stackers?|vna|articulated\s*forklifts?)\b/i.test(t)) {
      return {
        familyKey: 'REACH_TRUCKS',
        preferredCategories: ['REACH_TRUCKS', 'STACKERS'],
        preferredPresets: ['REACH_TRUCK', 'ELECTRIC_STACKER']
      };
    }

    if (/\b(?:forklifts?|fork\s*lifts?|counterbalance\s*trucks?)\b/i.test(t) && !/stacker|pallet\s*truck/i.test(t)) {
      return {
        familyKey: 'FORKLIFTS',
        preferredCategories: ['FORKLIFTS', 'STACKERS'],
        preferredPresets: ['ELECTRIC_FORKLIFT', 'REACH_TRUCK']
      };
    }

    if (/\b(?:tow\s*trucks?|tuggers?|tractor\s*tugs?|baggage\s*tractors?)\b/i.test(t)) {
      return {
        familyKey: 'TOW_TRUCKS',
        preferredCategories: ['TOW_TRUCKS'],
        preferredPresets: ['ELECTRIC_PALLET_TRUCK', 'ELECTRIC_FORKLIFT']
      };
    }

    if (/\b(?:drums?|barrels?|tilters?|shifters?|carboys?)\b/i.test(t)) {
      return {
        familyKey: 'DRUM_HANDLING',
        preferredCategories: ['DRUM_HANDLING'],
        preferredPresets: ['DRUM_HANDLER']
      };
    }

    if (/\b(?:stackers?|straddle\s*stackers?|counter\s*balance\s*stackers?|counterbalance\s*stackers?|die\s*stackers?)\b/i.test(t)) {
      return {
        familyKey: 'STACKERS',
        preferredCategories: ['STACKERS', 'REACH_TRUCKS'],
        preferredPresets: ['ELECTRIC_STACKER', 'SEMI_ELECTRIC_STACKER', 'MANUAL_STACKER', 'REACH_TRUCK']
      };
    }

    if (/\b(?:docks?|levelers?|levellers?|yard\s*ramps?|container\s*ramps?|loading\s*ramps?|bridge\s*plates?)\b/i.test(t)) {
      return {
        familyKey: 'DOCK_EQUIPMENT',
        preferredCategories: ['DOCK_EQUIPMENT'],
        preferredPresets: ['DOCK_LEVELER']
      };
    }

    if (/\b(?:chain\s*hoists?|wire\s*rope\s*hoists?|chain\s*pulleys?|chain\s*blocks?|indef|kito)\b/i.test(t) && !/crane|jib|gantry|eot/i.test(t)) {
      return {
        familyKey: 'HOISTS',
        preferredCategories: ['HOISTS', 'CRANES'],
        preferredPresets: ['CRANE']
      };
    }

    if (/\b(?:cranes?|jibs?|eot|gantry|girder|xy[- ]rail|floor\s*cranes?|engine\s*cranes?|hydra\s*cranes?)\b/i.test(t)) {
      return {
        familyKey: 'CRANES',
        preferredCategories: ['CRANES', 'HOISTS'],
        preferredPresets: ['CRANE', 'FLOOR_CRANE']
      };
    }

    if (/\b(?:pallet\s*trucks?|hpt|bopt|ept|ahpt|hand\s*pallets?|walkie|reel\s*carriers?|roll\s*carriers?|paper\s*rolls?|die\s*platforms?|high\s*lift\s*pallets?)\b/i.test(t)) {
      return {
        familyKey: 'PALLET_TRUCKS',
        preferredCategories: ['PALLET_TRUCKS'],
        preferredPresets: ['HAND_PALLET_TRUCK', 'ELECTRIC_PALLET_TRUCK']
      };
    }

    if (/\b(?:hydraulic\s*lifts?)\b/i.test(t)) {
      return {
        familyKey: 'GOODS_LIFTS',
        preferredCategories: ['GOODS_LIFTS', 'SCISSOR_LIFTS'],
        preferredPresets: ['GOODS_LIFT', 'SCISSOR_LIFT']
      };
    }

    return {
      familyKey: 'GENERAL_MHE',
      preferredCategories: [],
      preferredPresets: []
    };
  }

  /**
   * Extracts structured technical parameters stated in buyer's inquiry
   */
  public static extractInquirySpecs(lead: {
    productName: string;
    quantity?: number | string | null;
    city?: string | null;
    state?: string | null;
    rawEmailBody?: string | null;
    buyerDetailsJson?: string | null;
    originalSubject?: string | null;
  }): ExtractedInquirySpecs {
    let parsedMeta: Record<string, any> = {};
    let metaTextParts: string[] = [];
    if (lead.buyerDetailsJson) {
      try {
        parsedMeta = JSON.parse(lead.buyerDetailsJson);
        const candidateKeys = [
          'originalSubject', 'subject', 'customSpecs', 'rawSpecifications', 'specifications',
          'description', 'requirement', 'Load Capacity', 'Capacity', 'Lifting Height',
          'Height', 'Platform Size', 'Usage', 'Application', 'Brand', 'Power Source', 'Drive Type'
        ];
        for (const k of candidateKeys) {
          if (parsedMeta[k] && typeof parsedMeta[k] === 'string') {
            metaTextParts.push(`${k}: ${parsedMeta[k]}`);
          }
        }
        if (Array.isArray(parsedMeta.productItems)) {
          for (const it of parsedMeta.productItems) {
            if (it?.productName) metaTextParts.push(String(it.productName));
            if (it?.customSpecs) metaTextParts.push(String(it.customSpecs));
          }
        }
      } catch {
        parsedMeta = {};
      }
    }

    const cleanedRawBody = stripMarketplaceNoise(lead.rawEmailBody);
    const primaryText = [lead.productName, lead.originalSubject, ...metaTextParts].filter(Boolean).join(' | ');
    const combinedText = [primaryText, cleanedRawBody].filter(Boolean).join(' | ');

    // 1. Capacity (prefer productName/meta over email body)
    const primaryCaps = parseCapacityValuesKg(primaryText);
    const bodyCaps = primaryCaps.length === 0 ? parseCapacityValuesKg(cleanedRawBody) : [];
    const capCandidates = primaryCaps.length > 0 ? primaryCaps : bodyCaps;
    const capacityKg = capCandidates.length > 0 ? capCandidates[0] : null;
    const capacityLabel = capacityKg !== null
      ? (capacityKg >= 1000 && capacityKg % 500 === 0
          ? `${capacityKg.toLocaleString('en-IN')} Kg (${(capacityKg / 1000).toFixed(capacityKg % 1000 === 0 ? 1 : 2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')} Ton)`
          : `${capacityKg.toLocaleString('en-IN')} Kg`)
      : null;

    // 2. Lift height (prefer primaryText over body)
    const primaryHeights = parseLiftHeightMeters(primaryText);
    const bodyHeights = primaryHeights.length === 0 ? parseLiftHeightMeters(cleanedRawBody) : [];
    const heightCandidates = primaryHeights.length > 0 ? primaryHeights : bodyHeights;
    const liftHeightMeters = heightCandidates.length > 0 ? heightCandidates[0] : null;
    const liftHeightLabel = liftHeightMeters !== null
      ? `${liftHeightMeters}m (${Math.round(liftHeightMeters * 1000)} mm)`
      : null;

    // 3. Platform / Fork dimensions
    const dimMatch = combinedText.match(/\b(\d{3,4})\s*[x×*]\s*(\d{3,4})(?:\s*[x×*]\s*(\d{2,4}))?\s*(?:mm|cm|ft)?\b/i);
    const platformDims = dimMatch
      ? `${dimMatch[1]} x ${dimMatch[2]}${dimMatch[3] ? ` x ${dimMatch[3]}` : ''} mm`
      : null;

    // 4. Drive type
    let driveType: ExtractedInquirySpecs['driveType'] = null;
    let driveLabel: string | null = null;
    if (/\b(?:full[- ]?electric|fully\s*electric|bopt|walkie\s*electric|self[- ]?propelled\s*electric|ac\s*drive)\b/i.test(combinedText)) {
      driveType = 'FULL_ELECTRIC';
      driveLabel = 'Full Electric / Motorized';
    } else if (/\b(?:semi[- ]?electric|semi\s*battery|manual\s*push.*electric)\b/i.test(combinedText)) {
      driveType = 'SEMI_ELECTRIC';
      driveLabel = 'Semi-Electric (Manual Travel + Electric Lift)';
    } else if (/\b(?:manual\s*hydraulic|hand\s*operated|hand\s*pump|manual|foot\s*pump)\b/i.test(combinedText)) {
      driveType = 'MANUAL';
      driveLabel = 'Manual Hydraulic';
    } else if (/\b(?:battery\s*operated|li-?ion|lithium|24v|48v|electric)\b/i.test(combinedText)) {
      driveType = 'BATTERY';
      driveLabel = 'Battery / Electric Operated';
    } else if (/\b(?:pneumatic|air[- ]?over[- ]?oil|flameproof|flp)\b/i.test(combinedText)) {
      driveType = 'PNEUMATIC_HYDRAULIC';
      driveLabel = 'Pneumatic-Hydraulic / Specialized';
    }

    // 5. Material Grade
    const materialGrade: 'SS304' | null = /\b(?:ss\s*304|ss304|stainless\s*steel|pharma\s*grade|cleanroom|galvanized)\b/i.test(combinedText)
      ? 'SS304'
      : null;

    // 6. Mount / mobility type
    let mountType: ExtractedInquirySpecs['mountType'] = null;
    let mountLabel: string | null = null;
    if (/\b(?:pitless|pit[- ]?less|floor\s*mounted|low[- ]?profile|ramp\s*entry|surface\s*mounted)\b/i.test(combinedText)) {
      mountType = 'PITLESS';
      mountLabel = 'Pitless / Floor-Mounted';
    } else if (/\b(?:pit[- ]?mounted|in[- ]?pit|civil\s*pit)\b/i.test(combinedText)) {
      mountType = 'PIT';
      mountLabel = 'Pit-Mounted';
    } else if (/\b(?:self[- ]?propelled|drivable)\b/i.test(combinedText)) {
      mountType = 'SELF_PROPELLED';
      mountLabel = 'Self-Propelled';
    } else if (/\b(?:mobile|portable|towable|trolley|on\s*wheels)\b/i.test(combinedText)) {
      mountType = 'MOBILE';
      mountLabel = 'Mobile / Portable';
    }

    // 7. Brand preference
    let brandPreference: string | null = null;
    for (const b of BRAND_NAMES) {
      if (new RegExp(`\\b${b}\\b`, 'i').test(combinedText)) {
        brandPreference = b;
        break;
      }
    }

    // 8. Power supply mention
    let powerSupplyMention: string | null = null;
    const powerMatch = combinedText.match(/\b(3[- ]?phase|three[- ]?phase|415\s*v|single[- ]?phase|230\s*v|220\s*v|24\s*v|48\s*v)\b/i);
    if (powerMatch) {
      powerSupplyMention = powerMatch[1].replace(/\s+/g, ' ').trim();
    }

    // 9. Quantity
    let quantity: number | null = null;
    if (lead.quantity !== undefined && lead.quantity !== null && Number(lead.quantity) > 0) {
      quantity = Number(lead.quantity);
    } else {
      const qtyMatch = combinedText.match(/\b(?:qty|quantity)\s*[:\-]?\s*(\d{1,4})\b/i);
      if (qtyMatch) quantity = parseInt(qtyMatch[1], 10);
    }

    // 10. City / State
    const cityState = [lead.city, lead.state].map(s => String(s || '').trim()).filter(Boolean).join(', ') || null;

    // 11. Token list from product name + subject + specs
    const rawSummaryTokens = Array.from(
      new Set(
        normalizeTokenText(primaryText)
          .split(' ')
          .filter(tok => tok.length >= 2 && !STOP_WORDS.has(tok) && !/^\d+(\.\d+)?$/.test(tok))
      )
    );

    return {
      capacityKg,
      capacityLabel,
      liftHeightMeters,
      liftHeightLabel,
      platformDims,
      driveType,
      driveLabel,
      materialGrade,
      mountType,
      mountLabel,
      brandPreference,
      powerSupplyMention,
      quantity,
      cityState,
      rawSummaryTokens
    };
  }

  /**
   * Finds top 2-3 matching equipment models from the 282-model Master Product Catalog
   */
  public static findMatchingModels(
    lead: {
      productName: string;
      quantity?: number | string | null;
      city?: string | null;
      state?: string | null;
      rawEmailBody?: string | null;
      buyerDetailsJson?: string | null;
      originalSubject?: string | null;
    },
    options: { maxResults?: number } = {}
  ): EquipmentMatchResult {
    const maxResults = options.maxResults ?? 3;
    const catalog = this.getCatalog();
    const extracted = this.extractInquirySpecs(lead);

    const familyCheckText = `${lead.productName || ''} ${lead.originalSubject || ''}`.trim();
    const family = this.detectCatalogFamily(familyCheckText);
    const fullCheckFamily = family.familyKey === 'GENERAL_MHE'
      ? this.detectCatalogFamily(`${familyCheckText} ${stripMarketplaceNoise(lead.rawEmailBody)}`)
      : family;

    const cleanedRawBody = stripMarketplaceNoise(lead.rawEmailBody);
    const cleanSubjectAndMeta = `${lead.productName || ''} ${lead.originalSubject || ''}`.trim();
    const compactLeadText = normalizeCodeCompact(`${cleanSubjectAndMeta} ${cleanedRawBody}`);
    const spacedLeadText = ` ${normalizeTokenText(cleanSubjectAndMeta)} `;
    const normProductName = normalizeTokenText(lead.productName || '');

    // Check if inquiry contains an explicit exact model code or ERP code from catalog before generic exit
    let hasExactModelCode = false;
    for (const entry of catalog) {
      const normCodeSpaced = normalizeTokenText(entry.itemCode);
      if (
        (entry.normCode.length >= 4 && compactLeadText.includes(entry.normCode)) ||
        (normCodeSpaced.length >= 3 && spacedLeadText.includes(` ${normCodeSpaced} `)) ||
        (entry.normErpCode.length >= 6 && compactLeadText.includes(entry.normErpCode))
      ) {
        hasExactModelCode = true;
        break;
      }
    }

    // If the inquiry is completely generic with zero domain keywords, zero specs, and no model code, avoid forcing random mismatches
    const isTooGeneric =
      !hasExactModelCode &&
      fullCheckFamily.familyKey === 'GENERAL_MHE' &&
      extracted.capacityKg === null &&
      extracted.liftHeightMeters === null &&
      extracted.brandPreference === null &&
      extracted.rawSummaryTokens.length <= 1;

    if (isTooGeneric) {
      return {
        confidence: 'NONE',
        detectedFamily: 'GENERAL_MHE',
        extractedSpecs: extracted,
        matchedModels: []
      };
    }

    const scored: Array<{ entry: IndexedCatalogEntry; score: number; reasons: string[]; exactModel: boolean }> = [];

    for (const entry of catalog) {
      let score = 0;
      const reasons: string[] = [];
      let exactModel = false;

      // 1. Exact model / ERP code hit (strict word match for short codes, compact match for >=4 char codes)
      const normCodeSpaced = normalizeTokenText(entry.itemCode);
      if (
        (entry.normCode.length >= 4 && compactLeadText.includes(entry.normCode)) ||
        (normCodeSpaced.length >= 3 && spacedLeadText.includes(` ${normCodeSpaced} `))
      ) {
        score += 120;
        exactModel = true;
        reasons.push(`Exact model reference (${entry.itemCode})`);
      } else if (entry.normErpCode.length >= 6 && compactLeadText.includes(entry.normErpCode)) {
        score += 110;
        exactModel = true;
        reasons.push(`ERP code match (${entry.erpCode})`);
      }

      // 2. Category / Family alignment
      if (fullCheckFamily.preferredCategories.length > 0) {
        const catIdx = fullCheckFamily.preferredCategories.indexOf(entry.category);
        if (catIdx === 0) {
          score += 36;
          reasons.push('Primary equipment family');
        } else if (catIdx > 0) {
          score += 18;
        } else {
          // Wrong family -> strong penalty unless exact code matched
          score -= exactModel ? 0 : 45;
        }

        if (fullCheckFamily.preferredPresets.includes(entry.presetKey)) {
          score += 12;
        }
      }

      // 3. Capacity proximity scoring
      if (extracted.capacityKg !== null && entry.capacityKgValues.length > 0) {
        let bestDiffRatio = Infinity;
        for (const cap of entry.capacityKgValues) {
          const denom = Math.max(extracted.capacityKg, cap, 1);
          const ratio = Math.abs(cap - extracted.capacityKg) / denom;
          if (ratio < bestDiffRatio) bestDiffRatio = ratio;
        }
        if (bestDiffRatio === 0) {
          score += 42;
          reasons.push(`Exact ${extracted.capacityLabel} capacity`);
        } else if (bestDiffRatio <= 0.25) {
          score += 24;
          reasons.push('Close capacity match');
        } else if (bestDiffRatio <= 0.5) {
          score += 10;
        } else if (bestDiffRatio > 1.2) {
          score -= 14;
        }
      }

      // 4. Lift / Working Height proximity scoring (monotonic so closest reach wins even for custom heights like 24m)
      if (extracted.liftHeightMeters !== null && entry.liftHeightMetersValues.length > 0) {
        let bestHeightDiff = Infinity;
        for (const h of entry.liftHeightMetersValues) {
          const diff = Math.abs(h - extracted.liftHeightMeters);
          if (diff < bestHeightDiff) bestHeightDiff = diff;
        }
        if (bestHeightDiff <= 0.35) {
          score += 36;
          reasons.push(`Exact ${extracted.liftHeightMeters}m lift height`);
        } else if (bestHeightDiff <= 1.2) {
          score += 24;
          reasons.push('Close lift height');
        } else if (bestHeightDiff <= 3.0) {
          score += 12;
        } else {
          score -= Math.min(28, Math.round(bestHeightDiff * 1.8));
        }
      }

      // 5. Drive type alignment
      if (extracted.driveType) {
        const isEntryManual = /\bmanual\b|hand pump|hand pallet|spur-gear|manually/i.test(entry.normText) && !/semi electric|semi-electric|full electric|full-electric|battery/i.test(entry.normText);
        const isEntrySemi = /semi electric|semi-electric|manual push.*electric lift/i.test(entry.normText);
        const isEntryFullElec = /full electric|full-electric|battery|traction|li ion|24v|48v|self propelled|ac drive|electro hydraulic/i.test(entry.normText);
        const isEntryPneumatic = /pneumatic|air over oil|flameproof/i.test(entry.normText);

        if (extracted.driveType === 'MANUAL') {
          if (isEntryManual) {
            score += 22;
            reasons.push('Manual drive');
          } else if (isEntryFullElec || isEntrySemi) {
            score -= 14;
          }
        } else if (extracted.driveType === 'SEMI_ELECTRIC') {
          if (isEntrySemi) {
            score += 26;
            reasons.push('Semi-electric match');
          } else if (isEntryManual) {
            score -= 10;
          }
        } else if (extracted.driveType === 'FULL_ELECTRIC' || extracted.driveType === 'BATTERY') {
          if (isEntryFullElec && !isEntrySemi) {
            score += 22;
            reasons.push('Electric / battery drive');
          } else if (isEntryManual) {
            score -= 16;
          }
        } else if (extracted.driveType === 'PNEUMATIC_HYDRAULIC') {
          if (isEntryPneumatic) score += 20;
        }
      }

      // 6. Special construction & mounting alignments (SS304, pit/pitless, reel, high-lift, scissor, counterbalance, reach, boom)
      if (extracted.materialGrade === 'SS304') {
        if (/ss304|ss 304|stainless/i.test(entry.normText)) {
          score += 30;
          reasons.push('SS304 pharma/food grade');
        } else {
          score -= 12;
        }
      }
      if (extracted.mountType === 'PITLESS') {
        if (/pitless|floor mounted|low profile|ramp|fm\b/i.test(entry.normText)) {
          score += 24;
          reasons.push('Pitless / floor-mounted');
        } else if (/pit mounted|pm\b/i.test(entry.normText)) {
          score -= 8;
        }
      } else if (extracted.mountType === 'PIT') {
        if (/pit mounted|pm\b/i.test(entry.normText)) {
          score += 24;
          reasons.push('Pit-mounted');
        } else if (/pitless|floor mounted/i.test(entry.normText)) {
          score -= 6;
        }
      } else if (extracted.mountType === 'SELF_PROPELLED') {
        if (/self propelled|aspsl|scissor.*4wd|drivable/i.test(entry.normText)) {
          score += 22;
          reasons.push('Self-propelled');
        }
      } else if (extracted.mountType === 'MOBILE') {
        if (/mobile|towable|yard ramp|floor crane/i.test(entry.normText)) {
          score += 18;
          reasons.push('Mobile chassis');
        }
      }

      // 7. Brand preference
      if (extracted.brandPreference) {
        if (entry.brand === extracted.brandPreference) {
          score += 20;
          reasons.push(`${entry.brand} brand`);
        } else {
          score -= 8;
        }
      }

      // 8. Token & phrase overlap from inquiry text
      let tokenHits = 0;
      for (const tok of extracted.rawSummaryTokens) {
        if (entry.normText.includes(tok)) {
          tokenHits++;
          score += 4;
        }
      }
      if (normProductName.length >= 6 && entry.normText.includes(normProductName)) {
        score += 20;
      }

      // Small tie-breaker favouring ready-stock popular models
      if (entry.stockQuantity > 0 && score > 15) {
        score += 2;
      }

      if (score >= 18 || (tokenHits >= 2 && score >= 12)) {
        scored.push({ entry, score, reasons, exactModel });
      }
    }

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.entry.stockQuantity - a.entry.stockQuantity;
    });

    const topScore = scored[0]?.score || 0;
    const minCutoff = topScore >= 95 ? Math.max(55, topScore * 0.58) : 18;
    const top = scored.filter((item, idx) => idx === 0 || item.score >= minCutoff).slice(0, maxResults);
    if (top.length === 0) {
      return {
        confidence: 'NONE',
        detectedFamily: fullCheckFamily.familyKey,
        extractedSpecs: extracted,
        matchedModels: []
      };
    }

    const bestScore = top[0].score;
    const hasPhysicalSpecs =
      extracted.capacityKg !== null ||
      extracted.liftHeightMeters !== null ||
      extracted.platformDims !== null;

    let confidence: EquipmentMatchResult['confidence'] = 'NONE';
    if (top[0].exactModel) {
      confidence = 'EXACT_MODEL';
    } else if (hasPhysicalSpecs && bestScore >= 65) {
      confidence = 'SPEC_MATCH';
    } else if (bestScore >= 25) {
      confidence = 'CATEGORY_SUGGESTION';
    } else {
      confidence = 'NONE';
    }

    // STRICT MATCHING RULE:
    // Only return matched models if there is an unambiguous EXACT_MODEL hit,
    // or a verified physical SPEC_MATCH. For CATEGORY_SUGGESTION or NONE,
    // suppress model suggestions completely to avoid suggesting wrong/generic products to customers.
    const isStrictMatch = confidence === 'EXACT_MODEL' || confidence === 'SPEC_MATCH';
    const matchedModels: MatchedEquipmentModel[] = isStrictMatch
      ? top.map(({ entry, score, reasons }) => ({
          itemCode: entry.itemCode,
          erpCode: entry.erpCode || undefined,
          modelNumber: entry.modelNumber,
          name: entry.name,
          brand: entry.brand,
          category: entry.category,
          presetKey: entry.presetKey || undefined,
          loadCapacity: entry.loadCapacity,
          liftHeight: entry.liftHeight,
          dimensions: entry.dimensions,
          powerSupply: entry.powerSupply,
          keyHighlights: entry.keyHighlights || undefined,
          descriptionBullets: entry.descriptionBullets,
          specRows: entry.specRows,
          availabilityStatus: entry.stockQuantity > 0 ? 'READY_STOCK' : 'MADE_TO_ORDER',
          availabilityLabel: entry.stockQuantity > 0
            ? 'Ready Stock (Fast Dispatch)'
            : 'Made to Order / Standard Lead Time',
          matchScore: score,
          matchReason: Array.from(new Set(reasons)).slice(0, 3).join(' • ') || 'Specification match'
        }))
      : [];

    return {
      confidence,
      detectedFamily: fullCheckFamily.familyKey,
      extractedSpecs: extracted,
      matchedModels
    };
  }

  /**
   * Builds a smart questionnaire separating already-confirmed inquiry parameters
   * from open engineering confirmation items so the customer isn't asked twice for info they already gave.
   */
  public static buildTailoredChecklist(
    standardQuestions: string[],
    extracted: ExtractedInquirySpecs,
    matchedModels: MatchedEquipmentModel[]
  ): TailoredChecklist {
    const notedSpecs: string[] = [];
    if (extracted.capacityLabel) notedSpecs.push(`Required Capacity: ${extracted.capacityLabel}`);
    if (extracted.liftHeightLabel) notedSpecs.push(`Lifting / Working Height: ${extracted.liftHeightLabel}`);
    if (extracted.platformDims) notedSpecs.push(`Platform / Fork Size: ${extracted.platformDims}`);
    if (extracted.driveLabel) notedSpecs.push(`Operation / Drive: ${extracted.driveLabel}`);
    if (extracted.mountLabel) notedSpecs.push(`Mounting / Mobility: ${extracted.mountLabel}`);
    if (extracted.materialGrade === 'SS304') notedSpecs.push('Construction: Stainless Steel SS-304');
    if (extracted.brandPreference) notedSpecs.push(`Preferred Make: ${extracted.brandPreference}`);
    if (extracted.powerSupplyMention) notedSpecs.push(`Power Input Mentioned: ${extracted.powerSupplyMention}`);
    if (extracted.quantity && extracted.quantity > 1) notedSpecs.push(`Quantity: ${extracted.quantity} Units`);
    if (extracted.cityState) notedSpecs.push(`Delivery Location: ${extracted.cityState}`);

    const remainingQuestions: string[] = [];

    for (const q of standardQuestions) {
      const ql = q.toLowerCase();

      // Skip capacity question if capacity already extracted accurately
      if (extracted.capacityKg !== null && /payload capacity|target load capacity|maximum lifting capacity|maximum weight of pallets|dynamic rolling load|required capacity|safe working load|swl/i.test(ql)) {
        continue;
      }
      // Skip lift height question if lift height already known
      if (extracted.liftHeightMeters !== null && /travel\/lifting height|raised height|highest rack shelf|height of lift|maximum working\/platform height|maximum lifting\/stacking height|maximum raised/i.test(ql)) {
        continue;
      }
      // Skip manual vs electric question if drive type clearly known
      if (extracted.driveType !== null && /manual.*electric|prefer manual|manual push \+ battery|manual operation, semi-electric/i.test(ql)) {
        continue;
      }
      // Skip pit vs pitless question if mount clearly specified
      if ((extracted.mountType === 'PIT' || extracted.mountType === 'PITLESS') && /civil pit.*pitless|stationary pit mounting, floor surface mounting/i.test(ql)) {
        continue;
      }
      // Skip SS304 question if SS304 specified
      if (extracted.materialGrade === 'SS304' && /stainless steel ss304/i.test(ql)) {
        continue;
      }
      // Skip quantity question if > 1 was explicitly given
      if (extracted.quantity && extracted.quantity > 1 && /how many units/i.test(ql)) {
        continue;
      }

      remainingQuestions.push(q);
    }

    if (matchedModels.length > 0) {
      const topCodes = matchedModels.slice(0, 2).map(m => m.itemCode).join(' / ');
      remainingQuestions.unshift(`Please review if the shortlisted model (${topCodes}) matches your operation, or if your site has specific dimensional/travel limits to clear.`);
    }

    if (remainingQuestions.length === 0) {
      remainingQuestions.push('Please confirm delivery timelines and whether unloading/installation is at ground level or mezzanine.');
      remainingQuestions.push('Kindly share your preferred delivery location / PIN code and any site dimensional constraints to confirm engineering layout feasibility.');
    }

    return {
      notedSpecs,
      remainingQuestions: remainingQuestions.slice(0, 7)
    };
  }
}
