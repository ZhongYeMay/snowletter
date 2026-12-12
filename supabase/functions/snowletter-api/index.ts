import {createHash,timingSafeEqual} from 'node:crypto';
import {Buffer} from 'node:buffer';
import postgres from 'npm:postgres@3.4.8';
import {createApi} from '../../../server/api.mjs';

const connection=Deno.env.get('SUPABASE_DB_URL');
if(!connection)throw new Error('Supabase database connection unavailable');
const sql=postgres(connection,{max:2,prepare:false,idle_timeout:10});
const transaction=async callback=>sql.begin(async tx=>{
  await tx`set local search_path=snowletter,public`;
  return callback({
    query:async (statement, params=[])=>({rows:await tx.unsafe(statement,params)})
  });
});
const db={transaction,query:(statement,params)=>transaction(conn=>conn.query(statement,params))};
let config;
let configUntil=0;

Deno.serve(async req=>{
  const candidate=req.headers.get('x-snowletter-bridge');
  if(!candidate || !/^[0-9a-f]{64}$/.test(candidate))return new Response(null,{status:403});
  try {
    if(!config || Date.now()>=configUntil){
      const [row]=await sql`select secret_hash, origin from snowletter.edge_proxy where enabled`;
      if(!row)return new Response(null,{status:503});
      config={hash:row.secret_hash,origin:row.origin};
      configUntil=Date.now()+30000;
    }
    const supplied=createHash('sha256').update(candidate).digest();
    if(!timingSafeEqual(supplied,Buffer.from(config.hash,'hex')))return new Response(null,{status:403});
    const original=new URL(req.url);
    const index=original.pathname.indexOf('/api/');
    if(index<0)return new Response(null,{status:404});
    const url=new URL(original.pathname.slice(index)+original.search,config.origin);
    const api=createApi(db,{
      origin:config.origin,
      secret:config.hash,
      secure:true,
      clientIp:c=>c.req.header('x-snowletter-ip')
    });
    const init={method:req.method,headers:req.headers,body:req.body};
    return await api.fetch(new Request(url,init));
  } catch(error) {
    console.error('SnowLetter Edge error',error.code||error.name);
    return Response.json({error:'server'},{status:503,headers:{'Cache-Control':'no-store'}});
  }
});
