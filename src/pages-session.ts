const encoder=new TextEncoder();
type Identity={privateKey:CryptoKey;publicKey:string};
let clock:Promise<{at:number;unix:number}>|undefined;
let identity:Promise<Identity|undefined>|undefined;
function base64url(bytes:ArrayBuffer){
  return btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
}
function openStore(){
  return new Promise<IDBDatabase>((resolve,reject)=>{
    const request=indexedDB.open('snowletter-management',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('identity');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
async function loadIdentity(create:boolean):Promise<Identity|undefined>{
  const database=await openStore();
  try{
    const generate=await new Promise<Identity|undefined>((resolve,reject)=>{
      const request=database.transaction('identity').objectStore('identity').get('browser');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    if(generate||!create)return generate;
    const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
    const next={privateKey:pair.privateKey,publicKey:base64url(await crypto.subtle.exportKey('raw',pair.publicKey))};
    return await new Promise<Identity>((resolve,reject)=>{
      const tx=database.transaction('identity','readwrite');
      const store=tx.objectStore('identity');
      const get=store.get('browser');
      let current=next;
      get.onsuccess=()=>{if(get.result)current=get.result;else store.add(next,'browser')};
      tx.oncomplete=()=>resolve(current);
      tx.onabort=()=>reject(tx.error);
    });
  }finally{database.close()}
}
async function getIdentity(create:boolean){
  const saved=await identity;
  if(saved)return saved;
  const pending=loadIdentity(create);
  identity=pending;
  try{return await pending}finally{
    if(identity===pending&&!(await pending.catch(()=>undefined)))identity=undefined;
  }
}
async function serverClock(endpoint:string){
  const local=await clock;
  if(local&&performance.now()-local.at<60_000)return local;
  clock=fetch(endpoint+'/api/time',{credentials:'omit',cache:'no-store'}).then(async response=>{
    if(!response.ok)throw new Error('server');
    const data=await response.json();
    return {at:performance.now(),unix:Date.parse(data.server_now)};
  });
  try{return await clock}catch(error){clock=undefined;throw error}
}
export async function pagesRequest(endpoint:string,path:string,body?:string){
  const method=body===undefined?'GET':'POST';
  const headers=new Headers(body===undefined?{}:{'Content-Type':'application/json'});
  if(path!=='/api/time'){
    const create=method==='POST'&&/^\/api\/trees(?:\/[^/]+\/recover)?$/.test(path);
    const key=await getIdentity(create).catch(error=>{if(create)throw error;return undefined});
    if(key){
      const {at,unix}=await serverClock(endpoint);
      const timestamp=String(Math.floor(unix+performance.now()-at));
      const nonce=crypto.randomUUID();
      const digest=base64url(await crypto.subtle.digest('SHA-256',encoder.encode(body??'')));
      const message=encoder.encode(JSON.stringify([location.origin,method,path,timestamp,nonce,digest]));
      const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key.privateKey,message);
      headers.set('X-SnowLetter-Proof',[key.publicKey,timestamp,nonce,base64url(signature)].join('.'));
    }
  }
  return fetch(endpoint+path,{method,headers,body,credentials:'omit',cache:'no-store'});
}
