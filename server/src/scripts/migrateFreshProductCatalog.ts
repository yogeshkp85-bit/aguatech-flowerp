import fs from 'fs';
import path from 'path';
import { prisma } from '../db';

interface CsvRow {
  it_name: string;
  it_desc: string;
  type: string;
  rateunit: string;
}

function parseCsv(content: string): CsvRow[] {
  const rows: CsvRow[] = [];
  const lines: string[] = [];
  let currentLine = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    if (char === '"') {
      inQuotes = !inQuotes;
      currentLine += char;
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && content[i + 1] === '\n') {
        i++; // skip \n of \r\n
      }
      if (currentLine.trim()) {
        lines.push(currentLine);
      }
      currentLine = '';
    } else {
      currentLine += char;
    }
  }
  if (currentLine.trim()) {
    lines.push(currentLine);
  }

  // Skip header
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const parts: string[] = [];
    let curPart = '';
    let inQ = false;

    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === '"') {
        inQ = !inQ;
      } else if (ch === ',' && !inQ) {
        parts.push(curPart.trim());
        curPart = '';
      } else {
        curPart += ch;
      }
    }
    parts.push(curPart.trim());

    if (parts.length >= 2) {
      rows.push({
        it_name: parts[0]?.trim() || '',
        it_desc: parts[1]?.trim() || '',
        type: parts[2]?.trim() || 'Finished',
        rateunit: parts[3]?.trim() || 'NOS'
      });
    }
  }

  return rows;
}

interface ParsedSpecs {
  title: string;
  keyValues: Record<string, string>;
  specRows: Array<{ category: string; parameter: string; value: string }>;
  formattedBullets: string;
  hasDetailedSpecs: boolean;
  category: string;
}

function parseItemDescription(it_desc: string, it_name: string): ParsedSpecs {
  if (!it_desc || it_desc.trim() === '') {
    return {
      title: it_name,
      keyValues: {},
      specRows: [],
      formattedBullets: '',
      hasDetailedSpecs: false,
      category: 'MATERIAL_HANDLING'
    };
  }

  const rawLines = it_desc.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const firstLine = rawLines[0] || it_name;
  let title = firstLine;

  const keyValues: Record<string, string> = {};
  const specRows: Array<{ category: string; parameter: string; value: string }> = [];

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    // Check if line contains Key - Value or Key :- Value or Key : Value
    const match = line.match(/^([^:\-]+?)\s*(?::-|-|:)\s*(.+)$/);
    if (match) {
      const key = match[1].trim();
      const val = match[2].trim();
      if (val && val !== '-' && val.length > 0) {
        keyValues[key] = val;

        let category = 'A. EQUIPMENT OVERVIEW';
        const keyLower = key.toLowerCase();
        if (keyLower.includes('fork') || keyLower.includes('height') || keyLower.includes('size') || keyLower.includes('platform') || keyLower.includes('length') || keyLower.includes('width') || keyLower.includes('radius')) {
          category = 'B. DIMENSIONS & LIFT';
        } else if (keyLower.includes('motor') || keyLower.includes('battery') || keyLower.includes('power') || keyLower.includes('speed') || keyLower.includes('supply') || keyLower.includes('wheel')) {
          category = 'C. ELECTRICAL & WHEELS';
        } else if (keyLower.includes('operation') || keyLower.includes('movement') || keyLower.includes('lifting')) {
          category = 'D. OPERATION & TRAVEL';
        }

        specRows.push({
          category,
          parameter: key,
          value: val
        });
      }
    } else if (i === 0 && line.length > 3) {
      title = line;
    }
  }

  const hasDetailedSpecs = Object.keys(keyValues).length >= 2;

  // Determine category
  const textLower = (it_desc + ' ' + title).toLowerCase();
  let category = 'MATERIAL_HANDLING';
  if (textLower.includes('aerial') || textLower.includes('awp') || textLower.includes('vanjax')) {
    category = 'AERIAL_WORK_PLATFORMS';
  } else if (textLower.includes('scissor') || textLower.includes('goods lift') || textLower.includes('dock')) {
    category = 'HYDRAULIC_LIFTS';
  } else if (textLower.includes('stacker')) {
    category = 'STACKERS';
  } else if (textLower.includes('crane') || textLower.includes('hoist') || textLower.includes('gantry') || textLower.includes('monorail')) {
    category = 'CRANES_HOISTS';
  } else if (textLower.includes('tow truck')) {
    category = 'TOW_TRUCKS';
  }

  // Format clean bullet points for Format 1 and main description
  const bulletLines: string[] = [];
  bulletLines.push(`• 2026 Fresh Specification: ${title}`);
  if (keyValues['Capacity'] || keyValues['Lift Capacity'] || keyValues['Rated Capacity']) {
    bulletLines.push(`• Rated Capacity: ${keyValues['Capacity'] || keyValues['Lift Capacity'] || keyValues['Rated Capacity']}`);
  }
  if (keyValues['Fork Length'] || keyValues['Fork Over Width'] || keyValues['Fork Size']) {
    const forkStr = [keyValues['Fork Length'] ? `${keyValues['Fork Length']} Length` : '', keyValues['Fork Over Width'] ? `${keyValues['Fork Over Width']} Width` : ''].filter(Boolean).join(' x ');
    bulletLines.push(`• Fork Geometry: ${forkStr || keyValues['Fork Size']}`);
  }
  if (keyValues['Max Platform Height'] || keyValues['Max Height'] || keyValues['Lifting Height'] || keyValues['Total Lift Height']) {
    bulletLines.push(`• Lift Elevation: ${keyValues['Max Platform Height'] || keyValues['Max Height'] || keyValues['Lifting Height'] || keyValues['Total Lift Height']} (Working Ht: ${keyValues['Working Height'] || 'Standard'})`);
  }
  if (keyValues['Platform Size']) {
    bulletLines.push(`• Platform Deck: ${keyValues['Platform Size']} (Extension: ${keyValues['Extension Platform'] || 'N/A'})`);
  }
  if (keyValues['Power Supply'] || keyValues['Power Source'] || keyValues['Battery']) {
    bulletLines.push(`• Power & Battery: ${keyValues['Power Supply'] || keyValues['Power Source'] || keyValues['Battery']}`);
  }
  if (keyValues['Operations - Lifting'] || keyValues['Operation - Lifting'] || keyValues['Lifting'] || keyValues['Movement']) {
    bulletLines.push(`• Drive & Controls: Lifting ${keyValues['Operations - Lifting'] || keyValues['Operation - Lifting'] || keyValues['Lifting'] || 'Manual'} | Travel ${keyValues['Movement'] || 'Manual'}`);
  }
  if (keyValues['Wheel'] || keyValues['Wheels']) {
    bulletLines.push(`• Wheels: ${keyValues['Wheel'] || keyValues['Wheels']}`);
  }
  if (keyValues['Make']) {
    bulletLines.push(`• Manufacturer / Brand: ${keyValues['Make']}`);
  }

  const formattedBullets = bulletLines.join('\n');

  return {
    title,
    keyValues,
    specRows,
    formattedBullets,
    hasDetailedSpecs,
    category
  };
}

export async function runMigration(dryRun = false) {
  console.log(`🚀 Starting 2026 Fresh Machinery Catalog Migration (dryRun=${dryRun})...`);
  const candidateCsvPaths = [
    path.resolve(__dirname, '../data/fresh_products_2026.csv'),
    path.resolve(__dirname, '../../src/data/fresh_products_2026.csv'),
    path.resolve(__dirname, '../../server/src/data/fresh_products_2026.csv'),
    path.resolve(process.cwd(), 'server/src/data/fresh_products_2026.csv'),
    path.resolve(process.cwd(), 'src/data/fresh_products_2026.csv'),
    path.resolve(process.cwd(), 'dist/data/fresh_products_2026.csv'),
    path.resolve('/app/server/src/data/fresh_products_2026.csv'),
    path.resolve('/app/server/dist/data/fresh_products_2026.csv'),
    path.resolve('/app/src/data/fresh_products_2026.csv')
  ];
  const csvPath = candidateCsvPaths.find(p => fs.existsSync(p));
  if (!csvPath) {
    throw new Error(`CSV file not found in candidate paths: ${JSON.stringify(candidateCsvPaths)}`);
  }
  console.log(`📂 Using fresh CSV from: ${csvPath}`);

  const rawCsv = fs.readFileSync(csvPath, 'utf8');
  const csvRows = parseCsv(rawCsv);
  console.log(`📄 Read ${csvRows.length} entries from fresh_products_2026.csv.`);

  const existingProducts = await prisma.productMaster.findMany();
  console.log(`📦 Found ${existingProducts.length} existing products in database.`);

  const matchedProductIds = new Set<string>();
  const stats = {
    updatedWithNewSpecs: 0,
    keptActiveWithSpecs: 0,
    createdNewProducts: 0,
    deactivatedLegacy: 0
  };

  for (const row of csvRows) {
    const itName = row.it_name.trim();
    if (!itName) continue;

    const parsed = parseItemDescription(row.it_desc, itName);

    // Try to find matching product in DB
    let matched = existingProducts.find(p => {
      // 1. Direct itemCode match
      if (p.itemCode.toLowerCase() === itName.toLowerCase()) return true;

      // 2. Check erpCode inside specsJson
      if (p.specsJson) {
        try {
          const j = JSON.parse(p.specsJson);
          if (j.erpCode && String(j.erpCode).trim().toLowerCase() === itName.toLowerCase()) return true;
          if (j.modelNumber && String(j.modelNumber).trim().toLowerCase() === itName.toLowerCase()) return true;
          // Match prefixes like AEPL-E-0016 matching AEPL-E-0016-2
          if (j.erpCode && String(j.erpCode).trim().toLowerCase().startsWith(itName.toLowerCase() + '-')) return true;
        } catch {}
      }
      return false;
    });

    if (matched) {
      matchedProductIds.add(matched.id);

      if (parsed.hasDetailedSpecs) {
        // Prepare updated specsJson preserving legacy archive
        let existingSpecs: any = {};
        try {
          if (matched.specsJson) existingSpecs = JSON.parse(matched.specsJson);
        } catch {}

        const legacyArchive = {
          archivedAt: new Date().toISOString(),
          previousDescription: matched.description || '',
          previousSpecsJson: matched.specsJson || '',
          reason: '2026 Fresh Machinery Catalog Upgrade'
        };

        const updatedSpecs = {
          ...existingSpecs,
          erpCode: itName,
          catalogVersion: 2026,
          lastRefreshedAt: new Date().toISOString(),
          brand: parsed.keyValues['Make'] || existingSpecs.brand || 'AEPL',
          loadCapacity: parsed.keyValues['Capacity'] || parsed.keyValues['Lift Capacity'] || existingSpecs.loadCapacity,
          liftHeight: parsed.keyValues['Max Platform Height'] || parsed.keyValues['Total Lift Height'] || existingSpecs.liftHeight,
          dimensions: parsed.keyValues['Platform Size'] || parsed.keyValues['Fork Length'] || existingSpecs.dimensions,
          powerSupply: parsed.keyValues['Power Supply'] || parsed.keyValues['Battery'] || existingSpecs.powerSupply,
          specRows: parsed.specRows.length > 0 ? parsed.specRows : existingSpecs.specRows,
          legacyArchive: existingSpecs.legacyArchive || legacyArchive
        };

        const newDesc = parsed.formattedBullets || matched.description;

        if (!dryRun) {
          await prisma.productMaster.update({
            where: { id: matched.id },
            data: {
              description: newDesc,
              legacyDescription: matched.legacyDescription || matched.description,
              specsJson: JSON.stringify(updatedSpecs),
              isActive: true,
              deactivatedAt: null,
              deactivatedReason: null
            }
          });
        }
        stats.updatedWithNewSpecs++;
      } else {
        // Fresh entry exists but only has model title (e.g. Electro-Hydraulic Goods Lift)
        // Keep existing detailed specs, ensure isActive = true and ensure erpCode is linked
        if (!dryRun) {
          await prisma.productMaster.update({
            where: { id: matched.id },
            data: {
              isActive: true,
              deactivatedAt: null,
              deactivatedReason: null
            }
          });
        }
        stats.keptActiveWithSpecs++;
      }
    } else {
      // Product in fresh CSV not yet in DB
      if (parsed.hasDetailedSpecs) {
        const specsMeta = {
          erpCode: itName,
          catalogVersion: 2026,
          brand: parsed.keyValues['Make'] || 'AEPL',
          loadCapacity: parsed.keyValues['Capacity'] || parsed.keyValues['Lift Capacity'] || '',
          liftHeight: parsed.keyValues['Max Platform Height'] || parsed.keyValues['Total Lift Height'] || '',
          powerSupply: parsed.keyValues['Power Supply'] || parsed.keyValues['Battery'] || '',
          specRows: parsed.specRows
        };

        if (!dryRun) {
          await prisma.productMaster.create({
            data: {
              itemCode: itName,
              name: `${parsed.title} (${itName})`,
              category: parsed.category,
              description: parsed.formattedBullets,
              hsnCode: '84279000',
              gstRate: 18.0,
              basePrice: 0,
              unit: row.rateunit || 'NOS',
              specsJson: JSON.stringify(specsMeta),
              stockQuantity: 0,
              reorderLevel: 2,
              isActive: true
            }
          });
        }
        stats.createdNewProducts++;
      }
    }
  }

  // Deactivate any products in DB that were NOT matched to the fresh active catalog
  const productsToDeactivate = existingProducts.filter(p => !matchedProductIds.has(p.id));
  console.log(`📦 Products to deactivate into Legacy Fleet: ${productsToDeactivate.length}`);

  for (const p of productsToDeactivate) {
    if (!dryRun) {
      await prisma.productMaster.update({
        where: { id: p.id },
        data: {
          isActive: false,
          deactivatedAt: new Date(),
          deactivatedReason: 'Replaced by 2026 Fresh Machinery Catalog / Retained for Legacy Service & AMC'
        }
      });
    }
    stats.deactivatedLegacy++;
  }

  console.log('✅ Migration Results:', stats);
  return stats;
}

export async function runCatalogMigrationIfNotDone() {
  try {
    const legacyCount = await prisma.productMaster.count({
      where: { legacyDescription: { not: null } }
    });
    if (legacyCount > 0) {
      return;
    }
    console.log('🔄 Running automated 2026 Fresh Machinery Catalog migration...');
    await runMigration(false);
  } catch (err: any) {
    console.warn('Notice on automated catalog migration check:', err.message);
  }
}

if (require.main === module) {
  runMigration(false)
    .then((res) => {
      console.log('🎉 Product Catalog Migration Completed Successfully!', res);
      process.exit(0);
    })
    .catch((err) => {
      console.error('❌ Migration error:', err);
      process.exit(1);
    });
}

