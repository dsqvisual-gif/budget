/* KOIIIELEK service worker: приложение открывается без интернета и обновляется само */
const VERSION='koiiielek-v2';
const SHELL=['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 // данные Firebase (вход, база) не кешируем — у них свой офлайн-режим
 if(/googleapis\.com$/.test(u.hostname)&&!u.hostname.startsWith('fonts.')||u.hostname.includes('firebaseapp.com')||u.hostname.includes('er-api.com'))return;
 // сама страница: сначала сеть (свежая версия), без сети — из кеша
 if(r.mode==='navigate'||(u.origin===location.origin&&u.pathname.endsWith('.html'))){
  e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(VERSION).then(x=>x.put('./index.html',c));return res}).catch(()=>caches.match('./index.html')));return}
 // шрифты, SDK Firebase, иконки: из кеша, в фоне обновляем
 if(u.origin===location.origin||u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'||u.hostname==='www.gstatic.com'){
  e.respondWith(caches.match(r).then(hit=>{const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(VERSION).then(x=>x.put(r,c))}return res}).catch(()=>hit);return hit||net}))}
});
