import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';

export const prisma = new PrismaClient();

// Configure high-performance SQLite PRAGMAs for non-blocking concurrent operations
async function initSqliteOptimization() {
  try {
    // 1. Check if SQLite database tables exist; if missing on fresh container boot, auto-push schema
    try {
      const tableCheck: any = await prisma.$queryRawUnsafe(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='Lead';"
      );
      if (!tableCheck || tableCheck.length === 0) {
        console.log('🔄 Initializing SQLite database tables on runtime container...');
        const candidateSchemas = [
          path.resolve(__dirname, '../prisma/schema.prisma'),
          path.resolve(process.cwd(), 'server/prisma/schema.prisma'),
          path.resolve(process.cwd(), 'prisma/schema.prisma'),
          path.resolve(__dirname, '../../server/prisma/schema.prisma')
        ];
        const schemaPath = candidateSchemas.find(p => fs.existsSync(p));
        const schemaArg = schemaPath ? `--schema="${schemaPath}"` : '';

        // Locate installed Prisma CLI directly to avoid npx downloading incompatible versions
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

        execSync(cmd, {
          cwd: schemaPath ? path.dirname(path.dirname(schemaPath)) : process.cwd(),
          stdio: 'inherit'
        });
        console.log('✅ SQLite database tables successfully initialized.');
      }
    } catch (checkErr: any) {
      console.warn('Database table verification notice:', checkErr.message);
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
