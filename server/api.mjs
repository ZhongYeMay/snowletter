import {randomBytes, createHash, createHmac, randomUUID} from 'node:crypto';
import {Hono} from 'hono';
import {bodyLimit} from 'hono/body-limit';
import {getCookie,setCookie} from 'hono/cookie';

export function createApi(db, {origin, previewOrigin, secret, secure, clientIp, pagesSession}) {
  const router = new Hono();
  const mount = method => (path, handler) => router[method](path, async c => {
    const req=c.get('api-request');
    req.params=c.req.param();
    req.query=Object.fromEntries(new URL(c.req.url).searchParams);
    let status=200, response;
    const res={
      status(code){status=code;return this},
      cookie(name,value,options){setCookie(c,name,value,{...options,maxAge:options.maxAge/1000})},
      json(value){response=c.json(value,status)}
    };
    await handler(req,res);
    return response;
  });
  const app={get:mount('get'),post:mount('post')};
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

  router.use('*', async (c,next)=>{
    c.header('Cache-Control','no-store');
    c.header('X-Content-Type-Options','nosniff');
    c.header('Referrer-Policy','same-origin');
    if (c.req.method!=='GET') {
      const provided=c.req.header('origin');
      let same=false;
      try {
        same=provided && (origin ? provided===origin : provided===previewOrigin || new URL(provided).host===new URL(c.req.url).host);
      } catch { /* malformed origin */ }
      if (!same || (!pagesSession && c.req.header('sec-fetch-site')==='cross-site')) throw fail(403,'origin');
      if (!/^application\/json(?:;|$)/i.test(c.req.header('content-type') || '')) throw fail(415,'invalid');
    }
    const candidate=pagesSession ? pagesSession(c) : getCookie(c,'snowletter');
    c.set('api-request',{
      session:safeToken(candidate)?candidate:token(),
      client:createHmac('sha256',secret).update(clientIp(c)||'local').digest('hex')
    });
    await next();
  });
  router.post('*',bodyLimit({maxSize:12288,onError:c=>c.json({error:'invalid'},413)}),async(c,next)=>{
    let body;
    try { body=await c.req.json(); } catch { throw fail(400,'invalid'); }
    if (!body || Array.isArray(body) || typeof body!=='object') throw fail(400,'invalid');
    c.get('api-request').body=body;
    await next();
  });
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
    if(pagesSession)return;
    res.cookie('snowletter',req.session,{httpOnly:true,sameSite:'lax',secure,maxAge: 90*86400000,path:'/'});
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
    const {rows}=await db.query(`select o.wish_id as id,o.kind,o.slot,w.created_at,case when $2 then nullif(w.sender,'') end as sender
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

  router.notFound(c=>c.json({error:'missing'},404));
  router.onError((error,c)=>{
    if (!error.status) console.error('SnowLetter backend error',error.code || error.name);
    return c.json({error:error.status && error.status<500?error.message:'server'},error.status||500);
  });
  return router;
}
