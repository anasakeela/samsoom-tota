/* تعلّم مع سمسوم وتوتة – two modes:
   online  : nothing is downloaded up front; each picture/sound is saved the first time it is used
   offline : the parent chooses «بدون إنترنت» and the whole site is downloaded once (message 'offline-all') */
const C='st-v49';      /* page files – renewed with each version */
const M='st-media-2';  /* renamed 17/12: drops old stale audio recordings kept on phones */    /* pictures, sounds and fonts – kept across versions (changed files get new names) */
const isMedia=u=>/\/(img|audio|media|fonts)\//.test(new URL(u,location.href).pathname);
const cacheFor=u=>caches.open(isMedia(u)?M:C);
/* if the new page files can't be fetched (weak internet) and an older saved copy exists, keep the older version working */
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  try{await (await caches.open(C)).addAll(['./','index.html','content.js','manifest.json','icon2-192.png'])}
  catch(x){if((await caches.keys()).some(k=>k!==C&&/^st-v/.test(k))){await caches.delete(C);throw x}}
  await self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{const m=await caches.open(M);
  for(const k of await caches.keys()){if(k===C||k===M||!/^st-/.test(k))continue; /* the other tools on this address keep their own saved files */
    try{const old=await caches.open(k);for(const req of await old.keys()){if(!isMedia(req.url)){if(!req.url.startsWith(self.registration.scope))continue;const c=await caches.open(C);if(!(await c.match(req,{ignoreSearch:true}))){const r=await old.match(req);if(r)await c.put(req,r)}continue}if((await m.match(req,{ignoreSearch:true})))continue;
      if(/\/audio\//.test(new URL(req.url).pathname)){try{const f=await fetch(req.url.split('?')[0],{cache:'reload'});if(f.ok)await m.put(req.url.split('?')[0],f)}catch(x){}continue}  /* sounds: always the newest recording */
      const r=await old.match(req);if(r)await m.put(req,r)}}catch(x){}
    await caches.delete(k)}
  await self.clients.claim()})())});
async function tell(m){for(const c of await self.clients.matchAll({includeUncontrolled:true}))c.postMessage(m)}
let busy=false;
const timed=async(u,o)=>{const a=new AbortController(),t=setTimeout(()=>a.abort(),60000);try{const r=await fetch(u,{...o,signal:a.signal});const b=await r.blob();return new Response(b,{status:r.status,headers:r.headers})}finally{clearTimeout(t)}};
async function downloadAll(extra){if(busy)return;busy=true;try{
  let list=null;for(let t=0;t<3&&!list;t++){try{const r=await timed('precache.json',{cache:'no-store'});if(r.ok){const j=await r.clone().json();if(Array.isArray(j)&&j.length){list=j;await (await caches.open(C)).put('precache.json',r)}}}catch(x){}}
  if(!list){try{list=await (await caches.match('precache.json')).json()}catch(x){}}
  if(!list){await tell({type:'dl-end',miss:-1,total:0});return}
  list=[...new Set([...list,...(extra||[])])];const total=list.length;let done=0;
  for(let i=0;i<list.length;i+=6){await Promise.all(list.slice(i,i+6).map(async u=>{
      const c=await cacheFor(u);if(!(await c.match(u,{ignoreSearch:true}))){for(let t=0;t<3;t++){try{const r=await timed(u,{cache:'no-cache'});if(r.ok){await c.put(u,r);break}}catch(x){}}}done++}));
    tell({type:'dl',done,total})}
  let miss=0;for(const u of list)if(!(await (await cacheFor(u)).match(u,{ignoreSearch:true})))miss++;tell({type:'dl-end',miss,total})}finally{busy=false}}
self.addEventListener('message',e=>{const d=e.data||{};if(d.type==='offline-all')e.waitUntil(downloadAll(d.extra))});
async function ranged(req,res){const h=req.headers.get('range');if(!h||!res)return res;const b=await res.clone().blob(),m=/bytes=(\d*)-(\d*)/.exec(h);if(!m)return res;
  const s=m[1]?+m[1]:0,end=m[2]?Math.min(+m[2],b.size-1):b.size-1;
  return new Response(b.slice(s,end+1),{status:206,headers:{'Content-Type':res.headers.get('Content-Type')||'audio/mpeg','Content-Range':`bytes ${s}-${end}/${b.size}`,'Content-Length':String(end-s+1),'Accept-Ranges':'bytes'}})}
async function net(url,opt){let err;for(let t=0;t<2;t++){try{return await fetch(url,opt)}catch(x){err=x;await new Promise(r=>setTimeout(r,600))}}throw err}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  const font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(u.origin!==location.origin&&!font)return;
  const media=/\/(img|audio|media|fonts)\//.test(u.pathname)||font;
  e.respondWith((async()=>{const c=await caches.open(C);
    if(media){const c=await caches.open(M);let hit=await c.match(r.url.split('?')[0],{ignoreSearch:true})||await c.match(r,{ignoreSearch:true});
      if(!hit){try{const n=await net(r.url.split('#')[0],{mode:font?'no-cors':'cors'});if(n.ok||n.type==='opaque'){c.put(font?r.url:r.url.split('?')[0],n.clone()).catch(()=>{})}hit=n}catch(x){return new Response('',{status:504})}}
      return ranged(r,hit)}
    try{const n=await net(r);if(n.ok)c.put(r.url.split('?')[0],n.clone()).catch(()=>{});return n}
    catch(x){return (await c.match(r,{ignoreSearch:true}))||(await c.match(r.url.split('?')[0],{ignoreSearch:true}))||(r.mode==='navigate'?await c.match('index.html'):new Response('',{status:504}))}})())});
