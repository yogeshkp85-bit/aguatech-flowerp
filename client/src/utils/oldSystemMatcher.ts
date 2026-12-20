import { Product } from '../types';
import { parseProductCatalogMeta, ProductPreset, SpecRow } from './quotationPresets';

export interface OldSystemSpecRow {
  parameter: string;
  value: string;
}

export interface OldSystemSpecRecord {
  oldCode: string;
  oldItemName: string;
  rawDescription: string;
  formattedDescription: string;
  specRows: OldSystemSpecRow[];
  capacity: string;
  liftHeight: string;
  make: string;
  equipmentFamily: string;
  unit: string;
  type: string;
  hasRealSpecs: boolean;
  source: 'OLD_ERP_CSV' | 'MISSING_CRM_SHEET' | 'PRODUCT_META';
}

export type MatchTier = 'EXACT_ERP' | 'CODE_MATCH' | 'SIMILAR_SPEC' | 'KEYWORD_MATCH' | 'CATALOG_BROWSE';

export interface OldSystemMatchResult {
  record: OldSystemSpecRecord;
  tier: MatchTier;
  score: number;
  reason: string;
}

function normCode(raw?: string): string {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

function extractCapacityKg(text: string): number | null {
  const tonMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:ton|t\b)/i);
  if (tonMatch) {
    const val = parseFloat(tonMatch[1]);
    if (!isNaN(val) && val > 0 && val <= 50) return Math.round(val * 1000);
  }
  const kgMatch = text.match(/(\d{2,5}(?:\.\d+)?)\s*(?:kg|kgs)\b/i);
  if (kgMatch) {
    const val = parseFloat(kgMatch[1].replace(/,/g, ''));
    if (!isNaN(val) && val > 0) return Math.round(val);
  }
  return null;
}

function extractHeightMm(text: string): number | null {
  // Match mm height (typically 700..25000 mm, exclude fork dimensions 1150x550 by checking context or standalone meter)
  const meterMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:m\b|mtr|meter|meters)/i);
  if (meterMatch) {
    const val = parseFloat(meterMatch[1]);
    if (!isNaN(val) && val >= 0.8 && val <= 35) return Math.round(val * 1000);
  }
  const mmMatch = text.match(/(?:lift|working|platform|travel|max)?\s*(?:height|ht)?\s*[:\-]?\s*(\d{3,5})\s*mm\b/i);
  if (mmMatch) {
    const val = parseInt(mmMatch[1], 10);
    if (!isNaN(val) && val >= 500 && val <= 30000) return val;
  }
  return null;
}

function detectFamily(text: string): string {
  const t = text.toLowerCase();
  if (t.includes('aerial work platform') || t.includes('awp') || t.includes('atawp') || /\b(sm|dm)\b/.test(t) && t.includes('mast')) {
    return 'AERIAL_WORK_PLATFORM';
  }
  if (t.includes('self propelled scissor') || t.includes('self-propelled') || /\bjcpt|aspsl|s\d{4}/.test(t)) {
    return 'SELF_PROPELLED_SCISSOR';
  }
  if (t.includes('high raised scissor') || /\balt\b|\balx\b/.test(t)) return 'HIGH_RAISED_SCISSOR';
  if (t.includes('low profile scissor') || t.includes('alpsl') || t.includes('aslp')) return 'LOW_PROFILE_SCISSOR';
  if (t.includes('scissor lift table') || t.includes('scissor table') || /\basp\d|asps\d|adsp/.test(t)) {
    return 'SCISSOR_LIFT_TABLE';
  }
  if (t.includes('goods lift') || t.includes('vrc') || t.includes('agl')) return 'GOODS_LIFT';
  if (t.includes('dock leveler') || t.includes('dock leveller') || t.includes('dock ramp') || t.includes('adl') || t.includes('adrm')) {
    return 'DOCK_EQUIPMENT';
  }
  if (t.includes('drum') || t.includes('adsct') || t.includes('abl')) return 'DRUM_HANDLING';
  if (t.includes('reach stacker') || t.includes('aers') || /\bre-\d/.test(t)) return 'REACH_STACKER';
  if (t.includes('semi-electric stacker') || t.includes('semi electric stacker') || /\bse-\d|ases/.test(t)) {
    return 'SEMI_ELECTRIC_STACKER';
  }
  if (t.includes('full electric') || t.includes('full ele') || /\bfe-\d|we-\d|aefe|elstk/.test(t)) {
    return 'FULL_ELECTRIC_STACKER';
  }
  if (t.includes('manual stacker') || t.includes('mnstk') || /\bams\b/.test(t)) return 'MANUAL_STACKER';
  if (t.includes('stacker')) return 'STACKER';
  if (t.includes('battery operated pallet truck') || t.includes('bopt') || t.includes('electric pallet truck') || /\bfept|ept\d|aept|acep/.test(t)) {
    return 'ELECTRIC_PALLET_TRUCK';
  }
  if (t.includes('reel carrier') || t.includes('arpt')) return 'REEL_CARRIER';
  if (t.includes('high lift pallet') || t.includes('high-lift') || /\bahl\b/.test(t)) return 'HIGH_LIFT_PALLET_TRUCK';
  if (t.includes('hand pallet truck') || t.includes('pallet truck') || t.includes('ahpt')) return 'HAND_PALLET_TRUCK';
  if (t.includes('tow truck') || t.includes('tow tractor') || /\btt-/.test(t)) return 'TOW_TRUCK';
  if (t.includes('crane') || t.includes('hoist') || t.includes('afc') || t.includes('ajc')) return 'CRANE_HOIST';
  if (t.includes('order picker') || t.includes('asop')) return 'ORDER_PICKER';
  return 'GENERAL_MHE';
}

/**
 * Finds the best matching Old System descriptions for a catalog product and/or quotation line item.
 */
export function matchOldSystemSpecsForItem(
  oldSpecs: OldSystemSpecRecord[],
  opts: {
    product?: Product;
    modelCode?: string;
    description?: string;
    technicalScope?: string;
  }
): OldSystemMatchResult[] {
  if (!oldSpecs || oldSpecs.length === 0) return [];

  const meta = parseProductCatalogMeta(opts.product?.specsJson);
  const erpCode = String((meta as any).erpCode || '').trim();
  const productCode = String(opts.product?.itemCode || '').trim();
  const itemModelCode = String(opts.modelCode || '').trim();
  const fullItemText = [
    erpCode,
    productCode,
    itemModelCode,
    opts.product?.name || '',
    opts.description || '',
    (meta as any).brand || '',
    (meta as any).loadCapacity || '',
    (meta as any).liftHeight || ''
  ]
    .filter(Boolean)
    .join(' ');

  const normErp = normCode(erpCode);
  const normProd = normCode(productCode);
  const normModel = normCode(itemModelCode);
  const targetFamily = detectFamily(fullItemText);
  const targetCapKg = extractCapacityKg(fullItemText);
  const targetHeightMm = extractHeightMm(fullItemText);
  const targetUpper = fullItemText.toUpperCase();

  const matches: OldSystemMatchResult[] = [];

  for (const rec of oldSpecs) {
    const recCodeNorm = normCode(rec.oldCode);
    const recNameNorm = normCode(rec.oldItemName);

    let score = 0;
    let tier: MatchTier = 'CATALOG_BROWSE';
    const reasons: string[] = [];

    // 1. Exact ERP Code Match
    if (normErp && recCodeNorm && recCodeNorm === normErp) {
      score += 2000;
      tier = 'EXACT_ERP';
      reasons.push(`Matched ERP Code (${rec.oldCode})`);
    } else if (
      (normProd && recCodeNorm && (recCodeNorm === normProd || recCodeNorm.includes(normProd) || normProd.includes(recCodeNorm))) ||
      (normModel && recCodeNorm && (recCodeNorm === normModel || recCodeNorm.includes(normModel) || normModel.includes(recCodeNorm))) ||
      (normModel.length >= 4 && recNameNorm.includes(normModel))
    ) {
      score += 1300;
      tier = 'CODE_MATCH';
      reasons.push(`Code Match (${rec.oldCode})`);
    }

    // 2. Family / Equipment Type Match
    const recText = `${rec.oldCode} ${rec.oldItemName} ${rec.rawDescription}`.toLowerCase();
    if (targetFamily !== 'GENERAL_MHE' && rec.equipmentFamily === targetFamily) {
      score += 220;
      if (tier === 'CATALOG_BROWSE') tier = 'SIMILAR_SPEC';
      reasons.push(rec.oldItemName);
    } else if (
      targetFamily !== 'GENERAL_MHE' &&
      (targetFamily.includes('STACKER') && rec.equipmentFamily.includes('STACKER') ||
       targetFamily.includes('SCISSOR') && rec.equipmentFamily.includes('SCISSOR') ||
       targetFamily.includes('PALLET') && rec.equipmentFamily.includes('PALLET'))
    ) {
      score += 90;
      if (tier === 'CATALOG_BROWSE') tier = 'SIMILAR_SPEC';
    }

    // 3. Capacity & Lift Height Similarity
    const recCapKg = extractCapacityKg(`${rec.capacity} ${rec.rawDescription}`);
    if (targetCapKg && recCapKg) {
      if (targetCapKg === recCapKg) {
        score += 180;
        reasons.push(`${rec.capacity || `${recCapKg} Kg`}`);
      } else if (Math.abs(targetCapKg - recCapKg) / targetCapKg <= 0.25) {
        score += 60;
      }
    }

    const recHeightMm = extractHeightMm(`${rec.liftHeight} ${rec.rawDescription}`);
    if (targetHeightMm && recHeightMm) {
      if (targetHeightMm === recHeightMm) {
        score += 150;
        reasons.push(`${recHeightMm} mm Lift`);
      } else if (Math.abs(targetHeightMm - recHeightMm) <= 500) {
        score += 55;
      }
    }

    // 4. Make & Power (AC/DC) Match
    if (rec.make && targetUpper.includes(rec.make.toUpperCase())) {
      score += 75;
      reasons.push(rec.make.toUpperCase());
    }
    if (
      (targetUpper.includes('-AC') || targetUpper.includes('415V') || targetUpper.includes('220V')) &&
      (recText.includes('ac') || recText.includes('415v') || recText.includes('220-240'))
    ) {
      score += 45;
    } else if (
      (targetUpper.includes('-DC') || targetUpper.includes('BATTERY') || targetUpper.includes('24V') || targetUpper.includes('12V')) &&
      (recText.includes('dc') || recText.includes('24v') || recText.includes('12v') || recText.includes('battery'))
    ) {
      score += 45;
    }

    // 5. Complete vs Template Bonus
    if (rec.hasRealSpecs) {
      score += 120;
    } else {
      score -= 80;
    }

    if (score > 140 || tier === 'EXACT_ERP' || tier === 'CODE_MATCH') {
      matches.push({
        record: rec,
        tier,
        score,
        reason: reasons.filter(Boolean).slice(0, 4).join(' • ') || rec.oldItemName
      });
    }
  }

  // Also include meta.oldSystemDescription if saved via Excel import and not already Exact matched
  const excelOldSpec = String((meta as any).oldSystemDescription || '').trim();
  if (excelOldSpec && !matches.some((m) => m.tier === 'EXACT_ERP')) {
    matches.unshift({
      record: {
        oldCode: erpCode || productCode || 'EXCEL-OLD',
        oldItemName: String((meta as any).oldItemName || opts.product?.name || 'Old System Spec'),
        rawDescription: excelOldSpec,
        formattedDescription: excelOldSpec,
        specRows: [],
        capacity: String((meta as any).oldCapacity || (meta as any).loadCapacity || ''),
        liftHeight: String((meta as any).oldLiftHeight || (meta as any).liftHeight || ''),
        make: String((meta as any).oldMake || (meta as any).brand || ''),
        equipmentFamily: targetFamily,
        unit: opts.product?.unit || 'NOS',
        type: 'Finished',
        hasRealSpecs: excelOldSpec.split(/\r?\n/).filter(Boolean).length >= 2,
        source: 'PRODUCT_META'
      },
      tier: 'EXACT_ERP',
      score: 2100,
      reason: 'Imported Old System Comparison Sheet'
    });
  }

  matches.sort((a, b) => b.score - a.score);
  return matches;
}

/**
 * Returns the single automatic Old System description when "Prefer Old System Spec" is enabled
 * and a clear exact ERP/code match (with real specs) exists for a product.
 */
export function getPreferredOldSystemDescription(
  oldSpecs: OldSystemSpecRecord[],
  product?: Product,
  modelCode?: string,
  description?: string
): { match?: OldSystemMatchResult; matches: OldSystemMatchResult[] } {
  const matches = matchOldSystemSpecsForItem(oldSpecs, {
    product,
    modelCode,
    description
  });
  const bestExact = matches.find(
    (m) => (m.tier === 'EXACT_ERP' || m.tier === 'CODE_MATCH') && m.record.hasRealSpecs
  );
  return { match: bestExact, matches };
}

/**
 * Maps an Old System spec record into Format 2 Engineering Spec rows cleanly.
 */
export function buildSpecRowsFromOldSystem(
  oldRec: OldSystemSpecRecord,
  preset: ProductPreset
): SpecRow[] {
  const makeId = (prefix: string, idx: number) =>
    `${prefix}-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;

  const oldRows: SpecRow[] = (oldRec.specRows || []).map((sr, idx) => ({
    id: makeId('old', idx),
    category: /capacity|make|load|model/i.test(sr.parameter)
      ? 'A. EQUIPMENT OVERVIEW'
      : /height|fork|size|length|width|radius|clearance|mast|platform|outrigger|boom/i.test(sr.parameter)
      ? 'B. DIMENSIONS & LIFT'
      : /battery|motor|power|supply|wheel|charger/i.test(sr.parameter)
      ? 'C. ELECTRICAL & WHEELS'
      : 'D. OPERATION & TRAVEL',
    parameter: sr.parameter,
    value: sr.value
  }));

  if (oldRows.length === 0) {
    return preset.rows.map((r, idx) => ({ ...r, id: makeId('row', idx) }));
  }

  const seen = new Set(oldRows.map((r) => r.parameter.trim().toLowerCase()));
  const presetExtras = preset.rows
    .filter((pr) => !seen.has(pr.parameter.trim().toLowerCase()))
    .map((r, idx) => ({ ...r, id: makeId('ext', idx) }));

  return [...oldRows, ...presetExtras];
}

