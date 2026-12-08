// Offline režim. Najprv sieť (vždy čerstvá verzia, cache:'reload' obíde aj 10-minútovú vyrovnávaciu pamäť prehliadača, ktorú dáva GitHub Pages), pri výpadku siete uložená kópia.
// Pri novom súbore ho doplň do FILES a zvýš C, aby sa offline kópia stiahla celá nanovo.
const C='pomocka-v44';
const FILES=['./','index.html','style.css','app.js','lehoty.js','pozvanka.js','lock.js','sadzobnik.js','meniny.js','domov.js','zakony.js','sluzby.js','kupon.js','tech.js','postupy.js','kalk.js','zaloha.js','manifest.json','icons/icon.svg','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim();});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r,{cache:'reload'}).then(res=>{
    if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));}
    return res;
  }).catch(()=>caches.match(r,{ignoreSearch:true}).then(x=>x||(r.mode==='navigate'?caches.match('index.html'):undefined)).then(x=>x||Response.error())));
});
