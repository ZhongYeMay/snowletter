import {readFile} from 'node:fs/promises';
import pg from 'pg';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
const db=new pg.Client({connectionString:process.env.DATABASE_URL});
await db.connect();
try {
  await db.query(await readFile(new URL('../supabase/migrations/20261212000000_snowletter.sql',import.meta.url),'utf8'));
  console.log('SnowLetter migration applied');
} finally {
  await db.end();
}
