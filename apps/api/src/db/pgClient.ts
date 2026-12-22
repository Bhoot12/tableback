import pg from 'pg';
import fs from 'node:fs';
import path from 'node:path';

const { Pool } = pg;

let pgPool: pg.Pool | null = null;

export function hasPostgresConfig(): boolean {
  return Boolean(process.env.DATABASE_URL && /^postgres(ql)?:\/\//i.test(process.env.DATABASE_URL));
}

export function getPgPool(): pg.Pool | null {
  if (!hasPostgresConfig()) return null;
  if (!pgPool) {
    pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
    });
  }
  return pgPool;
}

export async function runPgMigrations(pool: pg.Pool): Promise<void> {
  const schemaPath = path.resolve(process.cwd(), '../../supabase/schema.sql');
  const altPath = path.resolve(process.cwd(), 'supabase/schema.sql');
  const filePath = fs.existsSync(schemaPath) ? schemaPath : fs.existsSync(altPath) ? altPath : null;
  if (!filePath) return;
  const sql = fs.readFileSync(filePath, 'utf8');
  await pool.query(sql);
}

export async function checkPgHealth(): Promise<{ ok: boolean; latencyMs?: number; error?: string }> {
  const pool = getPgPool();
  if (!pool) return { ok: false, error: 'DATABASE_URL not configured' };
  const start = Date.now();
  try {
    await pool.query('SELECT 1 AS ok');
    return { ok: true, latencyMs: Date.now() - start };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'PostgreSQL connection failed' };
  }
}
