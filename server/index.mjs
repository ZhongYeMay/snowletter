import express from 'express';
import compression from 'compression';
import { randomBytes, createHash, createHmac, randomUUID } from 'node:crypto';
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
const hash = value => createHash('sha256').update(value).digest('hex');
const token = () => randomBytes(32).toString('base64url');
const safeToken = value => typeof value === 'string' && /^[\w-]{43}$/.test(value);
const uuid = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const fail = (status, code) => Object.assign(new Error(code), {status});
const str = (value, max, required=false) => {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) throw fail(400,'invalid');
  return value.trim();
};
const one = async (conn, sql, params=[]) => (await conn.query(sql,params)).rows[0];
app.disable('x-powered-by');
if (prod) app.use(compression());
if (process.env.TRUST_PROXY === '1') app.set('trust proxy',1);
app.use((req,res,next) => {
  res.set({'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY'});
  if (prod) res.set('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  next();
});
app.use('/api', (req,res,next) => {
  res.set('Cache-Control','no-store');
  if (req.method !== 'GET') {
    const provided = req.get('origin');
    let same = false;
    try {
      same = provided && (origin ? provided === origin : provided === previewOrigin || new URL(provided).host === req.get('host'));
    } catch { /* malformed origin */ }
    if (!same || req.get('sec-fetch-site') === 'cross-site') return next(fail(403,'origin'));
    if (!req.is('application/json')) return next(fail(415,'invalid'));
  }
  const candidate = req.headers.cookie?.match(/(?:^|; )snowletter=([^;]+)/)?.[1];
  req.session = safeToken(candidate) ? candidate : token();
  req.client = createHmac('sha256',secret).update(req.ip || 'local').digest('hex');
  next();
},express.json({limit:'12kb'}));

async function limit(req, operation, max) {
  const key = operation + ':' + req.client;
  const result = await one(db,`insert into limits values ($1,1,now()+interval '10 minutes')
    on conflict(key) do update set hits=case when limits.expires_at < now() then 1 else limits.hits+1 end,
    expires_at=case when limits.expires_at < now() then excluded.expires_at else limits.expires_at end returning hits`,[key]);
  if (result.hits > max) throw fail(429,'rate');
}
async function grant(conn,req,id) {
  await conn.query(`insert into sessions(tree_id,token_hash) values($1,$2) on conflict(tree_id,token_hash)
    do update set expires_at=excluded.expires_at`,[id,hash(req.session)]);
}
function cookie(req,res) {
  res.cookie('snowletter',req.session,{httpOnly:true,sameSite:'lax',secure:prod && process.env.INSECURE_HTTP !== '1',maxAge: 90*86400000,path:'/'});
}
async function tree(conn,req,owner=false,lock=false) {
  const id=req.params.id;
  if (!uuid(id)) throw fail(404,'missing');
  const row = await one(conn,`select t.*, clock_timestamp() as server_now, (t.unlock_at <= clock_timestamp()) as unlocked,
    exists(select 1 from sessions s where s.tree_id=t.id and s.token_hash=$2 and s.expires_at>now()) as managed
    from trees t where t.id=$1 ${lock?'for update of t':''}`,[id,hash(req.session)]);
  if (!row) throw fail(404,'missing');
  if (owner && !row.managed) throw fail(403,'owner');
  return row;
}
function settings(body) {
  const owner=str(body.owner,36,true);
  const name=str(body.name ?? '',64);
  const welcome=str(body.welcome ?? '',220);
  const theme=body.theme ?? 'village';
  if (!['village','starlight','rose'].includes(theme)) throw fail(400,'invalid');
  const tz=str(body.tz ?? 'Asia/Shanghai',80,true);
  try { new Intl.DateTimeFormat('en',{timeZone:tz}); } catch { throw fail(400,'invalid'); }
  const unlock=new Date(body.unlock ?? '2026-12-24T12:00:00Z');
  if (!Number.isFinite(+unlock)) throw fail(400,'invalid');
  return [owner,name,welcome,theme,unlock.toISOString(),tz,body.show_names===true];
}
app.get('/api/time',async(req,res)=>res.json(await one(db,'select clock_timestamp() as server_now')));
app.get('/api/mine',async(req,res)=>{
  res.json((await db.query(`select t.id,t.owner,t.name from trees t join sessions s on s.tree_id=t.id
    where s.token_hash=$1 and s.expires_at>now() order by t.created_at desc`,[hash(req.session)])).rows);
});
app.post('/api/trees',async(req,res)=>{
  await limit(req,'create',12);
  const input=settings(req.body);
  const id=randomUUID(), recovery=token();
  await db.transaction(async conn=>{
    const row=await one(conn,'select $1::timestamptz > clock_timestamp() as future',[input[4]]);
    if (!row.future) throw fail(400,'future');
    await conn.query('insert into trees(id,owner,name,welcome,theme,unlock_at,tz,show_names) values($1,$2,$3,$4,$5,$6,$7,$8)',[id,...input]);
    await conn.query('insert into tree_credentials values($1,$2)',[id,hash(recovery)]);
    await grant(conn,req,id);
  });
  cookie(req,res);
  res.status(201).json({id,recovery});
});
app.get('/api/trees/:id',async(req,res)=>{
  const data=await tree(db,req);
  const page=Math.min(10000,Math.max(0,parseInt(req.query.page,10)||0));
  const {rows}=await db.query(`select o.wish_id as id,o.kind,o.slot,case when $2 then nullif(w.sender,'') end as sender
    from ornaments o join wishes w on w.id=o.wish_id where w.tree_id=$1 and o.slot between $3 and $4 order by o.slot`, [data.id,data.show_names,page*100,page*100+99]);
  const stats=await one(db,`select count(*)::int as count, coalesce(max(o.slot)/100+1,1)::int as pages
    from wishes w join ornaments o on o.wish_id=w.id where w.tree_id=$1`,[data.id]);
  const {has_received: _received, ...visible}=data;
  res.json({...visible,...stats,ornaments:rows});
});
app.post('/api/trees/:id/wishes',async(req,res)=>{
  const {kind,requestId,slot}=req.body;
  if (!uuid(requestId) || !Number.isInteger(kind) || kind<0 || kind>15 ||
      (slot!=null && (!Number.isInteger(slot)||slot<0||slot>=100))) throw fail(400,'invalid');
  const sender=str(req.body.sender ?? '',36);
  const body=str(req.body.body,1200,true);
  await limit(req,'wish',40);
  const result=await db.transaction(async conn=>{
    const {id}=await tree(conn,req,false,true);
    const duplicate=await one(conn,'select id from wishes where tree_id=$1 and request_id=$2',[id,requestId]);
    if (duplicate) return duplicate;
    const used=new Set((await conn.query('select o.slot from ornaments o join wishes w on w.id=o.wish_id where w.tree_id=$1',[id])).rows.map(r=>r.slot));
    if (used.size>=5000) throw fail(409,'full');
    let position=slot ?? 0;
    while(used.has(position)) position=(position+1)%5000;
    const wish=randomUUID();
    await conn.query('insert into wishes(id,tree_id,sender,body,request_id) values($1,$2,$3,$4,$5)',[wish,id,sender,body,requestId]);
    await conn.query('insert into ornaments values($1,$2,$3)',[wish,kind,position]);
    await conn.query('update trees set has_received=true where id=$1 and not has_received',[id]);
    return {id:wish};
  });
  res.status(201).json(result);
});
app.post('/api/trees/:id/recover',async(req,res)=>{
  await limit(req,'recover',10);
  if (!safeToken(req.body.key)) throw fail(403,'key');
  await db.transaction(async conn=>{
    const {id}=await tree(conn,req,false,true);
    if (!await one(conn,'select tree_id from tree_credentials where tree_id=$1 and recovery_hash=$2',[id,hash(req.body.key)])) throw fail(403,'key');
    await grant(conn,req,id);
  });
  cookie(req,res);
  res.json({ok:true});
});
app.post('/api/trees/:id/rotate',async(req,res)=>{
  const recovery=token();
  await db.transaction(async conn=>{
    const {id}=await tree(conn,req,true,true);
    await conn.query('update tree_credentials set recovery_hash=$2 where tree_id=$1',[id,hash(recovery)]);
    await conn.query('delete from sessions where tree_id=$1 and token_hash<>$2',[id,hash(req.session)]);
  });
  res.json({recovery});
});
app.get('/api/trees/:id/private',async(req,res)=>{
  const row=await tree(db,req,true);
  if(!row.unlocked) throw fail(423,'sealed');
  const page=Math.min(100,Math.max(0,parseInt(req.query.page,10)||0));
  const data=await db.query(`select w.id,w.sender,w.body,w.created_at,w.read_at
    from wishes w join trees t on t.id=w.tree_id where t.id=$1 and t.unlock_at<=clock_timestamp()
    and exists(select 1 from sessions s where s.tree_id=t.id and s.token_hash=$2 and s.expires_at>now())
    and ($3::uuid is null or w.id=$3)
    order by w.created_at,w.id limit $4 offset $5`,[row.id,hash(req.session),uuid(req.query.wish)?req.query.wish:null,req.query.export==='1'?5000:100,req.query.export==='1'?0:page*100]);
  res.json(data.rows);
});
app.post('/api/trees/:id/read/:wish',async(req,res)=>{
  const row=await tree(db,req,true);
  if(!row.unlocked) throw fail(423,'sealed');
  if (!uuid(req.params.wish)) throw fail(400,'invalid');
  await db.query(`update wishes w set read_at=coalesce(read_at,now()) where w.id=$1 and w.tree_id=$2
    and exists(select 1 from trees t join sessions s on s.tree_id=t.id where t.id=w.tree_id and t.unlock_at<=clock_timestamp()
      and s.token_hash=$3 and s.expires_at>now())`,[req.params.wish,row.id,hash(req.session)]);
  res.json({ok:true});
});
app.post('/api/trees/:id/settings',async(req,res)=>{
  const input=settings(req.body);
  await db.transaction(async conn=>{
    const old=await tree(conn,req,true,true);
    if (old.has_received && (new Date(input[4])<new Date(old.unlock_at) || (old.unlocked && +new Date(input[4])!==+new Date(old.unlock_at)))) throw fail(409,'promise');
    await conn.query('update trees set owner=$2,name=$3,welcome=$4,theme=$5,unlock_at=$6,tz=$7,show_names=$8 where id=$1',[old.id,...input]);
  });
  res.json({ok:true});
});
app.post('/api/trees/:id/remove/:wish',async(req,res)=>{
  if (!uuid(req.params.wish)) throw fail(400,'invalid');
  await db.transaction(async conn=>{
    const row=await tree(conn,req,true,true);
    await conn.query('delete from wishes where tree_id=$1 and id=$2',[row.id,req.params.wish]);
  });
  res.json({ok:true});
});
app.post('/api/trees/:id/report/:wish',async(req,res)=>{
  await limit(req,'report',15);
  const row=await tree(db,req);
  if (!uuid(req.params.wish)) throw fail(400,'invalid');
  await db.query('insert into reports(wish_id,client_hash) select id,$3 from wishes where tree_id=$1 and id=$2 on conflict do nothing',[row.id,req.params.wish,req.client]);
  res.json({ok:true});
});
app.post('/api/trees/:id/delete',async(req,res)=>{
  await db.transaction(async conn=>{
    const row=await tree(conn,req,true,true);
    if (req.body.confirm !== row.id) throw fail(400,'invalid');
    await conn.query('delete from trees where id=$1',[row.id]);
  });
  res.json({ok:true});
});
app.use('/api',(_req,res)=>res.status(404).json({error:'missing'}));
app.use((error,_req,res,_next)=>{
  if (!error.status) console.error('SnowLetter backend error',error.code || error.name);
  res.status(error.status || 500).json({error:error.status && error.status<500 ? (error.type?'invalid':error.message):'server'});
});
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
