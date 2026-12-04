import path from 'node:path';
import { migrate as migratePg } from 'drizzle-orm/node-postgres/migrator';
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator';
import { type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { type PgliteDatabase } from 'drizzle-orm/pglite';
import { initDb, getDbMode, closeDb, type schema } from './index.js';

export async function runMigrations(overrideUrl?: string): Promise<void> {
  const db = await initDb(overrideUrl);
  const migrationsFolder = path.resolve(process.cwd(), 'drizzle');

  if (getDbMode() === 'pg') {
    await migratePg(db as NodePgDatabase<typeof schema>, { migrationsFolder });
  } else {
    await migratePglite(db as PgliteDatabase<typeof schema>, { migrationsFolder });
  }
}

const isCli =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  (process.argv[1].endsWith('migrate.ts') || process.argv[1].endsWith('migrate.js'));

if (isCli) {
  runMigrations()
    .then(async () => {
      console.log('Database migrations applied successfully.');
      await closeDb();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Migration failed:', err);
      await closeDb();
      process.exit(1);
    });
}
