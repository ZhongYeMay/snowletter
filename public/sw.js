const CACHE = 'snowletter-static-v1';
self.addEventListener('install', event => {
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    const shell=await fetch('/',{cache:'reload'});
    if(!shell.ok) throw new Error('App shell unavailable');
    const html=await shell.clone().text();
    const bundles=Array.from(html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g), match=>match[1]);
    await cache.addAll([...bundles,'/assets/snow-night.webp','/assets/snow-night-mobile.webp','/assets/playfair.woff2','/icon-192.png','/manifest.webmanifest']);
    await cache.put('/',shell);
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('snowletter-static-') && k !== CACHE).map(k => caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if(event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if(event.request.mode === 'navigate'){
    event.respondWith(fetch(event.request).catch(()=>caches.match('/')));
    return;
  }
  if(!url.pathname.startsWith('/assets/'))return;
  event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request).then(response=>{
    if(response.ok){const copy=response.clone();void caches.open(CACHE).then(cache=>cache.put(event.request,copy))}
    return response;
  })));
});
