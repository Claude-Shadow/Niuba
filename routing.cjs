const {createHash} = require('node:crypto');
function createRoutes(){
const hashes = {};
function record(name, bytes) {
  if (/^bazaar\/(assets|data)\//.test(name))
    hashes['/'+name] = 'sha256-'+createHash('sha256').update(bytes).digest('base64');
}
function install() {
  if (location.hostname !== 'sulab.dev' && location.hostname !== 'niuba.pages.dev') return;
  const sw = navigator.serviceWorker;
  if (!sw) return;
  const ready = sw.register('/bazaar/routes.js', {updateViaCache:'none'})
    .then(()=>sw.ready).catch(()=>null);
  if(location.search==='?routecheck=1'){
    const info=document.createElement('p');
    document.body.prepend(info);
    info.textContent='正在检查分流服务…';
    ready.then(reg=>{
      if(!reg){info.textContent='当前使用直连';return;}
      const channel=new MessageChannel();
      channel.port1.onmessage=e=>info.textContent=e.data;
      reg.active.postMessage('check', [channel.port2]);
    });
  }
  document.addEventListener('click', async e=>{
    const link=e.target.closest('a.character-card');
    if (!link || sw.controller || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    await Promise.race([ready,new Promise(resolve=>setTimeout(resolve,850))]);
    location.assign(link.href);
  });
}
function worker(manifest, entries, cacheName) {
  const root='/bazaar/';
  const alt='https://claude-shadow.github.io/Niuba';
  const origin=self.location.origin;
  self.addEventListener('install',e=>e.waitUntil((async()=>{
    try {
    const cache=await caches.open(cacheName);
    await cache.put(root,new Response(entries[root],{headers:{'Content-Type':'text/html; charset=utf-8'}}));
    } catch {}
    await self.skipWaiting();
  })()));
  self.addEventListener('activate',e=>e.waitUntil((async()=>{
    await self.clients.claim();
    for(const key of await caches.keys())
      if(key.startsWith('niuba-entry-') && key!==cacheName) await caches.delete(key);
  })()));
  self.addEventListener('message',e=>{
    if(e.data!=='check'||!e.ports[0]) return;
    const file=Object.keys(manifest).find(p=>p.endsWith('.html'));
    if(!file) return;
    e.waitUntil(Promise.all([origin+file.slice(0,-5),alt+file].map(async (url,i)=>{
      const start=Date.now(), label=i?'GitHub':'主站';
      try{
        const res=await fetch(url,{integrity:manifest[file],credentials:'omit',signal:AbortSignal.timeout(18000)});
        if(res.status!==200) throw Error();
        await res.arrayBuffer();
        return label+' 校验通过 '+(Date.now()-start)+' ms';
      }catch{return label+' 检查失败';}
    })).then(results=>e.ports[0].postMessage('自动分流已启用 · '+results.join(' · '))));
  });
  async function race(path, request) {
    const controller=new AbortController();
    const stop=setTimeout(()=>controller.abort(),18000);
    const local=path.replace(/\.html$/,'');
    async function get(url) {
      const response=await fetch(url,{signal:controller.signal,credentials:'omit',integrity:manifest[path]});
      if(response.status!==200) throw Error('HTTP '+response.status);
      const data=await response.arrayBuffer();
      return new Response(data,{headers:{'Content-Type':path.endsWith('.html')?'text/html; charset=utf-8':'image/jpeg'}});
    }
    try {
      return await Promise.any([get(origin+local),get(alt+path)]);
    } catch {
      // A new release may be live before the updated worker takes over.
      return fetch(request);
    } finally {
      clearTimeout(stop);
      controller.abort();
    }
  }
  self.addEventListener('fetch',event=>{
    const req=event.request, url=new URL(req.url), path=url.pathname;
    if(req.method!=='GET'||url.origin!==origin||!path.startsWith(root)) return;
    const file=manifest[path]?path:path+'.html';
    if(manifest[file] && (req.mode==='navigate'||req.destination==='image')) {
      event.respondWith(race(file,req));
    } else if(req.mode==='navigate' && entries[path]) {
      event.respondWith((async()=>{
        try {
          const res=await fetch(req,{signal:AbortSignal.timeout(3500)});
          if(res.ok) return res;
        } catch {}
        return await caches.match(path,{cacheName}).catch(()=>null) ||
          new Response(entries[path],{headers:{'Content-Type':'text/html; charset=utf-8'}});
      })());
    }
  });
}
function publish(put, entries) {
  const data=JSON.stringify(entries);
  const name='niuba-entry-'+createHash('sha256').update(data).digest('hex').slice(0,16);
  put('bazaar/routes.js','('+worker.toString()+')('+JSON.stringify(hashes)+','+data+','+JSON.stringify(name)+');');
}
return {record,publish,script:'<script>('+install.toString()+')()</script>'};
}
module.exports=createRoutes;
