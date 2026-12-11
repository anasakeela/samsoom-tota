/* تعلّم مع سمسوم وتوتة – works offline: everything is saved on first visit */
const C='st-v8';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','content.js','manifest.json','icon-192.png'])).catch(()=>{}))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==C)await caches.delete(k);
  await self.clients.claim();
  try{const list=await (await fetch('precache.json',{cache:'no-store'})).json(),c=await caches.open(C);
    for(let i=0;i<list.length;i+=8)await Promise.all(list.slice(i,i+8).map(async u=>{if(!(await c.match(u,{ignoreSearch:true}))){try{const r=await fetch(u);if(r.ok)await c.put(u,r)}catch(x){}}}))}catch(x){}
})())});
async function ranged(req,res){const h=req.headers.get('range');if(!h||!res)return res;const b=await res.clone().blob(),m=/bytes=(\d*)-(\d*)/.exec(h);if(!m)return res;
  const s=m[1]?+m[1]:0,end=m[2]?Math.min(+m[2],b.size-1):b.size-1;
  return new Response(b.slice(s,end+1),{status:206,headers:{'Content-Type':res.headers.get('Content-Type')||'audio/mpeg','Content-Range':`bytes ${s}-${end}/${b.size}`,'Content-Length':String(end-s+1),'Accept-Ranges':'bytes'}})}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  const font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(u.origin!==location.origin&&!font)return;
  const media=/\/(img|audio|media)\//.test(u.pathname)||font;
  e.respondWith((async()=>{const c=await caches.open(C);
    if(media){let hit=await c.match(r.url.split('?')[0],{ignoreSearch:true})||await c.match(r,{ignoreSearch:true});
      if(!hit){try{const n=await fetch(r.url.split('#')[0],{mode:font?'no-cors':'cors'});if(n.ok||n.type==='opaque'){await c.put(font?r.url:r.url.split('?')[0],n.clone())}hit=n}catch(x){return new Response('',{status:504})}}
      return ranged(r,hit)}
    try{const n=await fetch(r);if(n.ok)c.put(r.url.split('?')[0],n.clone());return n}
    catch(x){return (await c.match(r,{ignoreSearch:true}))||(await c.match(r.url.split('?')[0],{ignoreSearch:true}))||(r.mode==='navigate'?await c.match('index.html'):new Response('',{status:504}))}})())});
