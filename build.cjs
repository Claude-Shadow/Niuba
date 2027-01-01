const fs = require('node:fs');
const path = require('node:path');
const roles = [
  ['dragons','双龙','Dragons','#382038','查看攻略'],
  ['chef','朱尔斯','Jules|Chef|厨师','#49324d','查看攻略'],
  ['stelle','史黛拉','Stelle|史黛拉','#174b52','查看攻略'],
  ['hunter','卡诺克','Karnok|Hunter|猎人','#1c333a','查看攻略']
];
function build(source, out) {
  if(fs.existsSync(out) && fs.readdirSync(out).length) throw Error('Choose an empty output directory');
  const routes=require("./routing.cjs")();
  const stats=require('./analytics.cjs');
  const entries={};
  const put = (name, data) => {
    if(name.endsWith('.html') && name!=='404.html') data=stats.inject(data);
    if(name.startsWith('bazaar/') && name.endsWith('/index.html')) {
      data=data.replace('<link rel="stylesheet" href="/bazaar/styles.css">',()=>'<style>'+read('bazaar/styles.css')+'</style>')
        .replace('</body>',()=>routes.script+'</body>');
      entries['/'+name.slice(0,-10)]=data;
    }
    routes.record(name,data);
    const dest = path.join(out,name);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,data);
  };
  const versions = fs.readdirSync(source,{withFileTypes:true})
    .filter(d=>d.isDirectory() && /^S\d+\.\d+(?:\.\d+)*$/.test(d.name))
    .map(d=>d.name).sort((a,b)=>b.localeCompare(a,'en',{numeric:true}));
  if(!versions.length) throw Error('Missing data/S<number>.<patch>');
  const read = name=>fs.readFileSync(path.join(__dirname,name),'utf8');
  const template = read('bazaar/index.html').replace(/<script src="\.\/(guides|app)\.js" defer><\/script>/g,'')
    .replace('./styles.css','/bazaar/styles.css').replace('./index.html','/bazaar/');
  put('index.html', read('index.html').replace('S21.0',versions[0]));
  put('bazaar/styles.css',read('bazaar/styles.css'));
  for (const [id] of roles) {
    const img='bazaar/assets/'+id+'.jpg';
    if(id==="dragons") continue;
    put(img,fs.readFileSync(path.join(__dirname,img)));
  }
  let redirect='';
  for(const v of versions) {
    const dir=path.join(source,v);
    const files=fs.readdirSync(dir,{withFileTypes:true}).filter(f=>f.isFile()).map(f=>f.name);
    for(const name of files.slice()){
      if(name.endsWith('.html.gz') && !files.includes(name.slice(0,-3))) files.push(name.slice(0,-3));
    }
    const options=versions.map(s=>'<option'+(v===s?' selected':'')+'>'+s+'</option>').join('');
    const paused = v === 'S21.0' ? ['chef','dragons'] : [];
    const cards=roles.filter(([id])=>!paused.includes(id)).map(([id,name,aliases,bg,subtitle])=>{
      const pattern=new RegExp('^('+aliases+')(?:[_-]'+v.replaceAll('.','[.]')+')?(?:[_-]v[0-9]+)?[.]html$','i');
      const match=files.filter(f=>pattern.test(f)).sort((a,b)=>b.localeCompare(a,'en',{numeric:true}));
      const file=match.find(f=>! /[_-]v\d+\.html$/i.test(f)) || match[0];
      if(!file) return '';
      const cover=({chef:'Jules.png',dragons:'Dragons.png',stelle:'Stelle.png',hunter:'Karnok.png'})[id];
      let image='bazaar/assets/'+id+'.jpg';
      if(file && cover && files.includes(cover)){
        image='bazaar/data/'+v+'/'+cover;
        put(image,fs.readFileSync(path.join(dir,cover)));
      }
      const inner='<div class="portrait"><img alt="" class="'+id+'" src="/'+image+'"></div><div class="character-info"><div><strong>'+name+'</strong><small>'+(file?subtitle:'敬请期待')+'</small></div>'+(file?'<span class="card-arrow" aria-hidden="true">→</span>':'')+'</div>';
      const attrs=' class="character-card" style="--portrait-bg:'+bg+'"';
      if(!file) return '<article'+attrs+'>'+inner+'</article>';
      const url='bazaar/data/'+v+'/'+file;
      const src=path.join(dir,file);
      let data=fs.existsSync(src)?fs.readFileSync(src):require('node:zlib').gunzipSync(fs.readFileSync(src+'.gz'));
      if(data.length>20*1024*1024){
        data=data.toString().replace(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g,(_,encoded)=>{
          const bytes=Buffer.from(encoded,'base64');
          const asset='art/'+require('node:crypto').createHash('sha256').update(bytes).digest('hex')+'.webp';
          put('bazaar/data/'+v+'/'+asset,bytes);
          return './'+asset;
        });
      }
      put(url,data);
      if(id==='stelle' && v==='S21.0') redirect=read('_redirects').replaceAll('/bazaar/data/S21.0/Stelle','/'+url.slice(0,-5));
      return '<a'+attrs+' href="/'+url+'">'+inner+'</a>';
    }).join('');
    const html=template.replace('</title>',' · '+v+'</title>').replace('id="hero-version">','id="hero-version">'+v)
      .replace('id="season-select">','id="season-select">'+options)
      .replace('id="character-grid">','id="character-grid">'+cards)
      .replace('</body>',`<script>
const picker=document.getElementById('season-select');
picker.onchange=()=>location.assign('/bazaar/'+picker.value+'/');
window.onpageshow=()=>picker.value='${v}';
</script></body>`);
    put('bazaar/'+v+'/index.html',html);
    if(v===versions[0]) put('bazaar/index.html',html);
  }
  routes.publish(put,entries);
  stats.publish(put);
  if(redirect) put('_redirects',redirect);
  put('404.html','<!doctype html><meta charset="utf-8"><title>攻略未收录</title><a href="/bazaar/">返回牛巴手记</a>');
  console.log('Published versions:',versions.join(', '));
}
module.exports=build;
if(require.main===module) build(path.join(__dirname,'bazaar/data'),path.join(__dirname,'dist'));
