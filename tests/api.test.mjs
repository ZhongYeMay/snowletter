import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const origin='http://localhost:3111';
let proc,dir;
async function start(){
  proc=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,NODE_ENV:'production',INSECURE_HTTP:'1',PORT:'3111',DB_DIR:dir},stdio:'inherit'});
  for(let n=0;n<120;n++){
    if(await fetch(origin+'/api/time').then(r=>r.ok).catch(()=>false))return;
    await new Promise(r=>setTimeout(r,200));
  }
  throw new Error('server unavailable');
}
async function stop(){
  if(!proc || proc.exitCode!==null)return;
  const closed=new Promise(resolve=>proc.once('exit',resolve));
  proc.kill();
  await closed;
}
before(async()=>{dir=await mkdtemp(join(tmpdir(),'snowletter-'));await start()});
after(async()=>{await stop();if(dir)await rm(dir,{recursive:true,force:true})});
async function request(path,{body,cookie,from=origin}={}){
  const r=await fetch(origin+'/api'+path,{headers:{origin:from,...(cookie?{cookie}:{}),...(body?{'content-type':'application/json'}:{})},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined});
  return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0],headers:r.headers};
}
test('creation, persistence, permissions, timed unlock, recovery and deletion',async()=>{
  const server=await request('/time');
  const unlock=new Date(Date.parse(server.data.server_now)+10000).toISOString();
  const created=await request('/trees',{body:{owner:'Owner A',unlock}});
  assert.equal(created.status,201);
  assert.match(created.headers.get('set-cookie'),/HttpOnly/);
  assert.match(created.headers.get('set-cookie'),/SameSite=Lax/i);
  const tree='/trees/'+created.data.id;
  const other=await request('/trees',{body:{owner:'Owner B',unlock}});
  const requestId=randomUUID();
  const submission={kind:1,requestId,body:'Private snow letter <img>'};
  const one=await request(tree+'/wishes',{body:submission});
  assert.equal(one.status,201);
  const dup=await request(tree+'/wishes',{body:submission});
  assert.equal(dup.data.id,one.data.id);
  assert.equal((await request(tree)).data.count,1);
  assert.equal(JSON.stringify((await request(tree)).data).includes(submission.body),false);
  assert.equal((await request(tree+'/private')).status,403);
  assert.equal((await request(tree+'/private',{cookie:other.cookie})).status,403);
  assert.equal((await request(tree+'/private?unlocked=true',{cookie:created.cookie})).status,423);
  assert.equal((await request(tree+'/settings',{cookie:created.cookie,body:{owner:'Owner A',unlock:new Date(Date.parse(unlock)-1000).toISOString()}})).status,409);
  assert.equal((await request(tree+'/delete',{cookie:created.cookie,from:'https://foreign.example',body:{confirm:created.data.id}})).status,403);
  const recovered=await request(tree+'/recover',{body:{key:created.data.recovery}});
  assert.equal(recovered.status,200);
  await stop();await start();
  assert.equal((await request(tree,{cookie:recovered.cookie})).data.managed,true);
  assert.equal((await request(tree)).data.count,1);
  for(let i=0;i<60;i++){
    if((await request(tree)).data.unlocked)break;
    await new Promise(r=>setTimeout(r,200));
  }
  const opened=await request(tree+'/private',{cookie:recovered.cookie});
  assert.equal(opened.status,200);
  assert.equal(opened.data[0].body,submission.body);
  assert.equal((await request(tree+'/private')).status,403);
  await request(tree+'/read/'+one.data.id,{cookie:recovered.cookie,body:{}});
  assert.ok((await request(tree+'/private',{cookie:recovered.cookie})).data[0].read_at);
  const rotated=await request(tree+'/rotate',{cookie:recovered.cookie,body:{}});
  assert.equal(rotated.status,200);
  assert.equal((await request(tree+'/recover',{body:{key:created.data.recovery}})).status,403);
  assert.equal((await request(tree+'/private',{cookie:created.cookie})).status,403);
  assert.equal((await request(tree+'/remove/'+one.data.id,{cookie:recovered.cookie,body:{}})).status,200);
  assert.equal((await request(tree)).data.count,0);
  assert.equal((await request(tree+'/delete',{cookie:recovered.cookie,body:{confirm:created.data.id}})).status,200);
  assert.equal((await request(tree)).status,404);
  assert.equal((await request('/mine',{cookie:recovered.cookie})).data.length,0);
});

test('more than 100 public ornaments paginate without exposing message bodies',async()=>{
  await stop();
  const {PGlite}=await import('@electric-sql/pglite');
  const database=new PGlite(dir);
  const id=randomUUID();
  await database.exec('set search_path=snowletter,public');
  await database.query("insert into trees(id,name,owner,welcome,unlock_at,tz,has_received) values($1,'Dense','Test','',now()+interval '1 day','UTC',true)",[id]);
  await database.query(`with letters as (
    insert into wishes(id,tree_id,sender,body,request_id)
    select gen_random_uuid(),$1,'','test hidden',gen_random_uuid()
    from generate_series(0,120) returning id
  )
  insert into ornaments(wish_id,kind,slot)
  select id,0,row_number() over ()-1 from letters`,[id]);
  await database.close();
  await start();
  const a=await request('/trees/'+id);
  const b=await request('/trees/'+id+'?page=1');
  assert.equal(a.data.count,121);
  assert.equal(a.data.pages,2);
  assert.equal(a.data.ornaments.length,100);
  assert.equal(b.data.ornaments.length,21);
  assert.equal(new Set([...a.data.ornaments,...b.data.ornaments].map(x=>x.id)).size,121);
  assert.equal(JSON.stringify(a.data).includes('test hidden'),false);
});
