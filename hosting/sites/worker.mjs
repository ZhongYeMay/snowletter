const mime={
  js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',html:'text/html; charset=utf-8',
  webp:'image/webp',png:'image/png',svg:'image/svg+xml',woff2:'font/woff2',
  ogg:'audio/ogg',mp3:'audio/mpeg',txt:'text/plain; charset=utf-8',webmanifest:'application/manifest+json'
};
const security={
  'Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'Referrer-Policy':'same-origin',
  'X-Content-Type-Options':'nosniff',
  'X-Frame-Options':'DENY'
};
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname.startsWith('/api/')){
      if(!env.SNOWLETTER_API || !env.SNOWLETTER_BRIDGE)return Response.json({error:'server'},{status:503});
      if(request.method==='POST'&&(request.headers.get('origin')!==url.origin||request.headers.get('sec-fetch-site')==='cross-site')){
        return Response.json({error:'origin'},{status:403});
      }
      const headers=new Headers();
      for(const key of ['origin','cookie','sec-fetch-site','content-type']){
        const value=request.headers.get(key);
        if(value)headers.set(key,value);
      }
      headers.set('x-snowletter-bridge', env.SNOWLETTER_BRIDGE);
      headers.set('x-snowletter-ip', request.headers.get('cf-connecting-ip')||'site');
      const upstream=new URL(env.SNOWLETTER_API);
      upstream.pathname+=url.pathname;
      upstream.search=url.search;
      try{
        const result=await fetch(upstream.toString(),{method:request.method,headers,body:request.body,redirect:'manual'});
        if(result.status>=300&&result.status<400)return Response.json({error:'server'},{status:502});
        const outgoing=new Headers(result.headers);
        outgoing.set('Cache-Control','no-store');
        for(const [name,value] of Object.entries(security))outgoing.set(name,value);
        return new Response(result.body,{status:result.status,headers:outgoing});
      }catch{
        return Response.json({error:'server'},{status:502,headers:{'Cache-Control':'no-store'}});
      }
    }
    const navigation=url.pathname==='/'||/^\/t\/[\da-f-]{36}\/?$/i.test(url.pathname);
    const path=navigation?'/index.html':url.pathname;
    if(!Object.hasOwn(assets,path))return new Response('Not found',{status:404});
    if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});
    const headers={
      ...security,
      'Content-Type':mime[path.split('.').pop()]||'application/octet-stream',
      'Cache-Control':/^\/assets\/.+-[\w-]{8}\.(js|css)$/.test(path)?'public,max-age=31536000,immutable':'public,max-age=300'
    };
    if(navigation){
      headers['Cache-Control']='no-cache';
      const html=new TextDecoder().decode(Uint8Array.from(atob(assets[path]),char=>char.charCodeAt(0)))
        .replace('property="og:image" content="/assets/','property="og:image" content="'+url.origin+'/assets/');
      return new Response(request.method==='HEAD'?null:html,{headers});
    }
    return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(assets[path]),char=>char.charCodeAt(0)),{headers});
  }
};
