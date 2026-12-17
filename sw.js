const PREFIX="New-dveloppeurs-";
const CACHE="New-dveloppeurs-v1797505696178";
const ASSETS=['./','./index.html','./manifest.json','./icon.png','./icon-192.png'];
const TIMEOUT=4000;
self.addEventListener('install',e=>{
self.skipWaiting();
e.waitUntil(caches.open(CACHE).then(c=>Promise.all(ASSETS.map(a=>c.add(a).catch(()=>{})))));
});
self.addEventListener('activate',e=>{
e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
function keep(req,res){
if(res&&(res.ok||res.type==='opaque')&&res.status!==206){
const copy=res.clone();
caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{});
}
}
function networkFirst(req){
return new Promise(resolve=>{
let done=false;
const fromCache=()=>caches.match(req,{ignoreSearch:true}).then(r=>r||(req.mode==='navigate'?caches.match('./index.html'):undefined));
const timer=setTimeout(()=>{fromCache().then(r=>{if(r&&!done){done=true;resolve(r);}});},TIMEOUT);
fetch(req).then(res=>{
clearTimeout(timer);
if(res.ok||res.type==='opaque'){keep(req,res);if(!done){done=true;resolve(res);}return;}
if(done)return;
fromCache().then(r=>{done=true;resolve(r||res);});
}).catch(()=>{
clearTimeout(timer);
if(done)return;
fromCache().then(r=>{done=true;resolve(r||Response.error());});
});
});
}
function cacheFirst(req){
return caches.match(req).then(hit=>{
if(hit)return hit;
return fetch(req).then(res=>{keep(req,res);return res;});
});
}
self.addEventListener('fetch',e=>{
const req=e.request;
if(req.method!=='GET')return;
if(new URL(req.url).origin===self.location.origin){
e.respondWith(networkFirst(req));
}else if(['script','style','font','image'].includes(req.destination)){
e.respondWith(cacheFirst(req));
}
});
self.addEventListener('push',e=>{
let d={};
try{d=e.data?e.data.json():{};}catch(err){d={body:e.data?e.data.text():''};}
e.waitUntil(self.registration.showNotification(d.title||"New-dveloppeurs",{body:d.body||'',icon:'./icon.png',badge:'./badge.png',tag:d.tag||'app',renotify:true,data:{url:d.url||'./'}}));
});
self.addEventListener('notificationclick',e=>{
e.notification.close();
const target=new URL((e.notification.data&&e.notification.data.url)||'./',self.location.href).href;
e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{for(const w of list){if(w.url.startsWith(self.registration.scope)&&'focus' in w)return w.focus();}return self.clients.openWindow(target);}));
});