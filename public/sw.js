const scope = new URL(self.registration.scope);
const CACHE = 'snowletter-static:'+scope.pathname+':v2';
const scoped = path => new URL(path,scope).href;
self.addEventListener('install', event => {
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    const shell=await fetch(scope.href,{cache:'reload'});
    if(!shell.ok) throw new Error('App shell unavailable');
    const html=await shell.clone().text();
    const bundles=Array.from(html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+\.(?:js|css))"/g), match=>scoped(match[1]));
    await cache.addAll([...bundles,...['assets/snow-night.webp','assets/snow-night-mobile.webp','assets/playfair.woff2','icon-192.png','manifest.webmanifest'].map(scoped)]);
    await cache.put(scope.href,shell);
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>
    (k.startsWith('snowletter-static:'+scope.pathname+':')||scope.pathname==='/'&&k==='snowletter-static-v1')&&k!==CACHE
  ).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||!url.href.startsWith(scope.href)||url.pathname.startsWith(scope.pathname+'api/'))return;
  if(event.request.mode==='navigate'){
    event.respondWith(fetch(event.request).catch(()=>caches.match(scope.href)));
    return;
  }
  if(!url.pathname.startsWith(scope.pathname+'assets/'))return;
  event.respondWith(caches.open(CACHE).then(async cache=>{
    const hit=await cache.match(event.request);
    if(hit)return hit;
    const response=await fetch(event.request);
    if(response.ok)await cache.put(event.request,response.clone());
    return response;
  }));
});
