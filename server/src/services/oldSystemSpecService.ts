import fs from 'fs';
import path from 'path';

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

interface CsvRow {
  it_name: string;
  it_desc: string;
  type: string;
  rateunit: string;
}

const MISSING_COMPLETE_GOODS_LIFTS: Array<{
  oldCode: string;
  oldItemName: string;
  rawDescription: string;
  unit: string;
}> = [
  {
    oldCode: 'AGL-SM-1-3000',
    oldItemName: 'ELECTRO HYDRAULIC GOODS LIFT – PIT MOUNTED AGL SM - 1',
    unit: 'NOS',
    rawDescription: `ELECTRO HYDRAULIC GOODS LIFT – PIT MOUNTED AGL SM - 1
Capacity 1000 Kg
Platform Size 1600 (W) x 1500 (L) mm
Usable area 1500 (W) x 1400 (L) mm
Entry/Exit Side - Two Side
Clear Entry 1400* mm
Min Height 250 mm
Travel Height 3000 mm
Max Height 3250 mm
No of Mast 1 No’s
Motor 3 HP
On platform :- 2 Side MS Fixed railing & 1 Side Manual Hinged Door Height – 900 mm
Power Supply 3 Ph., AC, 415
No of Stops G + 1
Operating Pendant - 2 Nos`
  },
  {
    oldCode: 'AGL-SM-1-1600',
    oldItemName: 'ELECTRO HYDRAULIC GOODS LIFT – FLOOR MOUNTED AGL SM - 1/1.6',
    unit: 'NOS',
    rawDescription: `ELECTRO HYDRAULIC GOODS LIFT – FLOOR MOUNTED AGL SM - 1/1.6
Capacity 1000 Kg
Platform Size 1000 (W) x 1000 (L) mm
Usable area 900 (W) x 900 (L) mm
Entry/Exit Side - Two Side
Clear Entry 900* mm
Min Height 200 mm
Travel Height 1600 mm
Max Height 1800 mm
No of Mast 1 No’s
Motor 3 HP
On platform :- 2 Side MS Fixed railing & 2 Side Manual Hinged Door Height – 900 mm
Power Supply 3 Ph., AC, 415
No of Stops G + 1
Operating Pendant - 1 Nos`
  },
  {
    oldCode: 'AGL-SM-1-2200',
    oldItemName: 'ELECTRO HYDRAULIC GOODS LIFT – FLOOR MOUNTED AGL SM - 1/2.2',
    unit: 'NOS',
    rawDescription: `ELECTRO HYDRAULIC GOODS LIFT – FLOOR MOUNTED AGL SM - 1/2.2
Capacity 1000 Kg
Platform Size 1000 (W) x 1000 (L) mm
Usable area 900 (W) x 900 (L) mm
Entry/Exit Side - Two Side
Clear Entry 900* mm
Min Height 200 mm
Travel Height 2200 mm
Max Height 2400 mm
No of Mast 1 No’s
Motor 3 HP
On platform :- 2 Side MS Fixed railing & 2 Side Manual Hinged Door Height – 900 mm
Power Supply 3 Ph., AC, 415
No of Stops G + 1
Operating Pendant - 1 Nos`
  }
];

function parseCsvContent(content: string): CsvRow[] {
  const rows: CsvRow[] = [];
  const lines: string[] = [];
  let currentLine = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      currentLine += ch;
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && content[i + 1] === '\n') i++;
      if (currentLine.trim()) lines.push(currentLine);
      currentLine = '';
    } else {
      currentLine += ch;
    }
  }
  if (currentLine.trim()) lines.push(currentLine);

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const parts: string[] = [];
    let cur = '';
    let inQ = false;

    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === '"') {
        inQ = !inQ;
      } else if (ch === ',' && !inQ) {
        parts.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    parts.push(cur.trim());

    if (parts.length >= 2 && parts[0]) {
      rows.push({
        it_name: parts[0].trim(),
        it_desc: parts[1].trim(),
        type: (parts[2] || 'Finished').trim(),
        rateunit: (parts[3] || 'NOS').trim()
      });
    }
  }

  return rows;
}

function detectFamily(title: string, raw: string, code: string): string {
  const hay = `${code} ${title} ${raw}`.toLowerCase();
  if (hay.includes('aerial work platform')) return 'AERIAL_WORK_PLATFORM';
  if (hay.includes('self propelled scissor')) return 'SELF_PROPELLED_SCISSOR';
  if (hay.includes('high raised scissor')) return 'HIGH_RAISED_SCISSOR';
  if (hay.includes('low profile scissor')) return 'LOW_PROFILE_SCISSOR';
  if (hay.includes('scissor lift table')) return 'SCISSOR_LIFT_TABLE';
  if (hay.includes('goods lift')) return 'GOODS_LIFT';
  if (hay.includes('dock leveler') || hay.includes('dock ramp') || hay.includes('dock')) return 'DOCK_EQUIPMENT';
  if (hay.includes('drum')) return 'DRUM_HANDLING';
  if (hay.includes('reach stacker')) return 'REACH_STACKER';
  if (hay.includes('semi-electric stacker') || hay.includes('semi electric stacker')) return 'SEMI_ELECTRIC_STACKER';
  if (hay.includes('full electric stacker') || hay.includes('full ele stacker')) return 'FULL_ELECTRIC_STACKER';
  if (hay.includes('manual stacker')) return 'MANUAL_STACKER';
  if (hay.includes('stacker')) return 'STACKER';
  if (hay.includes('battery operated pallet truck')) return 'ELECTRIC_PALLET_TRUCK';
  if (hay.includes('reel carrier')) return 'REEL_CARRIER';
  if (hay.includes('high lift pallet truck')) return 'HIGH_LIFT_PALLET_TRUCK';
  if (hay.includes('hand pallet truck') || hay.includes('pallet truck')) return 'HAND_PALLET_TRUCK';
  if (hay.includes('tow truck')) return 'TOW_TRUCK';
  if (hay.includes('crane') || hay.includes('hoist')) return 'CRANE_HOIST';
  if (hay.includes('order picker')) return 'ORDER_PICKER';
  return 'GENERAL_MHE';
}

function parseOldRecord(
  oldCode: string,
  rawDesc: string,
  unit: string,
  type: string,
  source: OldSystemSpecRecord['source']
): OldSystemSpecRecord {
  const lines = String(rawDesc || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let oldItemName = oldCode;
  const specRows: OldSystemSpecRow[] = [];
  const populatedLines: string[] = [];

  lines.forEach((line, idx) => {
    const kvMatch = line.match(/^([^:=\-]+?)\s*(?::-|:|-|=)\s*(.*)$/);
    if (idx === 0 && (!kvMatch || !kvMatch[2] || line.length < 60 && !/\d+\s*(kg|ton|mm|v|ah|kw|hp)/i.test(line))) {
      oldItemName = line.replace(/[:\-\s]+$/, '').trim() || oldCode;
      populatedLines.push(line);
      return;
    }

    if (kvMatch) {
      const param = kvMatch[1].trim();
      const val = kvMatch[2].trim();
      if (val && val !== '-' && val.toLowerCase() !== 'mm' && val.toLowerCase() !== 'kg') {
        specRows.push({ parameter: param, value: val });
        populatedLines.push(line);
      }
      return;
    }

    // Line without explicit :- delimiter (e.g. "Capacity 1000 Kg", "Platform Size 1600 (W) x 1500 (L) mm")
    const spaceMatch = line.match(/^(Capacity|Platform Size|Usable area|Clear Entry|Min Height|Travel Height|Max Height|No of Mast|Motor|Power Supply|No of Stops|Operating Pendant)\s+(.+)$/i);
    if (spaceMatch) {
      specRows.push({ parameter: spaceMatch[1].trim(), value: spaceMatch[2].trim() });
      populatedLines.push(line);
    } else if (!line.endsWith('-') && !line.endsWith(':')) {
      populatedLines.push(line);
    }
  });

  const capRow = specRows.find((r) => /capacity|swl/i.test(r.parameter));
  const liftRow = specRows.find((r) => /working height|total lift|max lift|max height|lift height|travel height/i.test(r.parameter));
  const makeRow = specRows.find((r) => /^make$/i.test(r.parameter));

  const hasRealSpecs = specRows.length >= 2;
  const formattedDescription = hasRealSpecs
    ? populatedLines.join('\n')
    : (lines.join('\n') || oldItemName);

  return {
    oldCode: oldCode.trim(),
    oldItemName,
    rawDescription: String(rawDesc || '').trim(),
    formattedDescription,
    specRows,
    capacity: capRow?.value || '',
    liftHeight: liftRow?.value || '',
    make: makeRow?.value || '',
    equipmentFamily: detectFamily(oldItemName, rawDesc, oldCode),
    unit: unit || 'NOS',
    type: type || 'Finished',
    hasRealSpecs,
    source
  };
}

export class OldSystemSpecService {
  private static cachedSpecs: OldSystemSpecRecord[] | null = null;

  public static clearCache() {
    this.cachedSpecs = null;
  }

  private static resolveCsvPath(): string | null {
    const candidates = [
      path.resolve(__dirname, '../data/fresh_products_2026.csv'),
      path.resolve(process.cwd(), 'src/data/fresh_products_2026.csv'),
      path.resolve(process.cwd(), 'dist/data/fresh_products_2026.csv'),
      path.resolve(process.cwd(), 'server/src/data/fresh_products_2026.csv')
    ];
    for (const p of candidates) {
      if (fs.existsSync(p)) return p;
    }
    return null;
  }

  public static getAllSpecs(): OldSystemSpecRecord[] {
    if (this.cachedSpecs) return this.cachedSpecs;

    const list: OldSystemSpecRecord[] = [];
    const seenCodes = new Set<string>();

    const csvPath = this.resolveCsvPath();
    if (csvPath) {
      const content = fs.readFileSync(csvPath, 'utf-8');
      const rows = parseCsvContent(content);
      for (const r of rows) {
        const key = r.it_name.trim().toUpperCase();
        if (!key || seenCodes.has(key)) continue;
        seenCodes.add(key);
        list.push(parseOldRecord(r.it_name, r.it_desc, r.rateunit, r.type, 'OLD_ERP_CSV'));
      }
    }

    for (const extra of MISSING_COMPLETE_GOODS_LIFTS) {
      const key = extra.oldCode.trim().toUpperCase();
      if (!seenCodes.has(key)) {
        seenCodes.add(key);
        list.push(parseOldRecord(extra.oldCode, extra.rawDescription, extra.unit, 'Finished', 'MISSING_CRM_SHEET'));
      }
    }

    this.cachedSpecs = list;
    return list;
  }
}

