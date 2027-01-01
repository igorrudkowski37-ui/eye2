const CACHE='godseye-v070';
const CORE=['./index.html','./manifest.webmanifest','./icon.svg','./icon-180.png','./icon-512.png','./modules.js','./pro.js','./eye.js','./tools.js','./theme.css','https://unpkg.com/leaflet@1.9.4/dist/leaflet.js','https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'];
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  for(const path of CORE){
   try{const response=await fetch(path,{cache:'reload'});if(response&&response.ok)await cache.put(path,response);}
   catch(error){/* Keep installing; one optional file must not block the app shell. */}
  }
 })());
 self.skipWaiting();
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('godseye-')&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin&&!url.href.startsWith('https://unpkg.com/leaflet@1.9.4/'))return;
 if(request.mode==='navigate'){
  event.respondWith((async()=>{
   try{
    const response=await fetch(request);
    if(response&&response.ok){const cache=await caches.open(CACHE);await cache.put('./index.html',response.clone());}
    return response;
   }catch(error){
    const cached=await caches.match('./index.html');
    if(cached)return cached;
    return new Response('GOD’S EYE: offline shell is not cached yet. Open the app once while online, then retry offline.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
   }
  })());
  return;
 }
 event.respondWith((async()=>{
  const cached=await caches.match(request);
  if(cached)return cached;
  try{
   const response=await fetch(request);
   if(response&&response.ok){const cache=await caches.open(CACHE);await cache.put(request,response.clone());}
   return response;
  }catch(error){return new Response('',{status:504,statusText:'Offline'});}
 })());
});
