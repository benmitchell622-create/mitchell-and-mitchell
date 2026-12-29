// Builds the whole website into dist/. Run: npm run build   (no installs needed)
//   --out=folder  other output folder     --preview  links end in index.html, for simple file hosts
//   SITE_CONFIG='{"phone":"..."}'  override site.config.json for a test build
import fs from 'node:fs'; import path from 'node:path';
import {services} from './src/services.mjs'; import {areas} from './src/areas.mjs'; import {guides} from './src/guides.mjs';
const arg=k=>process.argv.find(a=>a.startsWith('--'+k))?.split('=')[1]??process.argv.includes('--'+k);
const OUT=arg('out')||'dist', PREVIEW=arg('preview');
const cfg={...JSON.parse(fs.readFileSync('site.config.json','utf8')),...JSON.parse(process.env.SITE_CONFIG||'{}')};
const missing=['url','phone','email'].filter(k=>!cfg[k]), LIVE=!missing.length;
const BASE=(cfg.url||'https://web-address-not-set.invalid').replace(/\/+$/,''), N=cfg.name;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const strip=o=>JSON.parse(JSON.stringify(o,(k,v)=>v===''||(Array.isArray(v)&&!v.length)?undefined:v));
const sv=s=>services.find(x=>x.slug===s)||(()=>{throw Error('no service '+s)})(), ar=s=>areas.find(x=>x.slug===s)||(()=>{throw Error('no area '+s)})();
const css=fs.readFileSync('src/style.css','utf8').replace(/\/\*.*?\*\//gs,'').replace(/\n+/g,'');
const tel=cfg.phone.replace(/[^\d+]/g,'').replace(/^0/,'+44');
const ORG=BASE+'/#business', pages=[];
fs.rmSync(OUT,{recursive:true,force:true}); fs.mkdirSync(OUT,{recursive:true});
fs.cpSync('static',OUT,{recursive:true,filter:f=>!f.endsWith('og-base.jpg')}); fs.copyFileSync('src/site.js',OUT+'/site.js');

const business=strip({'@type':'HomeAndConstructionBusiness','@id':ORG,name:N,url:BASE+'/',telephone:tel,email:cfg.email,image:BASE+'/og.jpg',logo:BASE+'/icon-512.png',
 description:'Plastering, skimming, house rendering and lime work across East Sussex, by plasterers with more than 20 years in the trade.',
 address:{'@type':'PostalAddress',addressRegion:'East Sussex',addressCountry:'GB'},
 areaServed:[{'@type':'AdministrativeArea',name:'East Sussex',sameAs:'https://en.wikipedia.org/wiki/East_Sussex'},...areas.map(a=>({'@type':'Place',name:a.name,geo:{'@type':'GeoCoordinates',latitude:a.lat,longitude:a.lng}}))],
 knowsAbout:services.map(s=>s.name),sameAs:[cfg.googleBusinessProfile,...cfg.socialLinks].filter(Boolean),
 hasOfferCatalog:{'@type':'OfferCatalog',name:'Plastering and rendering services',itemListElement:services.map(s=>({'@type':'Offer',itemOffered:{'@type':'Service',name:s.name,url:`${BASE}/services/${s.slug}/`}}))}});

function page(p,{title,desc,crumbs=[],body,ld=[],faq=[],noindex,inMap=true,img}){
  const depth=p.split('/').filter(Boolean).length, up='../'.repeat(depth)||'./', file=p.endsWith('.html');
  const root=file?'/':up;
  const u=t=>{const[a,h]=t.split('#');return (root+a+(PREVIEW&&(a===''||a.endsWith('/'))?'index.html':''))+(h?'#'+h:'')};
  const url=BASE+'/'+p;
  const graph=[business,{'@type':'WebSite','@id':BASE+'/#site',url:BASE+'/',name:N,publisher:{'@id':ORG},inLanguage:'en-GB'},
   {'@type':'WebPage','@id':url+'#page',url,name:title,description:desc,isPartOf:{'@id':BASE+'/#site'},about:{'@id':ORG},dateModified:cfg.updated,inLanguage:'en-GB'},...ld];
  if(crumbs.length)graph.push({'@type':'BreadcrumbList',itemListElement:[['Home',''],...crumbs].map(([name,h],i)=>({'@type':'ListItem',position:i+1,name,item:BASE+'/'+h}))});
  if(faq.length)graph.push({'@type':'FAQPage','@id':url+'#faq',mainEntity:faq.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))});
  const full=title.length<=36?`${title} | ${N}`:title;
  const html=`<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title>${PREVIEW&&p===''?`<meta name="claude:search" content="Preview of a plastering and rendering company website. Visitors drag a trowel to plaster a bare brick wall, compare wall finishes, pick a wall type and read town and service pages. Chalk, dark flint and ochre look.">`:''}
<meta name="description" content="${esc(desc)}">
${!LIVE||noindex?'<meta name="robots" content="noindex">':'<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">'}
${LIVE&&!noindex?`<link rel="canonical" href="${url}">`:''}
<meta property="og:type" content="website"><meta property="og:site_name" content="${N}"><meta property="og:locale" content="en_GB"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${BASE}/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Plaster being laid over a brick wall"><meta name="twitter:card" content="summary_large_image">
<meta name="geo.region" content="GB-ESX"><meta name="theme-color" content="#1d2928">
<link rel="icon" href="${root}favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${root}apple-touch-icon.png"><link rel="preload" href="${root}fonts/young.woff2" as="font" type="font/woff2" crossorigin>
${p===''?`<link rel="preload" as="image" href="${root}img/hero-m-wall.webp" media="(max-width:760px)" fetchpriority="high"><link rel="preload" as="image" href="${root}img/hero-wall.webp" media="(min-width:760.1px)" fetchpriority="high">`:''}
<style>${css.replaceAll('FONTS',root+'fonts')}</style>
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')}</script>
</head><body>
<a class="skip" href="#main">Skip to content</a>
${LIVE?'':`<div class="draft">Draft site, hidden from Google. Still to add: ${missing.map(m=>({url:'web address',phone:'phone number',email:'email'}[m])).join(', ')}.</div>`}
<header class="top"><div class="in"><a class="brand" href="${u('')}">${mark}<span>${N}</span></a>
<nav aria-label="Main"><a href="${u('services/')}">Services</a><a href="${u('areas/')}">Areas</a><a href="${u('guides/')}">Guides</a><a href="${u('about/')}">About</a></nav>
<a class="btn" href="${cfg.phone?'tel:'+tel:u('contact/')}">${cfg.phone?'Call '+esc(cfg.phone):'Get a quote'}</a></div></header>
<main id="main">${crumbs.length&&!img?`<div style="padding:20px var(--g) 0"><div class="in">${crumbNav(crumbs,u)}</div></div>`:''}${body(u,root)}</main>
<footer><div class="in cols"><div><a class="brand" href="${u('')}">${mark}<span>${N}</span></a><p style="margin-top:14px;max-width:34ch">Plastering, rendering and lime work across East Sussex, from the Hastings and Bexhill area.</p>${contactLines()}<p><a href="${u('privacy/')}">Privacy</a></p></div>
<nav aria-label="Services"><h2>Services</h2><ul>${services.map(s=>`<li><a href="${u(`services/${s.slug}/`)}">${s.name}</a></li>`).join('')}</ul></nav>
<nav aria-label="Areas"><h2>Areas</h2><ul>${areas.map(a=>`<li><a href="${u(`areas/${a.slug}/`)}">${a.name}</a></li>`).join('')}</ul></nav>
<nav aria-label="Guides"><h2>Guides</h2><ul>${guides.map(g=>`<li><a href="${u(`guides/${g.slug}/`)}">${g.name}</a></li>`).join('')}</ul></nav></div></footer>
<script src="${root}site.js" defer></script></body></html>`;
  const f=path.join(OUT,file?p:p+'index.html'); fs.mkdirSync(path.dirname(f),{recursive:true}); fs.writeFileSync(f,html.replace(/\n+/g,'\n'));
  if(inMap&&!noindex)pages.push({url,title:full,desc,p});
}
const mark='<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="4" fill="#efc04a"/><path d="M6 23 27 9l8 10-24 9z" fill="#1d2928"/><path d="m18 21 3 11" stroke="#1d2928" stroke-width="4" stroke-linecap="round"/></svg>';
const crumbNav=(c,u)=>`<nav class="crumb" aria-label="Breadcrumb"><a href="${u('')}">Home</a>${c.map(([n,h],i)=>' / '+(i<c.length-1?`<a href="${u(h)}">${n}</a>`:`<span aria-current="page">${n}</span>`)).join('')}</nav>`;
const contactLines=()=>(cfg.phone?`<p><a href="tel:${tel}">${esc(cfg.phone)}</a></p>`:'')+(cfg.email?`<p><a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a></p>`:'');
const faqs=f=>f.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('');
const faqBand=(f,h='Common questions')=>`<section class="band"><div class="in two"><h2>${h}</h2><div>${faqs(f)}</div></div></section>`;
const head=(t,c,u,root,h1,lede,cta=true)=>`<div class="ph" style="background-image:url(${root}img/finish-${t}.webp)"><div class="in"><div class="card">${crumbNav(c,u)}<h1>${h1}</h1><p class="lede">${lede}</p>${cta?`<div class="acts"><a class="btn" href="#quote">Get a quote</a>${cfg.phone?`<a href="tel:${tel}">or call ${esc(cfg.phone)}</a>`:''}</div>`:''}</div></div></div>`;
const sections=b=>b.map(([h,p])=>`<section><h2>${h}</h2>${p.map(x=>`<p>${x}</p>`).join('')}</section>`).join('');
const quote=(job='',town='')=>`<section class="band dark" id="quote"><div class="in two"><div><h2>Tell us about the job</h2><p style="margin-top:18px">Your town, rough sizes and what the walls are like now is plenty to start with. If you have photos, say so and we will ask for them.</p>${contactLines()}</div>
<form data-quote data-endpoint="${esc(cfg.formEndpoint)}" data-email="${esc(cfg.email)}">
<label>Your name<input name="Name" autocomplete="name" required></label><label>Phone<input name="Phone" type="tel" autocomplete="tel" required></label>
<label>Email<input name="Email" type="email" autocomplete="email"></label><label>Town or village<input name="Town" value="${esc(town)}" required></label>
<label class="wide">What do you need?<select name="Job">${services.map(s=>`<option${s.slug===job?' selected':''}>${s.name}</option>`).join('')}<option>Not sure yet</option></select></label>
<label class="wide">About the job<textarea name="Details" rows="4"></textarea></label><label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
<div class="wide"><button class="btn">Send request</button></div><p class="msg wide" role="status"></p></form></div></section>`;
const list=(items)=>`<ul>${items.map(i=>`<li>${i}</li>`).join('')}</ul>`;

// ---------- home
const strip6=['plastering-and-skimming','lime-plastering-and-heritage','monocouche-render','silicone-and-acrylic-render','sand-and-cement-render','ceilings-and-artex'].map(sv);
const walls=[
 {n:'Old solid brick or flint, before 1919',h:'Lime, inside and out',t:'The wall handles damp by drying out, so every coat has to let moisture through.',l:'lime-plastering-and-heritage',c:[['brick','Brick or flint',28],['sand-cement','Lime base coat',25],['lime','Lime float coat',23],['lime','Limewash',24]]},
 {n:'Brick house, 1920s onwards',h:'Silicone, monocouche or sand and cement',t:'Usually a sound, dry wall with plenty of choice. Pick by look, exposure and whether you mind painting it.',l:'rendering',c:[['brick','Brick',36],['sand-cement','Base coat',26],['silicone','Mesh and primer',18],['silicone','Topcoat',20]]},
 {n:'New blockwork or an extension',h:'Monocouche render',t:'One product in one colour all the way through, scraped to an even finish. No painting.',l:'monocouche-render',c:[['sand-cement','Block',42],['monocouche','Monocouche, 15 to 20mm',58]]},
 {n:'Pebbledash you want rid of',h:'Mesh and base coat, then silicone',t:'Works when the pebbledash is still stuck fast. If it sounds hollow, that part comes off first.',l:'silicone-and-acrylic-render',c:[['brick','Brick',26],['roughcast','Old pebbledash',28],['sand-cement','Meshed base',26],['silicone','Silicone',20]]},
 {n:'Tired walls or ceilings indoors',h:'A fresh two-coat skim',t:'If the old plaster is sound, it is prepared and skimmed. If it is hollow, it comes off or gets boarded.',l:'plastering-and-skimming',c:[['brick','Wall',30],['sand-cement','Old plaster',30],['skim','Two-coat skim',40]]}];
const homeFaq=[['Which areas do you cover?','All of East Sussex: Hastings, St Leonards, Bexhill, Battle, Rye, Eastbourne, Hailsham, Lewes, Uckfield, Crowborough, Heathfield, Seaford, Newhaven, Peacehaven, and Brighton and Hove, plus the villages between them.'],
 ['What does plastering or rendering cost?','It depends mostly on preparation, access and material, so we price the actual job. Photos and rough sizes are often enough for a ballpark figure before a visit.'],
 ['Do you work on old and listed houses?','Yes. We plaster and render in lime, which lets old solid walls dry out. Listed buildings may need consent from the council before work starts.'],
 ['Can you render a house near the sea?','Yes. We use beads that will not rust and favour finishes that shed water, such as silicone on modern walls and lime on old ones.'],
 ['Do you take on small jobs?','Tell us what it is. A single ceiling or a patch is easier to fit in when it can go alongside other work nearby.']];
page('',{title:'Plastering & Rendering in East Sussex',desc:'Plasterers and renderers covering all of East Sussex. Skimming, monocouche, silicone, sand and cement, and lime, with 20+ years in the trade.',faq:homeFaq,
body:(u,root)=>`<section class="hero"><picture><source media="(max-width:760px)" srcset="${root}img/hero-m-wall.webp"><img src="${root}img/hero-wall.webp" width="1800" height="1000" alt="Smooth plaster being laid over a red brick wall" fetchpriority="high"></picture>
<canvas aria-hidden="true" data-d="${root}img/hero-plaster.webp" data-m="${root}img/hero-m-plaster.webp"></canvas>
<svg class="trowel" viewBox="0 0 210 120" aria-hidden="true"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f4f6f6"/><stop offset=".45" stop-color="#aeb8ba"/><stop offset=".55" stop-color="#dfe5e6"/><stop offset="1" stop-color="#8b9698"/></linearGradient><linearGradient id="h" x2="0" y2="1"><stop stop-color="#c98b4e"/><stop offset="1" stop-color="#7d4a22"/></linearGradient></defs><rect x="6" y="26" width="198" height="82" rx="5" fill="#0005"/><rect x="2" y="20" width="198" height="82" rx="5" fill="url(#g)"/><path d="M34 60h132" stroke="#6d777a" stroke-width="9" stroke-linecap="round"/><g fill="#5a6467"><circle cx="50" cy="60" r="3"/><circle cx="100" cy="60" r="3"/><circle cx="150" cy="60" r="3"/></g><rect x="46" y="46" width="116" height="27" rx="13" fill="#0004"/><rect x="42" y="40" width="116" height="27" rx="13" fill="url(#h)"/><path d="M54 47h90" stroke="#fff6" stroke-width="3" stroke-linecap="round"/></svg>
<div class="in"><div class="txt"><h1>Plastering and rendering across East Sussex</h1><p class="lede">Smooth skims, modern coloured renders and proper lime work, from plasterers with more than 20 years in the trade.</p><div class="acts"><a class="btn" href="#quote">Get a quote</a><a href="${u('services/')}">See all services</a></div></div></div>
<div class="hint"><span>Go on, plaster the wall</span><button type="button">Start again</button></div></section>
<div class="facts"><p><b>20+ years</b> in plastering and rendering</p><p><b>Hastings and Bexhill</b> based, covering the whole county</p><p><b>Old and new</b> from lime to the latest renders</p></div>
<section class="band dark" style="padding-bottom:0;padding-left:0;padding-right:0"><div class="in" style="padding:0 var(--g)"><h2>Six finishes, one trade</h2><p class="lede" style="margin-top:16px">Every wall wants something different. Pick a finish to see where it works and where it does not.</p></div>
<div class="fin">${strip6.map(s=>`<a href="${u(`services/${s.slug}/`)}"><img src="${root}img/finish-${s.tex}.webp" alt="" loading="lazy" width="560" height="560"><span><b>${s.name}</b><small>${s.short}</small></span></a>`).join('')}</div></section>
<section class="band putty"><div class="in"><h2>What does your wall need?</h2><p class="lede" style="margin-top:16px">Choose the closest match and see how the coats build up.</p>
<div class="pick"><div class="tabs" role="tablist" aria-label="Wall type">${walls.map((w,i)=>`<button type="button" role="tab" id="t${i}" aria-controls="w${i}" aria-selected="${i===0}">${w.n}</button>`).join('')}</div>
<div>${walls.map((w,i)=>`<div class="pane" role="tabpanel" id="w${i}" aria-labelledby="t${i}"${i?' hidden':''}><ol class="coats">${w.c.map(([t,n,k])=>`<li style="flex:${k}"><img src="${root}img/${t==='brick'?'brick':'finish-'+t}.webp" alt="" loading="lazy" width="560" height="560"><span>${n}</span></li>`).join('')}</ol><h3>${w.h}</h3><p>${w.t}</p><p><a href="${u(`services/${w.l}/`)}">More about ${sv(w.l).name.toLowerCase()}</a></p></div>`).join('')}</div></div></div></section>
<section class="band"><div class="in"><h2>How a job runs</h2><ol class="steps"><li><h3>Send the details</h3><p>Town, rough sizes and a few photos. We tell you if it is something we can help with.</p></li><li><h3>Check the wall</h3><p>We tap for hollow areas, look for damp and work out what is behind the surface.</p></li><li><h3>Written price</h3><p>What is included, which materials, how many coats, and who sorts scaffolding and waste.</p></li><li><h3>Cover, plaster, clean</h3><p>Floors and fittings are covered first. You get drying and painting advice at the end.</p></li></ol></div></section>
<section class="band dark"><div class="in"><h2>Where we work</h2><p class="lede" style="margin-top:16px">Houses change from town to town, and so does the right plaster. Find yours.</p><ul class="towns">${areas.map(a=>`<li><a href="${u(`areas/${a.slug}/`)}">${a.name}</a></li>`).join('')}</ul></div></section>
${faqBand(homeFaq)}${quote()}`});

// ---------- services
page('services/',{title:'Plastering & Rendering Services',desc:'Every plastering and rendering service we offer in East Sussex: skimming, ceilings, monocouche, silicone, acrylic, sand and cement, lime and repairs.',crumbs:[['Services','services/']],img:1,
 body:(u,root)=>head('skim',[['Services','services/']],u,root,'Plastering and rendering services','From a single ceiling to a full house render. Each page explains what the work involves, when it suits and when it does not.')+`<div class="fin" style="margin:0;height:auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr))">${services.map(s=>`<a style="height:320px" href="${u(`services/${s.slug}/`)}"><img src="${root}img/finish-${s.tex}.webp" alt="" loading="lazy" width="560" height="560"><span><b>${s.name}</b><small>${s.short}</small></span></a>`).join('')}</div>`+quote()});
for(const s of services){const c=[['Services','services/'],[s.name,`services/${s.slug}/`]];
 page(c[1][1],{title:s.title,desc:s.desc,crumbs:c,img:1,faq:s.faq,ld:[{'@type':'Service','@id':`${BASE}/${c[1][1]}#service`,name:s.name,serviceType:s.name,description:s.desc,provider:{'@id':ORG},areaServed:{'@type':'AdministrativeArea',name:'East Sussex'}}],
 body:(u,root)=>head(s.tex,c,u,root,s.h1,s.lede)+`<div class="band"><div class="in two" style="grid-template-columns:${'minmax(0,1.9fr) minmax(0,1fr)'}"><div class="art">${sections(s.body)}</div><aside class="side"><section><h2>Typical jobs</h2>${list(s.jobs)}</section><section><h2>Related</h2>${list([...services.filter(x=>x!==s&&(x.tex===s.tex||['rendering','lime-plastering-and-heritage','plastering-and-skimming'].includes(x.slug))).slice(0,3).map(x=>`<a href="${u(`services/${x.slug}/`)}">${x.name}</a>`),...guides.filter(g=>g.links.includes(s.slug)).slice(0,2).map(g=>`<a href="${u(`guides/${g.slug}/`)}">${g.name}</a>`)])}</section></aside></div></div><div class="putty">${faqBand(s.faq)}</div><section class="band"><div class="in two"><h2>${s.name} near you</h2><p>We cover ${areas.map(a=>`<a href="${u(`areas/${a.slug}/`)}">${a.name}</a>`).join(', ')} and the villages between.</p></div></section>`+quote(s.slug)});}

// ---------- areas
page('areas/',{title:'Areas We Cover in East Sussex',desc:'Plastering and rendering across East Sussex, from Rye and Hastings to Lewes and Brighton. Find your town and what its houses usually need.',crumbs:[['Areas','areas/']],img:1,
 body:(u,root)=>head('lime',[['Areas','areas/']],u,root,'Plasterers covering all of East Sussex','We are based in the Hastings and Bexhill area and work across the county. Choose your town to see what its houses usually need.')+`<section class="band dark"><div class="in"><h2>Choose your town</h2><ul class="towns">${areas.map(a=>`<li><a href="${u(`areas/${a.slug}/`)}">${a.name}</a></li>`).join('')}</ul></div></section>`+quote()});
for(const a of areas){const c=[['Areas','areas/'],[a.name,`areas/${a.slug}/`]],sh=a.name.length>18?'Seaford & Newhaven':a.name.replace(' and ',' & ');
 page(c[1][1],{title:`Plasterers in ${sh} | Plastering & Rendering`,desc:`Plastering, skimming, rendering and lime work in ${a.name}. 20+ years in the trade. See what local houses need and ask for a quote.`,crumbs:c,img:1,faq:a.faq,
 ld:[{'@type':'Service','@id':`${BASE}/${c[1][1]}#service`,name:`Plastering and rendering in ${a.name}`,serviceType:'Plastering and rendering',provider:{'@id':ORG},areaServed:[{'@type':'Place',name:a.name,geo:{'@type':'GeoCoordinates',latitude:a.lat,longitude:a.lng}},...a.also.map(n=>({'@type':'Place',name:n+', East Sussex'}))]}],
 body:(u,root)=>head(sv(a.top[0]).tex,c,u,root,`Plasterers and renderers in ${a.name}`,a.lede)+`<div class="band"><div class="in two" style="grid-template-columns:minmax(0,1.9fr) minmax(0,1fr)"><div class="art">${sections(a.body)}<section><h2>Most useful here</h2>${a.top.map(s=>sv(s)).map(s=>`<p><a href="${u(`services/${s.slug}/`)}"><b>${s.name}</b></a><br>${s.short}.</p>`).join('')}</section></div><aside class="side"><section><h2>Also covering</h2>${list(a.also)}</section><section><h2>Nearby towns</h2>${list(a.near.map(n=>`<a href="${u(`areas/${n}/`)}">${ar(n).name}</a>`))}</section></aside></div></div><div class="putty">${faqBand(a.faq,`Common questions in ${sh.replace('&','and')}`)}</div>`+quote('',a.name.length>18?'':a.name)});}

// ---------- guides
page('guides/',{title:'Plastering & Rendering Guides',desc:'Plain answers on choosing render, lime or gypsum, drying times and what affects cost, written for East Sussex homeowners.',crumbs:[['Guides','guides/']],
 body:u=>`<section class="band"><div class="in two"><div><h1>Plastering and rendering guides</h1></div><div>${guides.map(g=>`<article style="border-top:1px solid var(--line);padding:24px 0"><h2 style="font-size:1.6rem;margin-bottom:10px"><a href="${u(`guides/${g.slug}/`)}">${g.name}</a></h2><p>${g.lede}</p></article>`).join('')}</div></div></section>`+quote()});
for(const g of guides){const c=[['Guides','guides/'],[g.name,`guides/${g.slug}/`]];
 page(c[1][1],{title:g.title,desc:g.desc,crumbs:c,faq:g.faq,ld:[{'@type':'Article',headline:g.name,description:g.desc,datePublished:cfg.updated,dateModified:cfg.updated,author:{'@id':ORG},publisher:{'@id':ORG},image:BASE+'/og.jpg',mainEntityOfPage:`${BASE}/${c[1][1]}`}],
 body:u=>`<article class="band"><div class="in"><h1>${g.name}</h1><p class="lede" style="margin:24px 0 44px;max-width:62ch">${g.lede}</p><div class="scroll" tabindex="0" role="region" aria-label="Comparison table"><table><thead><tr>${g.table.head.map(h=>h?`<th scope="col">${h}</th>`:'<td></td>').join('')}</tr></thead><tbody>${g.table.rows.map(r=>`<tr><th scope="row">${r[0]}</th>${r.slice(1).map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="art">${sections(g.body)}<section><h2>Related services</h2>${g.links.map(s=>`<p><a href="${u(`services/${s}/`)}">${sv(s).name}</a></p>`).join('')}</section></div></div></article><div class="putty">${faqBand(g.faq)}</div>`+quote()});}

// ---------- about, contact, privacy, 404
page('about/',{title:'About Us',desc:'East Sussex Plastering: plasterers and renderers from the Hastings and Bexhill area with more than 20 years in the trade.',crumbs:[['About','about/']],img:1,
 body:(u,root)=>head('lime',[['About','about/']],u,root,'More than 20 years on the trowel','We are plasterers and renderers from the Hastings and Bexhill area, working on homes across East Sussex.')+`<div class="band"><div class="in art">${sections([['Old walls and new ones',['Some plasterers only skim. Some only spray modern render. We do both, and we work in lime, so the advice you get is about your wall and not about the one product we happen to sell.']],['Straight answers',['If a patch will do, we will say so. If something needs a structural engineer, an asbestos test or the conservation officer before a plasterer, we will say that too.']]])}</div></div>`+quote()});
page('contact/',{title:'Get a Quote',desc:'Ask for a plastering or rendering quote anywhere in East Sussex. Tell us your town, the job and rough sizes.',crumbs:[['Contact','contact/']],
 body:()=>`<section class="band" style="padding-block:36px 48px"><div class="in"><h1>Get a plastering or rendering quote</h1></div></section>`+quote()});
page('privacy/',{title:'Privacy',desc:'How East Sussex Plastering uses the details you send through this website.',crumbs:[['Privacy','privacy/']],
 body:()=>`<article class="band"><div class="in art"><h1 style="margin-bottom:28px">Privacy</h1>${sections([['What we collect',['When you ask for a quote we receive the name, phone number, email address, town and job details you type in. We use them only to reply, price and carry out the work.']],['Who sees it',['We do not sell your details or use them for unrelated marketing. Our email and website providers handle the message for us so that it can reach us.']],['How long we keep it',['Enquiries that do not lead to work are deleted once they are no longer needed. Records of completed jobs are kept as long as tax law requires.']],['Cookies and your rights',[`This website sets no tracking cookies. You can ask to see, correct or delete your details at any time${cfg.email?` by emailing ${esc(cfg.email)}`:''}. You can also complain to the Information Commissioner’s Office at ico.org.uk.`]]])}</div></article>`});
page('404.html',{title:'Page not found',desc:'That page does not exist.',noindex:true,body:u=>`<section class="band"><div class="in"><h1>That page has been plastered over</h1><p class="lede" style="margin-top:20px">Try <a href="${u('')}">the home page</a>, <a href="${u('services/')}">services</a> or <a href="${u('areas/')}">areas</a>.</p></div></section>`});

// ---------- files for search engines and AI assistants
const w=(f,t)=>fs.writeFileSync(path.join(OUT,f),t);
w('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(p=>`<url><loc>${p.url}</loc><lastmod>${cfg.updated}</lastmod></url>`).join('\n')}\n</urlset>\n`);
const bots=['Googlebot','Bingbot','Google-Extended','OAI-SearchBot','ChatGPT-User','GPTBot','Claude-SearchBot','Claude-User','ClaudeBot','PerplexityBot','Perplexity-User','Applebot','Applebot-Extended'];
w('robots.txt',LIVE?`# Search engines and AI assistants are welcome\n${bots.map(b=>'User-agent: '+b).join('\n')}\nAllow: /\n\nUser-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`:'# Draft: blocked until the web address, phone and email are set\nUser-agent: *\nDisallow: /\n');
const sec=(h,pre)=>`\n## ${h}\n${pages.filter(p=>p.p.startsWith(pre)&&p.p!==pre).map(p=>`- [${p.title}](${p.url}): ${p.desc}`).join('\n')}\n`;
w('llms.txt',`# ${N}\n\n> Plasterers and renderers based in the Hastings and Bexhill area, covering all of East Sussex, UK. More than 20 years in the trade. Skimming, ceilings, monocouche, silicone, acrylic, sand and cement, and lime for old and listed buildings.\n\n${cfg.phone?`- Phone: ${cfg.phone}\n`:''}${cfg.email?`- Email: ${cfg.email}\n`:''}- Towns: ${areas.map(a=>a.name).join('; ')}\n${sec('Services','services/')}${sec('Areas','areas/')}${sec('Guides','guides/')}\n## Common questions\n${homeFaq.map(([q,a])=>`\n### ${q}\n${a}\n`).join('')}`);
console.log(`${pages.length} pages -> ${OUT}/  ${LIVE?'LIVE: open to Google':'DRAFT: hidden from Google until set: '+missing.join(', ')}`);
