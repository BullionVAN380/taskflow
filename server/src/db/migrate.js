import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import { env } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function ensureDatabaseExists() {
  const targetUrl = new URL(env.databaseUrl);
  const dbName = targetUrl.pathname.replace(/^\//, '') || env.pgDatabase;

  const adminUrl = new URL(env.databaseUrl);
  adminUrl.pathname = '/postgres';

  const adminClient = new pg.Client({ connectionString: adminUrl.toString() });
  try {
    await adminClient.connect();
    const res = await adminClient.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [dbName]
    );
    if (res.rowCount === 0) {
      const safeDbName = dbName.replace(/[^a-zA-Z0-9_]/g, '');
      await adminClient.query(`CREATE DATABASE "${safeDbName}"`);
      console.log(`Created PostgreSQL database "${safeDbName}".`);
    }
  } finally {
    await adminClient.end();
  }
}

export async function runMigrations() {
  await ensureDatabaseExists();
  const schemaPath = path.resolve(__dirname, 'schema.sql');
  const sql = await fs.readFile(schemaPath, 'utf8');
  const client = new pg.Client({ connectionString: env.databaseUrl });
  try {
    await client.connect();
    await client.query(sql);
    console.log('Database schema migrated successfully.');
  } finally {
    await client.end();
  }
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  runMigrations()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}
