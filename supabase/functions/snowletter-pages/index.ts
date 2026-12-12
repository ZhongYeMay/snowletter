import {Buffer} from 'node:buffer';
import {createHash,createHmac} from 'node:crypto';
import postgres from 'npm:postgres@3.4.8';
import {createApi} from '../../../server/api.mjs';

const origin='https://zhongyemay.github.io';
const connection=Deno.env.get('SUPABASE_DB_URL');
if(!connection)throw new Error('Supabase database connection unavailable');
const sql=postgres(connection,{max:2,prepare:false,idle_timeout:10});
const transaction=async callback=>sql.begin(async tx=>{
  await tx`set local search_path=snowletter,public`;
  return callback({query:async(statement,params=[])=>({rows:await tx.unsafe(statement,params)})});
});
const db={transaction,query:(statement,params)=>transaction(conn=>conn.query(statement,params))};
const cors={
  'Access-Control-Allow-Origin':origin,
  'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers':'content-type, x-snowletter-proof',
  'Access-Control-Max-Age':'600',
  'Cache-Control':'no-store',
  'Vary':'Origin'
};
const json=(status,error)=>Response.json({error},{status,headers:cors});
let secret;
let until=0;

async function readBody(request){
  const reader=request.body?.getReader();
  if(!reader)return new Uint8Array();
  const result=new Uint8Array(12288);
  let used=0;
  while(true){
    const {done,value}=await reader.read();
    if(done)return result.subarray(0,used);
    if(used+value.length>result.length){await reader.cancel();return null;}
    result.set(value,used);
    used+=value.length;
  }
}

async function sessionFor(proof,method,path,body){
  if(!proof)return null;
  const parts=/^([A-Za-z0-9_-]{87})\.([0-9]{13})\.([0-9a-f-]{36})\.([A-Za-z0-9_-]{86})$/.exec(proof);
  if(!parts)return false;
  const [,pub,time,nonce,signature]=parts;
  if(Math.abs(Date.now()-Number(time))>90_000 || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(nonce))return false;
  const digest=createHash('sha256').update(body).digest('base64url');
  const message=new TextEncoder().encode(JSON.stringify([origin,method,path,time,nonce,digest]));
  try{
    const key=await crypto.subtle.importKey('raw',Buffer.from(pub,'base64url'),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
    if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,Buffer.from(signature,'base64url'),message))return false;
  }catch{return false;}
  const session=createHmac('sha256',secret).update(origin+'\n'+pub).digest('base64url');
  const fingerprint=createHash('sha256').update(session).digest('hex');
  const [fresh]=await sql`
    with expire as (delete from snowletter.pages_nonces where expires_at < now())
    insert into snowletter.pages_nonces(key_hash,nonce,expires_at)
    values (${fingerprint},${nonce},now()+interval '4 minutes')
    on conflict do nothing returning nonce
  `;
  return fresh?session:false;
}

Deno.serve(async request=>{
  if(request.headers.get('origin')!==origin)return new Response(null,{status:403});
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(!['GET','POST'].includes(request.method))return json(405,'invalid');
  try{
    if(!secret || Date.now()>=until){
      const [row]=await sql`select session_secret from snowletter.pages_config where origin=${origin}`;
      if(!row)return json(503,'server');
      secret=row.session_secret;
      until=Date.now()+30000;
    }
    const upstream=new URL(request.url);
    const start=upstream.pathname.indexOf('/api/');
    if(start<0)return json(404,'missing');
    const route=upstream.pathname.slice(start);
    const path=route+upstream.search;
    const body=await readBody(request);
    if(!body)return json(413,'invalid');
    const session=await sessionFor(request.headers.get('x-snowletter-proof'),request.method,path,body);
    if(session===false)return json(403,'owner');
    if(request.method==='POST' && /^\/api\/trees(?:\/[^/]+\/recover)?$/.test(route) && !session)return json(403,'owner');
    const api=createApi(db,{origin,secret,secure:true,
      clientIp:()=>request.headers.get('cf-connecting-ip')||request.headers.get('x-real-ip')||'pages',
      pagesSession:()=>session});
    const headers=new Headers({'Origin':origin});
    if(request.headers.has('content-type'))headers.set('content-type',request.headers.get('content-type'));
    const response=await api.fetch(new Request(origin+path,{method:request.method,headers,
      body:request.method==='POST'?body:undefined}));
    const outgoing=new Headers(response.headers);
    for(const [name,value] of Object.entries(cors))outgoing.set(name,value);
    return new Response(response.body,{status:response.status,headers:outgoing});
  }catch(error){
    console.error('SnowLetter Pages error',error.code||error.name);
    return json(503,'server');
  }
});
