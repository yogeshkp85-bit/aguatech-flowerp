import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';
import path from 'path';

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
        execSync('npx prisma db push --skip-generate --accept-data-loss', {
          cwd: path.resolve(__dirname, '..'),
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
