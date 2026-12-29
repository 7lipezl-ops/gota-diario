/* Abre o Gota sem internet. Sempre tenta a rede primeiro, para as atualizações aparecerem na hora. */
const CACHE='gota-v1', FILES=['./','index.html','style.css','app.js','config.js','vendor.js','gota.svg','mascote.svg','manifest.webmanifest','gota-192.png','icon.png','apple-touch-icon.png','favicon.ico']
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting()})
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('gota-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=='GET'||url.origin!==location.origin)return
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(url.pathname,copy))}return res}).catch(async()=>await caches.match(url.pathname,{ignoreSearch:true})||Response.error()))
})
