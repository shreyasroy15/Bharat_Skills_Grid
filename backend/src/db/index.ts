import path from 'node:path';
import fs from 'node:fs';
import { Pool } from 'pg';
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePg, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { drizzle as drizzlePglite, type PgliteDatabase } from 'drizzle-orm/pglite';
import * as schema from './schema.js';
import { env } from '../config/env.js';

export type AppDatabase = NodePgDatabase<typeof schema> | PgliteDatabase<typeof schema>;

let dbInstance: AppDatabase | null = null;
let pgPool: Pool | null = null;
let pgliteClient: PGlite | null = null;
let currentMode: 'pg' | 'pglite' = 'pglite';
let currentUrl: string | null = null;

export function getDbMode(): 'pg' | 'pglite' {
  return currentMode;
}

export function getPgPool(): Pool | null {
  return pgPool;
}

export function getPgliteClient(): PGlite | null {
  return pgliteClient;
}

export async function initDb(overrideUrl?: string): Promise<AppDatabase> {
  const dbUrl = overrideUrl || env.databaseUrl;

  if (dbInstance && currentUrl === dbUrl) {
    return dbInstance;
  }

  if (dbInstance && currentUrl !== dbUrl) {
    await closeDb();
  }

  currentUrl = dbUrl;

  if (dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://')) {
    currentMode = 'pg';
    pgPool = new Pool({
      connectionString: dbUrl,
      ssl: env.isProd && !dbUrl.includes('localhost') ? { rejectUnauthorized: false } : undefined,
    });
    dbInstance = drizzlePg(pgPool, { schema });
    return dbInstance;
  }

  currentMode = 'pglite';
  if (dbUrl === 'memory://' || dbUrl === ':memory:') {
    pgliteClient = new PGlite();
  } else {
    const rawPath = dbUrl.replace(/^pglite:\/\//, '');
    const resolvedPath = path.isAbsolute(rawPath)
      ? rawPath
      : path.resolve(process.cwd(), rawPath);
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
    pgliteClient = new PGlite(resolvedPath);
  }
  await pgliteClient.waitReady;
  dbInstance = drizzlePglite(pgliteClient, { schema });
  return dbInstance;
}

export function getDb(): AppDatabase {
  if (!dbInstance) {
    throw new Error('Database has not been initialized. Call initDb() first.');
  }
  return dbInstance;
}

export async function closeDb(): Promise<void> {
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
  }
  if (pgliteClient) {
    await pgliteClient.close();
    pgliteClient = null;
  }
  dbInstance = null;
  currentUrl = null;
}

export { schema };
