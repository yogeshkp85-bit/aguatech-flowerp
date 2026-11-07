import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';

// 1. Resolve exact SQLite database path across dist, src, and container runs
const candidateDbs = [
  path.resolve(__dirname, '../prisma/dev.db'),
  path.resolve(__dirname, 'prisma/dev.db'),
  path.resolve(process.cwd(), 'server/prisma/dev.db'),
  path.resolve(process.cwd(), 'prisma/dev.db'),
  '/app/server/prisma/dev.db',
  '/app/prisma/dev.db'
];

export const existingDb = candidateDbs.find(p => fs.existsSync(p) && fs.statSync(p).size > 0)
  || candidateDbs.find(p => fs.existsSync(p))
  || path.resolve(__dirname, '../prisma/dev.db');

// Ensure parent directory exists for existingDb
try {
  const dir = path.dirname(existingDb);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
} catch (e) {}

// Mirror to all potential relative working locations
export function syncDatabaseAcrossLocations(sourceFile?: string) {
  const src = sourceFile || existingDb;
  if (!fs.existsSync(src) || fs.statSync(src).size === 0) return;

  const mirrorTargets = [
    path.resolve(process.cwd(), 'dev.db'),
    path.resolve(process.cwd(), 'server/dev.db'),
    path.resolve(__dirname, '../dev.db'),
    path.resolve(__dirname, 'dev.db'),
    '/app/dev.db',
    '/app/server/dev.db',
    '/app/server/prisma/dev.db',
    '/app/prisma/dev.db'
  ];

  for (const target of mirrorTargets) {
    try {
      if (target !== src) {
        const targetDir = path.dirname(target);
        if (!fs.existsSync(targetDir)) {
          fs.mkdirSync(targetDir, { recursive: true });
        }
        fs.copyFileSync(src, target);
      }
    } catch (e) {}
  }
}

// Initial sync on module load
syncDatabaseAcrossLocations();

export const prisma = new PrismaClient({
  datasources: {
    db: {
      url: `file:${existingDb}`
    }
  }
});

export async function ensureDatabaseSchema(): Promise<string> {
  const candidateSchemas = [
    path.resolve(__dirname, '../prisma/schema.prisma'),
    path.resolve(__dirname, 'prisma/schema.prisma'),
    path.resolve(process.cwd(), 'server/prisma/schema.prisma'),
    path.resolve(process.cwd(), 'prisma/schema.prisma'),
    path.resolve(__dirname, '../../server/prisma/schema.prisma'),
    '/app/server/prisma/schema.prisma',
    '/app/prisma/schema.prisma'
  ];
  const schemaPath = candidateSchemas.find(p => fs.existsSync(p));
  if (!schemaPath) {
    throw new Error('No schema.prisma found in candidate locations: ' + JSON.stringify(candidateSchemas));
  }
  const schemaArg = `--schema="${schemaPath}"`;

  const prismaCliCandidates = [
    path.resolve(__dirname, '../node_modules/prisma/build/index.js'),
    path.resolve(process.cwd(), 'server/node_modules/prisma/build/index.js'),
    path.resolve(process.cwd(), 'node_modules/prisma/build/index.js'),
    path.resolve(__dirname, '../../node_modules/prisma/build/index.js'),
    '/app/server/node_modules/prisma/build/index.js',
    '/app/node_modules/prisma/build/index.js'
  ];
  const prismaCli = prismaCliCandidates.find(p => fs.existsSync(p));
  const cmd = prismaCli 
    ? `node "${prismaCli}" db push ${schemaArg} --skip-generate --accept-data-loss`
    : `npx prisma db push ${schemaArg} --skip-generate --accept-data-loss`;

  try {
    const output = execSync(cmd, {
      cwd: path.dirname(path.dirname(schemaPath)),
      encoding: 'utf8',
      env: { ...process.env }
    });
    console.log('✅ SQLite database schema push output:\n', output);

    // Sync newly generated tables across candidate locations
    const pushedDb = path.resolve(path.dirname(schemaPath), 'dev.db');
    if (fs.existsSync(pushedDb) && fs.statSync(pushedDb).size > 0) {
      syncDatabaseAcrossLocations(pushedDb);
    }

    // Force disconnect and reconnect so query-engine sees the newly pushed tables
    try {
      await prisma.$disconnect();
      await prisma.$connect();
    } catch (e) {}

    return output;
  } catch (err: any) {
    console.error('❌ SQLite schema push error:', err.stderr || err.stdout || err.message);
    throw new Error(`Prisma push failed: ${err.stderr || err.stdout || err.message}`);
  }
}

// Configure high-performance SQLite PRAGMAs for non-blocking concurrent operations
async function initSqliteOptimization() {
  try {
    // 1. Verify if tables exist; if missing, push schema
    let hasTables = false;
    try {
      const tables: any = await prisma.$queryRawUnsafe("SELECT name FROM sqlite_master WHERE type='table' AND name='User';");
      hasTables = tables && tables.length > 0;
    } catch (e) {
      hasTables = false;
    }

    if (!hasTables) {
      console.log('📦 Database tables missing, executing ensureDatabaseSchema()...');
      await ensureDatabaseSchema();
    }

    // 2. High-performance PRAGMAs for SQLite WAL mode
    await prisma.$queryRawUnsafe('PRAGMA journal_mode = WAL;');
    await prisma.$queryRawUnsafe('PRAGMA synchronous = NORMAL;');
    await prisma.$queryRawUnsafe('PRAGMA busy_timeout = 15000;');
    await prisma.$queryRawUnsafe('PRAGMA cache_size = 10000;');
    await prisma.$queryRawUnsafe('PRAGMA temp_store = MEMORY;');
    console.log('⚡ SQLite high-performance WAL mode & non-blocking concurrency active.');
  } catch (err: any) {
    console.warn('SQLite PRAGMA init notice:', err.message);
  }
}

initSqliteOptimization();
