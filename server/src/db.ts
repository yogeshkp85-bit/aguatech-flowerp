import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';

export const prisma = new PrismaClient();

export async function ensureDatabaseSchema(): Promise<string> {
  const candidateSchemas = [
    path.resolve(__dirname, '../prisma/schema.prisma'),
    path.resolve(process.cwd(), 'server/prisma/schema.prisma'),
    path.resolve(process.cwd(), 'prisma/schema.prisma'),
    path.resolve(__dirname, '../../server/prisma/schema.prisma')
  ];
  const schemaPath = candidateSchemas.find(p => fs.existsSync(p));
  const schemaArg = schemaPath ? `--schema="${schemaPath}"` : '';

  const prismaCliCandidates = [
    path.resolve(__dirname, '../node_modules/prisma/build/index.js'),
    path.resolve(process.cwd(), 'server/node_modules/prisma/build/index.js'),
    path.resolve(process.cwd(), 'node_modules/prisma/build/index.js'),
    path.resolve(__dirname, '../../node_modules/prisma/build/index.js')
  ];
  const prismaCli = prismaCliCandidates.find(p => fs.existsSync(p));
  const cmd = prismaCli 
    ? `node "${prismaCli}" db push ${schemaArg} --skip-generate --accept-data-loss`
    : `npx prisma db push ${schemaArg} --skip-generate --accept-data-loss`;

  try {
    const output = execSync(cmd, {
      cwd: schemaPath ? path.dirname(path.dirname(schemaPath)) : process.cwd(),
      encoding: 'utf8'
    });
    console.log('✅ SQLite database schema push output:', output);
    return output;
  } catch (err: any) {
    console.error('❌ SQLite schema push error:', err.stderr || err.stdout || err.message);
    throw new Error(`Prisma push failed: ${err.stderr || err.stdout || err.message}`);
  }
}

// Configure high-performance SQLite PRAGMAs for non-blocking concurrent operations
async function initSqliteOptimization() {
  try {
    // 1. Check if SQLite database tables exist
    await ensureDatabaseSchema();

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
