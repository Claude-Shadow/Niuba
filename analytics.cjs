const fs=require('node:fs');
function track(){
  try {
    if(window!==top || navigator.webdriver || navigator.globalPrivacyControl || navigator.doNotTrack==='1') return;
    if(!['sulab.dev','niuba.pages.dev','claude-shadow.github.io'].includes(location.hostname))return;
    const params=new URLSearchParams(location.search);
    if(params.has('routecheck'))return;
    try{
      if(params.get('noanalytics')==='1')localStorage.setItem('niuba.ignore','1');
      if(params.get('noanalytics')==='0')localStorage.removeItem('niuba.ignore');
      if(localStorage.getItem('niuba.ignore'))return;
    }catch{}
    const send=()=>{
      if(document.visibilityState!=='visible')return;
      document.removeEventListener('visibilitychange',send);
      try{
        const host=document.referrer?new URL(document.referrer).hostname:'';
        const source=/(^|\.)(bilibili\.com|b23\.tv)$/.test(host)||params.get('utm_source')==='bilibili'?'B站':
          !host?'直接或未知':host===location.hostname?'站内':'其他';
        fetch('https://sulab.dev/_pv',{method:'POST',mode:'no-cors',credentials:'omit',referrerPolicy:'origin',keepalive:true,
          body:JSON.stringify({page:location.pathname,source})}).catch(()=>{});
      }catch{}
    };
    document.addEventListener('visibilitychange',send);
    send();
  }catch{}
}
async function handle(req,env){
  const {pathname}=new URL(req.url);
  const reply=(status)=>new Response(null,{status});
  if(pathname==='/_pv'){
    if(req.method!=='POST')return reply(405);
    const origin=req.headers.get('Origin');
    if(!['https://sulab.dev','https://niuba.pages.dev','https://claude-shadow.github.io'].includes(origin))return reply(403);
    const ua=req.headers.get('user-agent')||'';
    if(!ua||/bot|spider|crawler|headless|preview/i.test(ua)||req.headers.get('Sec-GPC')==='1')return reply(204);
    if(!req.headers.get('content-type')?.startsWith('text/plain') || !(Number(req.headers.get('content-length'))>0 && Number(req.headers.get('content-length'))<=512))return reply(400);
    let page,source;
    try{
      const data=await req.json();
      page=decodeURIComponent(data.page);
      source=data.source;
    }catch{return reply(400)}
    if(origin.endsWith('github.io')){
      if(!page.startsWith('/Niuba/'))return reply(400);
      page=page.slice(6);
    }
    page=page.replace(/\/index\.html$/,'/').replace(/\.html$/,'').replace(/\/$/,'')||'/';
    if(!/^\/(?:bazaar(?:\/(?:data\/)?S\d{1,3}(?:\.\d{1,3}){1,3}(?:\/[\p{L}\d_.-]{1,64})?)?)?$/u.test(page)||
        !['B站','其他','站内','直接或未知'].includes(source))return reply(400);
    const device=/mobile|android|iphone|ipad/i.test(ua)?'移动端':'电脑';
    const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());
    const country=req.cf?.country||'XX',region=req.cf?.regionCode||req.cf?.region||'-';
    await env.NIUBA_STATS.prepare('INSERT INTO views(day,page,country,region,device,source,site) VALUES(?,?,?,?,?,?,?) ON CONFLICT DO UPDATE SET pv=pv+1')
      .bind(day,page,country,region,device,source,origin.slice(8)).run();
    return reply(204);
  }
  if(pathname==='/_creator'){
    const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'};
    if(req.method==='GET')return new Response(html,{headers:{...headers,'Content-Type':'text/html;charset=utf-8'}});
    if(req.method!=='POST'||req.headers.get('Origin')!==new URL(req.url).origin)return reply(403);
    const key=req.headers.get('Authorization')||'';
    if(!/^Bearer [0-9a-f]{64}$/.test(key)||!await env.NIUBA_STATS.prepare('SELECT 1 FROM owner WHERE token=?').bind(key.slice(7)).first())return reply(403);
    const result=await env.NIUBA_STATS.batch(['day','country','country,region','page','device','source','site'].map(dim=>
      env.NIUBA_STATS.prepare('SELECT '+dim+',sum(pv) n,min(day) since FROM views GROUP BY '+dim+' ORDER BY n DESC')));
    return Response.json(result.map(r=>r.results),{headers});
  }
  return env.ASSETS.fetch(req);
}
module.exports={
 inject(data){
   const s=data.toString(),tag='<script data-niuba-pv>('+track.toString()+')()</script>';
   const i=s.toLowerCase().lastIndexOf('</body>');
   return i<0?s+tag:s.slice(0,i)+tag+s.slice(i);
 },
 publish(put){
   if(process.env.CF_PAGES!=='1')return;
   put('_routes.json',JSON.stringify({version:1,include:['/_pv','/_creator'],exclude:[]}));
   const html=fs.readFileSync(__dirname+'/creator.html','utf8');
   put('_worker.js','const html='+JSON.stringify(html)+';\nexport default {fetch:'+handle.toString()+'};');
 },handle,track
};
