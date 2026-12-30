// Builds the whole website into dist/. Run: npm run build   (no installs needed)
//   --out=folder  other output folder     --preview  links end in index.html, for simple file hosts
//   SITE_CONFIG='{"phone":"..."}'  override site.config.json for a test build
import fs from 'node:fs'; import path from 'node:path';
import {services} from './src/services.mjs'; import {areas} from './src/areas.mjs'; import {guides} from './src/guides.mjs'; import {quoteForm} from './src/quote.mjs'; import {steps,sources,serviceSources} from './src/extras.mjs'; import {servicePrices,room,house} from './src/costs.mjs';
const prices=JSON.parse(fs.readFileSync('src/prices.json','utf8'));
const arg=k=>process.argv.find(a=>a.startsWith('--'+k))?.split('=')[1]??process.argv.includes('--'+k);
const OUT=arg('out')||'dist', PREVIEW=arg('preview');
const cfg={...JSON.parse(fs.readFileSync('site.config.json','utf8')),...JSON.parse(process.env.SITE_CONFIG||'{}')};
const missing=['url','phone','email','pricesApproved'].filter(k=>!cfg[k]), LIVE=!missing.length;
const BASE=(cfg.url||'https://web-address-not-set.invalid').replace(/\/+$/,''), N=cfg.name;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const strip=o=>JSON.parse(JSON.stringify(o,(k,v)=>v===''||(Array.isArray(v)&&!v.length)?undefined:v));
const sv=s=>services.find(x=>x.slug===s)||(()=>{throw Error('no service '+s)})(), ar=s=>areas.find(x=>x.slug===s)||(()=>{throw Error('no area '+s)})();
const css=fs.readFileSync('src/style.css','utf8').replace(/\/\*.*?\*\//gs,'').replace(/\n+/g,'');
const tel=cfg.phone.replace(/[^\d+]/g,'').replace(/^0/,'+44');
const ORG=BASE+'/#business', pages=[];
fs.rmSync(OUT,{recursive:true,force:true}); fs.mkdirSync(OUT,{recursive:true});
fs.cpSync('static',OUT,{recursive:true,filter:f=>!f.endsWith('og-base.jpg')}); for(const f of['site.js','quote.js'])fs.copyFileSync('src/'+f,OUT+'/'+f);

const business=strip({'@type':'HomeAndConstructionBusiness','@id':ORG,name:N,url:BASE+'/',telephone:tel,email:cfg.email,image:BASE+'/og.jpg',logo:BASE+'/icon-512.png',
 description:'Plastering, skimming, house rendering and lime work across East Sussex, by plasterers with more than 20 years in the trade.',
 address:{'@type':'PostalAddress',...(cfg.town?{addressLocality:cfg.town}:{}),addressRegion:'East Sussex',...(cfg.postcode?{postalCode:cfg.postcode}:{}),addressCountry:'GB'},...(cfg.openingHours?.length?{openingHoursSpecification:cfg.openingHours.map(h=>({'@type':'OpeningHoursSpecification',dayOfWeek:h.days,opens:h.opens,closes:h.closes}))}:{}),
 areaServed:[{'@type':'AdministrativeArea',name:'East Sussex',sameAs:'https://en.wikipedia.org/wiki/East_Sussex'},...areas.map(a=>({'@type':'Place',name:a.name,geo:{'@type':'GeoCoordinates',latitude:a.lat,longitude:a.lng}}))],
 knowsAbout:services.map(s=>s.name),sameAs:[cfg.googleBusinessProfile,...cfg.socialLinks].filter(Boolean),
 hasOfferCatalog:{'@type':'OfferCatalog',name:'Plastering and rendering services',itemListElement:services.map(s=>({'@type':'Offer',itemOffered:{'@type':'Service',name:s.name,url:`${BASE}/services/${s.slug}/`}}))}});

// The logo mark is drawn in the text colour, so it works on any background
const MARK=id=>fs.readFileSync('static/logo-mark.svg','utf8').trim().replace('<svg ','<svg class="mark" aria-hidden="true" ').replaceAll('#d9f252','currentColor').replace('id="m"',`id="${id}"`).replace('#m)',`#${id})`);
const NAME=N.replace(/ (\S+)$/,' <b>$1</b>');
function page(p,{title,desc,crumbs=[],body,ld=[],faq=[],noindex,inMap=true,img}){
  const depth=p.split('/').filter(Boolean).length, up='../'.repeat(depth)||'./', file=p.endsWith('.html');
  const root=R0=file?'/':up;
  const u=t=>{const[a,h]=t.split('#');return (root+a+(PREVIEW&&(a===''||a.endsWith('/'))?'index.html':''))+(h?'#'+h:'')};
  const url=BASE+'/'+p;
  const graph=[business,{'@type':'WebSite','@id':BASE+'/#site',url:BASE+'/',name:N,publisher:{'@id':ORG},inLanguage:'en-GB'},
   {'@type':'WebPage','@id':url+'#page',url,name:title,description:desc,isPartOf:{'@id':BASE+'/#site'},about:{'@id':ORG},dateModified:cfg.updated,inLanguage:'en-GB'},...ld];
  if(crumbs.length)graph.push({'@type':'BreadcrumbList',itemListElement:[['Home',''],...crumbs].map(([name,h],i)=>({'@type':'ListItem',position:i+1,name,item:BASE+'/'+h}))});
  if(faq.length)graph.push({'@type':'FAQPage','@id':url+'#faq',mainEntity:faq.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))});
  const full=title.length<=36?`${title} | ${N}`:title;
  const main=body(u,root), hasQuote=main.includes('id="quote"');
  const html=`<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title>${PREVIEW&&p===''?`<meta name="claude:search" content="Preview of a plastering and rendering company website. Scrolling plays a film of a brick house being rendered. Visitors compare finishes, get a price guide and read town and service pages.">`:''}
<meta name="description" content="${esc(desc)}">
${!LIVE||noindex?'<meta name="robots" content="noindex">':'<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">'}
${LIVE&&!noindex?`<link rel="canonical" href="${url}">`:''}
<meta property="og:type" content="website"><meta property="og:site_name" content="${N}"><meta property="og:locale" content="en_GB"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${BASE}/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="A newly rendered Sussex house at dusk with the lights on"><meta name="twitter:card" content="summary_large_image">
<meta name="geo.region" content="GB-ESX"><meta name="theme-color" content="#14222d">
<link rel="icon" href="${root}favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${root}apple-touch-icon.png"><link rel="preload" href="${root}fonts/trowel.woff2" as="font" type="font/woff2" crossorigin>
${p===''?`<link rel="preload" as="image" href="${root}film/t/000.webp" media="(max-aspect-ratio:4/5)" fetchpriority="high"><link rel="preload" as="image" href="${root}film/w/000.webp" media="not all and (max-aspect-ratio:4/5)" fetchpriority="high">`:''}
<style>${css.replaceAll('FONTS',root+'fonts')}</style>
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')}</script>
<script>document.documentElement.classList.add('js')</script></head><body${p===''?' class="film-page"':''}>
<a class="skip" href="#main">Skip to content</a>

<header class="top"><div class="in"><a class="brand" href="${u('')}">${MARK('mh')}<span>${NAME}</span></a>
<nav id="nav" aria-label="Main"><a href="${u('services/')}">Services</a><a href="${u('areas/')}">Areas</a><a href="${u('guides/')}">Guides</a><a href="${u('about/')}">About</a></nav>
<a class="btn" href="${cfg.phone?'tel:'+tel:u('contact/')}">${cfg.phone?'Call '+esc(cfg.phone):'Price guide'}</a><button class="menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button></div></header>
<main id="main">${crumbs.length&&!img?`<div style="padding:20px var(--g) 0"><div class="in">${crumbNav(crumbs,u)}</div></div>`:''}${main}</main>
<footer><div class="in">${LIVE?'':`<div class="draft">Draft, hidden from Google. Needs ${missing.map(m=>({url:'web address',phone:'phone number',email:'email',pricesApproved:'your OK on the prices'}[m])).join(', ')}.</div>`}<a class="big" href="${u('')}">${MARK('mf')}<span>${NAME}</span></a><div class="cols"><div><p style="max-width:34ch">Plastering, rendering and lime work across East Sussex, from the Hastings and Bexhill area.</p>${contactLines()}<p><a href="${u('privacy/')}">Privacy</a></p><p style="max-width:34ch;color:#ffffffa6">Photos are stock pictures, not our own jobs. The before pictures are edited to show the change, and the house film is computer-made. Artex photo by TurboForce, <a href="https://commons.wikimedia.org/wiki/File:Asbestos_ceiling.jpg">Wikimedia Commons</a>, <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>, edited.</p></div>
<nav aria-label="Services"><h2>Services</h2><ul>${services.map(s=>`<li><a href="${u(`services/${s.slug}/`)}">${s.name}</a></li>`).join('')}</ul></nav>
<nav aria-label="Areas"><h2>Areas</h2><ul>${areas.map(a=>`<li><a href="${u(`areas/${a.slug}/`)}">${a.name}</a></li>`).join('')}</ul></nav>
<nav aria-label="Guides"><h2>Guides</h2><ul>${guides.map(g=>`<li><a href="${u(`guides/${g.slug}/`)}">${g.name}</a></li>`).join('')}</ul></nav></div></div></footer>
${hasQuote?`<div class="thumb"><a class="btn y" href="#quote">See your price</a>${cfg.phone?`<a class="btn" href="tel:${tel}">Call us</a>`:''}</div>`:''}
<script src="${root}site.js" defer></script><script src="${root}quote.js" defer></script></body></html>`;
  const f=path.join(OUT,file?p:p+'index.html'); fs.mkdirSync(path.dirname(f),{recursive:true}); fs.writeFileSync(f,html.replace(/\n+/g,'\n'));
  if(inMap&&!noindex)pages.push({url,title:full,desc,p});
}
const crumbNav=(c,u)=>`<nav class="crumb" aria-label="Breadcrumb"><a href="${u('')}">Home</a>${c.map(([n,h],i)=>' / '+(i<c.length-1?`<a href="${u(h)}">${n}</a>`:`<span aria-current="page">${n}</span>`)).join('')}</nav>`;
const contactLines=()=>(cfg.phone?`<p><a href="tel:${tel}">${esc(cfg.phone)}</a></p>`:'')+(cfg.email?`<p><a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a></p>`:'');
const faqs=f=>f.map(([q,a])=>`<details><summary><h3>${q}</h3></summary><p>${a}</p></details>`).join('');
const stepList=k=>steps[k]?`<section><h2>${steps[k][0]}</h2><ol class="steps">${steps[k][1].map(x=>`<li>${x}</li>`).join('')}</ol></section>`:'';
const srcList=l=>l?`<section class="src"><h2>Where to check</h2><ul>${l.map(([n,h])=>`<li><a href="${h}" rel="noopener">${n}</a></li>`).join('')}</ul></section>`:'';
const day=new Date(cfg.updated+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const faqBand=(f,h='Common questions')=>`<section class="band"><div class="in two"><h2>${h}</h2><div>${faqs(f)}</div></div></section>`;
const PIC={skim:'A plasterer skimming a wall with a hawk and trowel',ceiling:'An Artex ceiling being skimmed smooth with fresh plaster',silicone:'A modern house with smooth white rendered walls',monocouche:'A white rendered house with crisp square lines',lime:'An old timber-framed house with limewashed walls','sand-cement':'Cement mix on a trowel in front of a cement wall',repair:'A hole in old render where it has come away from the wall',smooth:'Sunlight across a smooth rendered wall',hands:'Fresh plaster on a hawk, ready for the wall',mixing:'A plasterer mixing a bucket of plaster',trowel:'A steel trowel laying plaster on a wall','gable-after':'A rendered house with oak doors','house-after':'A rendered house with oak doors','room-after':'An empty room with smooth white walls',
 hastings:'Hastings Old Town and the sea',rye:'A cobbled street of old houses in Rye',lewes:'Old houses on a street in Lewes',seaford:'A cottage on the chalk cliffs near the Seven Sisters',eastbourne:'Beachy Head and its lighthouse, near Eastbourne',brighton:'The Royal Pavilion in Brighton'};
const dims=k=>{const b=fs.readFileSync(`static/img/${k}.webp`);if(b.toString('latin1',12,16)==='VP8 ')return[b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];throw Error('unexpected webp type '+k)};
const still=(k,root,o='loading="lazy"')=>`<img src="${root}img/${k}.webp" alt="${PIC[k]}" width="${dims(k)[0]}" height="${dims(k)[1]}" ${o}>`;
const head=(t,c,u,root,h1,lede,cta=true)=>`<div class="ph"><div class="txt">${crumbNav(c,u)}<h1>${h1}</h1><p class="lede">${lede}</p>${cta?`<div class="acts"><a class="btn" href="#quote">See your price</a>${cfg.phone?`<a href="tel:${tel}">or call ${esc(cfg.phone)}</a>`:''}</div>`:''}</div><figure>${still(t,root,'fetchpriority="high"')}</figure></div>`;
const sections=b=>b.map(([h,p])=>`<section><h2>${h}</h2>${p.map(x=>`<p>${x}</p>`).join('')}</section>`).join('');
let R0='';
const quote=(job='',town='')=>quoteForm({cfg,esc,prices,job,town,root:R0,contact:[cfg.phone&&`Call <a href="tel:${tel}">${esc(cfg.phone)}</a>`,cfg.email&&`email <a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a>`].filter(Boolean).join(' or ')+(cfg.phone||cfg.email?'.':'')});
const list=(items)=>`<ul>${items.map(i=>`<li>${i}</li>`).join('')}</ul>`;

// ---------- home
const PICK={'plastering-and-skimming':'skim','ceilings-and-artex':'ceiling',rendering:'gable-after','monocouche-render':'monocouche','silicone-and-acrylic-render':'silicone','sand-and-cement-render':'sand-cement','lime-plastering-and-heritage':'lime','render-repairs':'smooth'};
// each card starts as a rough wall, which wipes away to the finished picture when it comes into view
const ROUGH={'plastering-and-skimming':'rough-c','ceilings-and-artex':'artex',rendering:'gable-before','monocouche-render':'rough-b','silicone-and-acrylic-render':'rough-a','sand-and-cement-render':'rough-d','lime-plastering-and-heritage':'rough-c','render-repairs':'repair'};
const card=(s,u,root)=>`<a class="wipe" href="${u(`services/${s.slug}/`)}">${still(PICK[s.slug],root)}<img class="rough" src="${root}img/${ROUGH[s.slug]}.webp" alt="" loading="lazy"><span><b>${s.name}</b><small>${s.short}</small></span></a>`;
// before and after, with a handle to drag
const compare=(k,label,root,words)=>`<section class="ba" style="--x:50%">${still(k+'-after',root)}<img class="was" src="${root}img/${k}-before.webp" alt="" loading="lazy"><i class="bar" aria-hidden="true"><b>&harr;</b></i><input type="range" min="0" max="100" value="50" aria-label="${label}"><em>Before</em><em>After</em><div class="in">${words}</div></section>`;
const homeFaq=[['Which areas do you cover?','All of East Sussex: Hastings, St Leonards, Bexhill, Battle, Rye, Eastbourne, Hailsham, Lewes, Uckfield, Crowborough, Heathfield, Seaford, Newhaven, Peacehaven, and Brighton and Hove, plus the villages between them.'],
 ['What does plastering or rendering cost?',`As a guide, skimming the walls of an average bedroom is ${room('medium','skimWall')}, and silicone render on three walls of a semi is ${house('semi','silicone',['front','back','side'])} including scaffolding. Preparation and access change the price most. The price guide on this page works out a range for your job.`],
 ['Do you work on old and listed houses?','Yes. We plaster and render in lime, which lets old solid walls dry out. Listed buildings may need consent from the council before work starts.'],
 ['Can you render a house near the sea?','Yes. We use beads that will not rust and favour finishes that shed water, such as silicone on modern walls and lime on old ones.'],
 ['Do you take on small jobs?','Tell us what it is. A single ceiling or a patch is easier to fit in when it can go alongside other work nearby.']];
page('',{title:'Plasterers in East Sussex | Plastering & Rendering',desc:'Plasterers and renderers covering all of East Sussex. Skimming, monocouche, silicone, sand and cement, and lime, with 20+ years in the trade.',faq:homeFaq,
body:(u,root)=>`<section class="film" data-w="${root}film/w/" data-t="${root}film/t/" data-nw="${fs.readdirSync('static/film/w').length}" data-nt="${fs.readdirSync('static/film/t').length}"><div class="stage">
<picture><source media="(max-aspect-ratio:4/5)" srcset="${root}film/t/000.webp"><img src="${root}film/w/000.webp" width="1280" height="720" alt="A brick house in Sussex, before rendering" fetchpriority="high"></picture><canvas aria-hidden="true"></canvas>
<div class="beat first" data-in="-1" data-out=".13"><h1>Plastering and rendering across East Sussex</h1><p class="lede">More than 20 years on the tools. Scroll to watch a house get done.</p><div class="acts"><a class="btn y" href="#quote">See your price</a><a href="${u('services/')}">All services</a></div></div>
<div class="beat" data-in=".17" data-out=".33"><h2>First, the wall.</h2><p class="lede">We tap for hollow patches, look for damp and work out what the house is built from.</p></div>
<div class="beat" data-in=".37" data-out=".53"><h2>Then the base.</h2><p class="lede">A solid coat, with mesh where cracks like to start. Nobody sees it. Everything depends on it.</p></div>
<div class="beat" data-in=".57" data-out=".76"><h2>Then the finish.</h2><p class="lede">Silicone, monocouche, sand and cement or lime. Whichever suits your wall.</p></div>
<div class="beat" data-in=".88" data-out="2"><h2>Then you go home to it.</h2><div class="acts"><a class="btn y" href="#quote">See what yours would cost</a></div></div>
<ol class="rail" aria-hidden="true"><li>Brick</li><li>Base coat</li><li>Finish</li><li>Home</li></ol></div></section>
<section class="band amber"><div class="in"><p class="say">We are plasterers from Hastings and Bexhill. We <a href="${u('services/plastering-and-skimming/')}">skim rooms</a>, <a href="${u('services/rendering/')}">render houses</a>, <a href="${u('services/ceilings-and-artex/')}">flatten old Artex</a> and work in <a href="${u('services/lime-plastering-and-heritage/')}">lime</a> on the old places that need it.</p></div></section>
${compare('room','Drag to compare the room before and after plastering',root,`<h2>Rough walls. Smooth walls.</h2><p>If the old plaster is sound, we skim over the top. If it is loose, it comes off first. Either way it ends up ready for paint. <a href="${u('services/plastering-and-skimming/')}">Plastering and skimming</a></p>`)}
<section class="band dark" style="padding-left:0;padding-right:0"><div class="gal-h"><h2>Pick a finish</h2><div class="arr"><button type="button" aria-label="Previous finishes">&larr;</button><button type="button" aria-label="More finishes">&rarr;</button></div></div><div class="gal" tabindex="0" role="region" aria-label="Finishes">${['silicone-and-acrylic-render','lime-plastering-and-heritage','monocouche-render','plastering-and-skimming','sand-and-cement-render','ceilings-and-artex','render-repairs'].map(x=>card(sv(x),u,root)).join('')}</div></section>
${compare('house','Drag to compare the house before and after rendering',root,`<h2>Cracked render, gone</h2><p>Cracked, blown or stained render comes off. A new coat keeps the weather out and changes the whole house. <a href="${u('services/rendering/')}">House rendering</a></p>`)}
${quote()}
<section class="band green"><div class="in"><h2 style="font-size:clamp(1.8rem,2.4vw,2.4rem)">Where we work</h2><ul class="towns" style="margin-top:22px">${areas.map(a=>`<li><a href="${u(`areas/${a.slug}/`)}">${a.name}</a></li>`).join('')}</ul></div></section>
${faqBand(homeFaq)}<section class="band putty"><div class="in"><h2>Before you ring anyone</h2><ul class="reads">${guides.map(g=>`<li><a href="${u(`guides/${g.slug}/`)}">${g.name}</a></li>`).join('')}</ul></div></section>`});

// ---------- services
page('services/',{title:'Plastering & Rendering Services',desc:'Every plastering and rendering service we offer in East Sussex: skimming, ceilings, monocouche, silicone, acrylic, sand and cement, lime and repairs.',crumbs:[['Services','services/']],img:1,
 body:(u,root)=>head('gable-after',[['Services','services/']],u,root,'Plastering and rendering services','From a single ceiling to a full house render. Each page explains what the work involves, when it suits and when it does not.')+`<div class="grid" style="padding-top:14px">${services.map(s=>card(s,u,root)).join('')}</div>`+quote()});
for(const s of services){const c=[['Services','services/'],[s.name,`services/${s.slug}/`]];
 page(c[1][1],{title:s.title,desc:s.desc,crumbs:c,img:1,faq:s.faq,ld:[{'@type':'Service','@id':`${BASE}/${c[1][1]}#service`,name:s.name,serviceType:s.name,description:s.desc,provider:{'@id':ORG},areaServed:{'@type':'AdministrativeArea',name:'East Sussex'}}],
 body:(u,root)=>head(PICK[s.slug]==='smooth'?'repair':PICK[s.slug],c,u,root,s.h1,s.lede)+`<div class="band"><div class="in two" style="grid-template-columns:${'minmax(0,1.9fr) minmax(0,1fr)'}"><div class="art">${sections(s.body)}${stepList(s.slug)}<section><h2>Guide prices</h2><table class="cost"><tbody>${servicePrices[s.slug].map(([n,p])=>`<tr><th scope="row">${n}</th><td>${p}</td></tr>`).join('')}</tbody></table><p>Labour and materials, on sound walls. House prices include scaffolding where it is needed. Your firm price comes after we have seen the job.</p></section>${srcList(serviceSources[s.slug])}</div><aside class="side"><section><h2>Typical jobs</h2>${list(s.jobs)}</section><section><h2>Related</h2>${list([...services.filter(x=>x!==s&&(x.tex===s.tex||['rendering','lime-plastering-and-heritage','plastering-and-skimming'].includes(x.slug))).slice(0,3).map(x=>`<a href="${u(`services/${x.slug}/`)}">${x.name}</a>`),...guides.filter(g=>g.links.includes(s.slug)).slice(0,4).map(g=>`<a href="${u(`guides/${g.slug}/`)}">${g.name}</a>`)])}</section></aside></div></div><div class="putty">${faqBand(s.faq)}</div><section class="band"><div class="in two"><h2>${s.name} near you</h2><p>We cover ${areas.map(a=>`<a href="${u(`areas/${a.slug}/`)}">${a.name}</a>`).join(', ')} and the villages between.</p></div></section>`+quote(s.slug)});}

// ---------- areas
page('areas/',{title:'Areas We Cover in East Sussex',desc:'Plastering and rendering across East Sussex, from Rye and Hastings to Lewes and Brighton. Find your town and what its houses usually need.',crumbs:[['Areas','areas/']],img:1,
 body:(u,root)=>head('hastings',[['Areas','areas/']],u,root,'Plasterers covering all of East Sussex','We are based in the Hastings and Bexhill area and work across the county. Choose your town to see what its houses usually need.')+`<section class="band dark"><div class="in"><h2>Choose your town</h2><ul class="towns">${areas.map(a=>`<li><a href="${u(`areas/${a.slug}/`)}">${a.name}</a></li>`).join('')}</ul></div></section>`+quote()});
for(const a of areas){const c=[['Areas','areas/'],[a.name,`areas/${a.slug}/`]],sh=a.name.length>18?'Seaford & Newhaven':a.name.replace(' and ',' & ');
 page(c[1][1],{title:`Plasterers in ${sh} | Plastering & Rendering`,desc:`Plastering, skimming, rendering and lime work in ${a.name}. 20+ years in the trade. See what local houses need and ask for a quote.`,crumbs:c,img:1,faq:a.faq,
 ld:[{'@type':'Service','@id':`${BASE}/${c[1][1]}#service`,name:`Plastering and rendering in ${a.name}`,serviceType:'Plastering and rendering',provider:{'@id':ORG},areaServed:[{'@type':'Place',name:a.name,geo:{'@type':'GeoCoordinates',latitude:a.lat,longitude:a.lng}},...a.also.map(n=>({'@type':'Place',name:n+', East Sussex'}))]}],
 body:(u,root)=>head({hastings:'hastings',rye:'rye',lewes:'lewes','seaford-newhaven-peacehaven':'seaford',eastbourne:'eastbourne','brighton-and-hove':'brighton','st-leonards-on-sea':'skim',bexhill:'gable-after',battle:'lime',hailsham:'mixing',uckfield:'ceiling',crowborough:'trowel',heathfield:'hands'}[a.slug],c,u,root,`Plasterers and renderers in ${a.name}`,a.lede)+`<div class="band"><div class="in two" style="grid-template-columns:minmax(0,1.9fr) minmax(0,1fr)"><div class="art">${sections(a.body)}<section><h2>Most useful here</h2>${a.top.map(s=>sv(s)).map(s=>`<p><a href="${u(`services/${s.slug}/`)}"><b>${s.name}</b></a><br>${s.short}.</p>`).join('')}</section></div><aside class="side"><section><h2>Also covering</h2>${list(a.also)}</section><section><h2>Nearby towns</h2>${list(a.near.map(n=>`<a href="${u(`areas/${n}/`)}">${ar(n).name}</a>`))}</section><section><h2>Prices and advice</h2>${list(guides.slice(0,2).map(g=>`<a href="${u(`guides/${g.slug}/`)}">${g.name}</a>`))}</section></aside></div></div><div class="putty">${faqBand(a.faq,`Common questions in ${sh.replace('&','and')}`)}</div>`+quote('',a.name.length>18?'':a.name)});}

// ---------- guides
page('guides/',{title:'Plastering & Rendering Guides',desc:'Plain answers on choosing render, lime or gypsum, drying times and what affects cost, written for East Sussex homeowners.',crumbs:[['Guides','guides/']],
 body:u=>`<section class="band"><div class="in two"><div><h1>Plastering and rendering guides</h1></div><div>${guides.map(g=>`<article style="border-top:1px solid var(--line);padding:24px 0"><h2 style="font-size:clamp(2rem,3vw,3rem);margin-bottom:12px"><a href="${u(`guides/${g.slug}/`)}">${g.name}</a></h2><p>${g.lede}</p></article>`).join('')}</div></div></section>`+quote()});
for(const g of guides){const c=[['Guides','guides/'],[g.name,`guides/${g.slug}/`]];
 page(c[1][1],{title:g.title,desc:g.desc,crumbs:c,faq:g.faq,ld:[{'@type':'Article',...(sources[g.slug]?{citation:sources[g.slug].map(x=>x[1])}:{}),headline:g.name,description:g.desc,datePublished:cfg.updated,dateModified:cfg.updated,author:{'@id':ORG},publisher:{'@id':ORG},image:BASE+'/og.jpg',mainEntityOfPage:`${BASE}/${c[1][1]}`}],
 body:u=>`<article class="band guide"><div class="in"><h1>${g.name}</h1><p class="by">By <a href="${u('about/')}">${N}</a>, 20+ years in the trade. Updated <time datetime="${cfg.updated}">${day}</time></p><p class="lede" style="margin:24px 0 44px;max-width:62ch">${g.lede}</p><div class="scroll" tabindex="0" role="region" aria-label="Comparison table"><table><thead><tr>${g.table.head.map(h=>h?`<th scope="col">${h}</th>`:'<td></td>').join('')}</tr></thead><tbody>${g.table.rows.map(r=>`<tr><th scope="row">${r[0]}</th>${r.slice(1).map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="art">${stepList(g.slug)}${sections(g.body)}${srcList(sources[g.slug])}<section><h2>Related services</h2>${g.links.map(s=>`<p><a href="${u(`services/${s}/`)}">${sv(s).name}</a></p>`).join('')}</section></div></div></article><div class="putty">${faqBand(g.faq)}</div>`+quote()});}

// ---------- about, contact, privacy, 404
page('about/',{title:'About Us',desc:'East Sussex Plastering: plasterers and renderers from the Hastings and Bexhill area with more than 20 years in the trade.',crumbs:[['About','about/']],img:1,
 body:(u,root)=>head('hands',[['About','about/']],u,root,'More than 20 years on the trowel','We are plasterers and renderers from the Hastings and Bexhill area, working on homes across East Sussex.')+`<div class="band"><div class="in art">${sections([['Old walls and new ones',['Some plasterers only skim. Some only spray modern render. We do both, and we work in lime, so the advice you get is about your wall and not about the one product we happen to sell.']],['Straight answers',['If a patch will do, we will say so. If something needs a structural engineer, an asbestos test or the conservation officer before a plasterer, we will say that too.']]])}</div></div>`+quote()});
page('contact/',{title:'Plastering & Rendering Price Guide',desc:'See a likely price for plastering or rendering in East Sussex. Pick the job, the size and the finish, watch the price build, then ask for a firm quote.',crumbs:[['Contact','contact/']],
 body:()=>`<section class="band" style="padding-block:36px 48px"><div class="in"><h1>Plastering and rendering price guide</h1></div></section>`+quote()});
page('privacy/',{title:'Privacy',desc:'How East Sussex Plastering uses the details you send through this website.',crumbs:[['Privacy','privacy/']],
 body:()=>`<article class="band"><div class="in art"><h1 style="margin-bottom:28px">Privacy</h1>${sections([['What we collect',['When you ask for a quote we receive the name, phone number, email address, town and job details you type in. We use them only to reply, price and carry out the work.']],['Who sees it',['We do not sell your details or use them for unrelated marketing. Our email and website providers handle the message for us so that it can reach us.']],['How long we keep it',['Enquiries that do not lead to work are deleted once they are no longer needed. Records of completed jobs are kept as long as tax law requires.']],['Cookies and your rights',[`This website sets no tracking cookies. You can ask to see, correct or delete your details at any time${cfg.email?` by emailing ${esc(cfg.email)}`:''}. You can also complain to the Information Commissioner’s Office at ico.org.uk.`]]])}</div></article>`});
page('404.html',{title:'Page not found',desc:'That page does not exist.',noindex:true,body:u=>`<section class="band"><div class="in"><h1>That page has been plastered over</h1><p class="lede" style="margin-top:20px">Try <a href="${u('')}">the home page</a>, <a href="${u('services/')}">services</a> or <a href="${u('areas/')}">areas</a>.</p></div></section>`});

// ---------- files for search engines and AI assistants
const w=(f,t)=>fs.writeFileSync(path.join(OUT,f),t);
// pictures that carry meaning (decorative ones have an empty alt)
const pageImgs=p=>[...new Set([...fs.readFileSync(`${OUT}/${p.p}index.html`,'utf8').matchAll(/<img src="[^"]*img\/([\w-]+\.webp)" alt="[^"]/g)].map(m=>m[1]))];
w('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${pages.map(p=>`<url><loc>${p.url}</loc><lastmod>${cfg.updated}</lastmod>${pageImgs(p).map(i=>`<image:image><image:loc>${BASE}/img/${i}</image:loc></image:image>`).join('')}</url>`).join('\n')}\n</urlset>\n`);
const bots=['Googlebot','Bingbot','Google-Extended','OAI-SearchBot','ChatGPT-User','GPTBot','Claude-SearchBot','Claude-User','ClaudeBot','PerplexityBot','Perplexity-User','Applebot','Applebot-Extended'];
w('robots.txt',LIVE?`# Search engines and AI assistants are welcome\n${bots.map(b=>'User-agent: '+b).join('\n')}\nAllow: /\n\nUser-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`:'# Draft: blocked until the web address, phone and email are set\nUser-agent: *\nDisallow: /\n');
const sec=(h,pre)=>`\n## ${h}\n${pages.filter(p=>p.p.startsWith(pre)&&p.p!==pre).map(p=>`- [${p.title.replace(` | ${N}`,'')}](${p.url}): ${p.desc}`).join('\n')}\n`;
w('llms.txt',`# ${N}\n\n> Plasterers and renderers based in the Hastings and Bexhill area, covering all of East Sussex, UK. More than 20 years in the trade. Skimming, ceilings, monocouche, silicone, acrylic, sand and cement, and lime for old and listed buildings.\n\n${cfg.phone?`- Phone: ${cfg.phone}\n`:''}${cfg.email?`- Email: ${cfg.email}\n`:''}- Towns: ${areas.map(a=>a.name).join('; ')}\n${sec('Services','services/')}${sec('Areas','areas/')}${sec('Guides','guides/')}\n## Guide prices (labour and materials)\n${services.map(s=>`\n### ${s.name}\n${servicePrices[s.slug].map(([n,p])=>`- ${n}: ${p}`).join('\n')}\n`).join('')}\n## Common questions\n${homeFaq.map(([q,a])=>`\n### ${q}\n${a}\n`).join('')}`);
if(LIVE&&cfg.indexNowKey)w(cfg.indexNowKey+'.txt',cfg.indexNowKey);
console.log(`${pages.length} pages -> ${OUT}/  ${LIVE?'LIVE: open to Google':'DRAFT: hidden from Google until set: '+missing.join(', ')}`);
