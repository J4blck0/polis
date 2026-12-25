// Offline režim. Najprv sieť (vždy čerstvá verzia, cache:'reload' obíde aj 10-minútovú vyrovnávaciu pamäť prehliadača, ktorú dáva GitHub Pages), pri výpadku siete uložená kópia.
// Pri novom súbore ho doplň do FILES a zvýš C, aby sa offline kópia stiahla celá nanovo.
const C='pomocka-v69';
const FILES=['./','index.html','style.css','app.js','lehoty.js','pozvanka.js','lock.js','sadzobnik.js','meniny.js','domov.js','znenia.js','znenia/z-8-2009.json','znenia/z-372-1990.json','znenia/z-300-2005.json','znenia/z-301-2005.json','znenia/z-190-2003.json','znenia/z-473-2005.json','znenia/z-56-2012.json','znenia/z-513-2009.json','znenia/z-377-2004.json','znenia/z-282-2002.json','znenia/z-404-2011.json','znenia/z-171-1993.json','zakony.js','sluzby.js','kupon.js','tech.js','postupy.js','kalk.js','zaloha.js','manifest.json','icons/icon.svg','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'];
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
