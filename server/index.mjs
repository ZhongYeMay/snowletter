import express from 'express';
import compression from 'compression';
import {randomBytes} from 'node:crypto';
import {getRequestListener} from '@hono/node-server';
import {createApi} from './api.mjs';
import { mkdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';

const app = express();
const prod = process.env.NODE_ENV === 'production';
const origin = process.env.PUBLIC_ORIGIN || process.env.RENDER_EXTERNAL_URL;
const previewOrigin = process.env.PREVIEW_ORIGIN;
if (origin && !process.env.DATABASE_URL) throw new Error('Set DATABASE_URL for the public deployment');
const secret = process.env.RATE_SECRET || randomBytes(32);
const migration = readFileSync(new URL('../supabase/migrations/20261212000000_snowletter.sql', import.meta.url), 'utf8');
let db;
if (process.env.DATABASE_URL) {
  let pool;
  for (const connectionString of [process.env.DATABASE_URL,process.env.DATABASE_URL_FALLBACK].filter(Boolean)) {
    const candidate = new pg.Pool({
      connectionString, max: 6, connectionTimeoutMillis: 8000,
      onConnect: client => client.query('set search_path=snowletter,public')
    });
    candidate.on('error',error=>console.error('SnowLetter database connection error',error.code || error.name));
    try {
      if (process.env.MIGRATE === '1') await candidate.query(migration);
      await candidate.query('select id from trees limit 0');
      pool=candidate;
      break;
    } catch (error) {
      console.error('SnowLetter database startup error',error.code || error.name);
      await candidate.end();
    }
  }
  if (!pool) throw new Error('Unable to connect to the SnowLetter database');
  db = {
    query: (...args) => pool.query(...args),
    async transaction(callback) {
      const client = await pool.connect();
      try {
        await client.query('begin');
        const result = await callback(client);
        await client.query('commit');
        return result;
      } catch (error) {
        await client.query('rollback');
        throw error;
      } finally {
        client.release();
      }
    }
  };
} else {
  if (!process.env.DB_DIR) mkdirSync('.data', {recursive:true});
  db = new PGlite(process.env.DB_DIR || '.data/postgres');
  await db.exec(migration);
  await db.exec('set search_path=snowletter,public');
}
app.disable('x-powered-by');
if (prod) app.use(compression());
if (process.env.TRUST_PROXY === '1') app.set('trust proxy',1);
app.use((req,res,next) => {
  res.set({'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY'});
  if (prod) res.set('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  next();
});
const api=createApi(db,{
  origin,previewOrigin,secret,secure:prod && process.env.INSECURE_HTTP!=='1',
  clientIp:c=>c.env.incoming.ip
});
const listener=getRequestListener(api.fetch,{autoCleanupIncoming:false});
app.use((req,res,next)=>{
  if(req.path.startsWith('/api/'))return listener(req,res);
  return next();
});
const uuid = value => typeof value==='string' && /^[0-9a-f-]{36}$/i.test(value);
const one = async (conn,sql,params=[]) => (await conn.query(sql,params)).rows[0];
if (prod) {
  app.use(express.static('dist',{index:false}));
  const html=readFileSync('dist/index.html','utf8');
  const escapeHtml=value=>String(value).replace(/[&<>"']/g, char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  app.get(['/', '/t/:id'],async(req,res)=>{
    const row=uuid(req.params.id) ? await one(db,'select name,owner,welcome from trees where id=$1',[req.params.id]) : null;
    const title=escapeHtml(row ? (row.name || row.owner+' · SnowLetter') : 'SnowLetter · 聖夜の手紙');
    const desc=row?.welcome ? escapeHtml(row.welcome) : '把祝福挂上圣诞树，等平安夜一起拆开。';
    const url=origin || (req.protocol+'://'+req.get('host'));
    res.type('html').send(html.replace(/<title>.*?<\/title>/,()=>'<title>'+title+'</title>')
      .replace(/property="og:title" content="[^"]*"/,()=>'property="og:title" content="'+title+'"')
      .replace(/property="og:description" content="[^"]*"/,()=>'property="og:description" content="'+desc+'"')
      .replace('property="og:image" content="/assets/',()=> 'property="og:image" content="'+escapeHtml(url)+'/assets/'));
  });
} else {
  const {createServer}=await import('vite');
  const vite=await createServer({server:{middlewareMode:true,allowedHosts:true},appType:'spa'});
  app.use(vite.middlewares);
}
app.listen(Number(process.env.PORT ?? 3000),'0.0.0.0',()=>console.log('SnowLetter ready'));
