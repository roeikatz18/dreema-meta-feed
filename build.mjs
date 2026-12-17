// Builds framed product images + Meta catalog feed from the public dreema.co.il storefront.
// Usage: node build.mjs <outDir>   (env BASE_URL overrides config.baseUrl, CHROME_PATH overrides the browser)
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import {fileURLToPath} from 'url';
import puppeteer from 'puppeteer-core';
const here=path.dirname(fileURLToPath(import.meta.url));
const out=path.resolve(process.argv[2]||path.join(here,'docs'));
const cfg=JSON.parse(fs.readFileSync(path.join(here,'config.json'),'utf8'));
const labels=JSON.parse(fs.readFileSync(path.join(here,'labels.json'),'utf8'));
const base=(process.env.BASE_URL||cfg.baseUrl||'https://example.invalid').replace(/\/$/,'');
const logo='data:image/png;base64,'+fs.readFileSync(path.join(here,'logo.png')).toString('base64');

let products=[];
for(let p=1;p<30;p++){const r=await fetch(`https://dreema.co.il/products.json?limit=250&page=${p}`);
  if(!r.ok) throw new Error('products.json '+r.status);
  const j=await r.json(); if(!j.products.length)break; products.push(...j.products);}
products=products.filter(p=>labels[p.id]);
const known=Object.keys(labels).length;
if(products.length<known*0.85) throw new Error(`only ${products.length}/${known} products found, refusing to publish`);

const f=v=>Math.round(v).toLocaleString('en-US');
const rows=[], jobs=new Map();
for(const p of products){
  const pool=p.variants.filter(v=>v.available).length?p.variants.filter(v=>v.available):p.variants;
  const min=[...pool].sort((a,b)=>a.price-b.price)[0];
  const sale=+min.price, was=+(min.compare_at_price||0);
  const from=new Set(pool.map(v=>+v.price)).size>1;
  const [desc,model]=labels[p.id];
  const cover=/^(מזרן|מיטה|מיטת|ספה|ספת)/.test(desc);
  for(const v of p.variants){
    const src=(v.featured_image&&v.featured_image.src)||(p.images[0]&&p.images[0].src);
    if(!src) continue;
    const d={src,desc,model,cover,sale,was:was>sale?was:0,from,promo:[cfg.promoSmall,cfg.promoBig],t:cfg.templateVersion};
    const key=crypto.createHash('sha1').update(JSON.stringify(d)).digest('hex').slice(0,16);
    jobs.set(key,{...d,pid:p.id});
    const cmp=+(v.compare_at_price||0);
    const text=(p.body_html||'').replace(/<style[\s\S]*?<\/style>/g,'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim().slice(0,800)||p.title;
    rows.push([v.id,p.title,text,v.available?'in stock':'out of stock','new',
      (cmp>+v.price?cmp:+v.price).toFixed(2)+' ILS', cmp>+v.price?(+v.price).toFixed(2)+' ILS':'',
      `https://dreema.co.il/products/${encodeURIComponent(p.handle)}?variant=${v.id}`,
      `${base}/img/${key}.jpg`,'Dreema',p.id]);
  }
}

const html=d=>{const pct=d.was?Math.floor((1-d.sale/d.was)*100):0;return `<!DOCTYPE html><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700;800;900&display=block" rel="stylesheet"><style>
*{box-sizing:border-box;margin:0}body{font-family:Rubik;direction:rtl;width:580px;height:580px;overflow:hidden}
.ad{width:580px;height:580px;position:relative;color:#fff;overflow:hidden;background:radial-gradient(ellipse 95% 46% at 50% 0%,#0f93a8 0%,#006f83 48%,transparent 100%),linear-gradient(180deg,#005d70 0%,#005d70 38%,#003d4a 72%,#041c24 100%)}
.glow{position:absolute;width:520px;height:220px;left:30px;bottom:-130px;background:radial-gradient(ellipse,#1fe0f455,transparent 70%)}
.logo{position:absolute;right:20px;top:13px;width:236px;height:84px;overflow:hidden;mix-blend-mode:lighten}.logo img{position:absolute;width:336px;left:-51px;top:-126px}
.sale{position:absolute;left:24px;top:12px;text-align:center;line-height:1;padding:9px 22px 11px;border-radius:24px;background:linear-gradient(160deg,#ffffff2e,#ffffff0d);border:1px solid #ffffff4d;box-shadow:inset 0 1px 0 #fff6,0 10px 22px #0005}
.sale small{display:block;font-size:17px;font-weight:500;color:#bdf7ff;letter-spacing:7px;margin-left:-7px}
.sale b{display:block;font-size:38px;font-weight:800;letter-spacing:-1px;margin-top:2px;background:linear-gradient(180deg,#fff 30%,#8ff0fb);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 #06404c) drop-shadow(0 6px 8px #0007)}
.pic{position:absolute;top:106px;left:24px;right:24px;height:348px;border-radius:30px;padding:4px;background:linear-gradient(140deg,#c9fbff,#1FB5C9 28%,#0b5866 55%,#1FB5C9 78%,#e3fdff);box-shadow:0 26px 38px #000b,0 8px 12px #0007,0 0 44px #1fb5c977}
.in{position:relative;width:100%;height:100%;border-radius:26px;overflow:hidden;background:#fff}
.in img{position:absolute;inset:0;width:100%;height:100%;display:block}
.in .main{object-fit:${d.cover?'cover':'contain'}}.in .bg{object-fit:cover;filter:blur(30px);transform:scale(1.2)}
.badge{position:absolute;top:84px;left:6px;width:90px;height:90px;border-radius:50%;padding:4px;transform:rotate(-12deg);background:linear-gradient(145deg,#fff,#b9c8cc 35%,#fff 55%,#9fb2b7 80%,#f4fbfc);box-shadow:0 16px 24px #000a,0 4px 6px #0008}
.badge div{width:100%;height:100%;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle at 32% 22%,#8ef4ff 0%,#1FB5C9 34%,#007d92 68%,#004c5a 100%);box-shadow:inset 0 -10px 18px #0008,inset 0 6px 12px #fff6}
.badge b{font-size:29px;line-height:1;font-weight:800;letter-spacing:-.5px;direction:ltr;text-shadow:0 2px 0 #0b6b7a,0 4px 0 #064955,0 8px 10px #0009}
.badge span{font-size:14px;font-weight:600;margin-top:1px;text-shadow:0 2px 3px #0009}
.label{position:absolute;top:464px;left:0;right:0;display:flex;justify-content:center}
.label div{display:flex;align-items:center;gap:9px;white-space:nowrap;font-size:19px}
.label b{font-weight:400;color:#e4fbfe}.label i{width:5px;height:5px;border-radius:50%;background:#1fe0f4}.label bdi{font-weight:600;color:#8ff0fb}
.price{position:absolute;left:0;right:0;bottom:5px;height:84px;display:flex;justify-content:center}
.price>div{display:flex;align-items:center;gap:24px;white-space:nowrap}
.new{display:flex;align-items:baseline;gap:10px}
.new em{font-style:normal;font-size:23px;font-weight:500;color:#bdf7ff}
.new strong{font-size:68px;font-weight:800;letter-spacing:-3px;line-height:1;text-shadow:0 1px 0 #cdeff3,0 2px 0 #8bd2da,0 3px 0 #4aa9b6,0 4px 0 #1b7e8d,0 5px 0 #0a5561,0 6px 0 #043039,0 16px 20px #000c,0 0 30px #1fb5c999}
.new i{font-style:normal;font-size:38px;font-weight:700;letter-spacing:0;margin-right:6px}
.old{display:flex;flex-direction:column;align-items:center;line-height:1.1;padding:6px 13px 7px;border-radius:15px;background:linear-gradient(180deg,#ffffff24,#ffffff0a);border:1px solid #ffffff3d;box-shadow:inset 0 1px 0 #fff4,0 8px 14px #0006}
.old span{font-size:14px;color:#bdf7ff}.old s{font-size:23px;font-weight:500;color:#dceef0;text-decoration:line-through #ff6b6b 3px}
</style><div class="ad"><div class="glow"></div>
<div class="logo"><img src="${logo}"></div>
<div class="sale"><small>${d.promo[0]}</small><b>${d.promo[1]}</b></div>
<div class="pic"><div class="in">${d.cover?'':`<img class="bg" src="${d.src}${d.src.includes('?')?'&':'?'}width=1080">`}<img class="main" id="main" src="${d.src}${d.src.includes('?')?'&':'?'}width=1080"></div></div>
${pct?`<div class="badge"><div><b>${pct}%</b><span>הנחה</span></div></div>`:''}
<div class="label"><div class="fit"><b>${d.desc}</b><i></i><bdi>${d.model}</bdi></div></div>
<div class="price"><div class="fit"><div class="new">${d.from?'<em>החל מ־</em>':''}<strong dir="ltr"><i>₪</i>${f(d.sale)}</strong></div>${d.was?`<div class="old"><span>במקום</span><s dir="ltr">₪${f(d.was)}</s></div>`:''}</div></div>
</div>`};

fs.mkdirSync(path.join(out,'img'),{recursive:true});
const todo=[...jobs].filter(([k])=>!fs.existsSync(path.join(out,'img',k+'.jpg')));
console.log(`products ${products.length}, items ${rows.length}, images ${jobs.size}, to render ${todo.length}`);
if(todo.length){
  const exe=process.env.CHROME_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/google-chrome'].find(x=>fs.existsSync(x));
  const b=await puppeteer.launch({executablePath:exe,headless:true,args:['--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
  let done=0;
  const worker=async()=>{const pg=await b.newPage();
    await pg.setViewport({width:580,height:580,deviceScaleFactor:1080/580});
    while(todo.length){const [k,d]=todo.shift();
      for(let tries=0;;tries++){try{
        await pg.setContent(html(d),{waitUntil:'load',timeout:45000});
        const ok=await pg.evaluate(async()=>{await document.fonts.ready;
          for(const e of document.querySelectorAll('.fit')){const w=e.scrollWidth;if(w>540)e.style.transform='scale('+540/w+')'}
          return document.getElementById('main').naturalWidth>0 && document.fonts.check('800 20px Rubik')});
        if(!ok) throw new Error('image or font did not load');
        await pg.screenshot({path:path.join(out,'img',k+'.jpg'),type:'jpeg',quality:88});
        break;
      }catch(e){if(tries>=2) throw new Error(`render failed for product ${d.pid}: ${e.message}`)}}
      if(++done%25===0)console.log('rendered',done);
    }
    await pg.close();};
  try{await worker();}finally{await b.close();}
}
const esc=s=>'"'+String(s).replace(/"/g,'""')+'"';
const head=['id','title','description','availability','condition','price','sale_price','link','image_link','brand','item_group_id'];
// keep images referenced by the previous feed for one more cycle, drop the rest
const feedPath=path.join(out,'feed.csv');
const prev=fs.existsSync(feedPath)?new Set(fs.readFileSync(feedPath,'utf8').match(/[a-f0-9]{16}(?=\.jpg)/g)||[]):new Set();
for(const file of fs.readdirSync(path.join(out,'img'))){const k=file.replace('.jpg','');if(!jobs.has(k)&&!prev.has(k))fs.unlinkSync(path.join(out,'img',file));}
fs.writeFileSync(feedPath,[head.join(','),...rows.map(r=>r.map(esc).join(','))].join('\n'));
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify([...jobs].map(([k,d])=>({k,pid:d.pid,desc:d.desc,model:d.model,sale:d.sale,was:d.was,from:d.from})),null,1));
console.log('feed written:',rows.length,'items');
