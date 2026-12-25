/* Flow offline helper. Keeps a copy of the page itself so it opens without a connection.
   It never sees or stores what you log. */
const CACHE="flow-page-v1",PAGE=new URL("./",self.location).href;
async function refresh(){
  const r=await fetch(PAGE,{cache:"no-cache"});
  if(!r.ok||!(r.headers.get("content-type")||"").includes("text/html"))throw new Error("page unavailable");
  // rebuilt so that a host's redirect can't break opening the page
  const copy=new Response(await r.blob(),{headers:{"content-type":"text/html; charset=utf-8"}});
  await (await caches.open(CACHE)).put(PAGE,copy.clone());return copy}
self.addEventListener("install",e=>e.waitUntil(refresh().then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.mode!=="navigate"||(u.origin+u.pathname!==PAGE&&u.origin+u.pathname!==PAGE+"index.html"))return;
  const fresh=refresh();e.waitUntil(fresh.catch(()=>{}));
  e.respondWith((async()=>{
    const saved=await caches.open(CACHE).then(c=>c.match(PAGE));
    if(!saved)return fresh;
    const slow=new Promise(ok=>setTimeout(()=>ok(saved),2500)); // weak signal: use the saved copy
    return Promise.race([fresh.catch(()=>saved),slow])})())});
