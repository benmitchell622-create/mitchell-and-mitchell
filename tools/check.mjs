// Checks a built site for SEO and link mistakes. Run: npm run check   (or: node tools/check.mjs otherfolder)
import fs from 'node:fs'; import path from 'node:path';
const D=process.argv[2]||'dist', bad=[], T=new Map(), X=new Map(), files=fs.readdirSync(D,{recursive:true}).filter(f=>f.endsWith('.html'));
const text=h=>h.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g,'').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ');
const linked=new Set(['index.html']); let links=0;
for(const f of files){const h=fs.readFileSync(path.join(D,f),'utf8'),e=m=>bad.push(f+': '+m), one=r=>h.match(r)?.[1]?.replace(/&amp;/g,'&');
 const t=one(/<title>(.*?)<\/title>/),d=one(/name="description" content="(.*?)"/);
 if(!t||t.length>62)e('title length '+t?.length+' '+t); if(f!=='404.html'&&(!d||d.length<60||d.length>160))e('description length '+d?.length);
 for(const[m,v,n]of[[T,t,'title'],[X,d,'description']]){if(m.has(v))e('duplicate '+n+' with '+m.get(v));m.set(v,f)}
 if((h.match(/<h1/g)||[]).length!==1)e('needs exactly one h1');
 if(/undefined|NaN|\[object/.test(text(h)))e('broken text');
 for(const m of h.matchAll(/<img (?![^>]*alt=)/g))e('image without alt');
 const ld=JSON.parse(one(/ld\+json">([\s\S]*?)<\/script>/)), g=ld['@graph'], vis=text(h);
 // business details, same rules as github.com/nmajor/local-business-schema-kit
 const b=g.find(x=>x.areaServed&&x.address);
 if(!b)e('no business details in structured data'); else{
  for(const[k,v]of[['name',b.name],['town',b.address.addressLocality],['region',b.address.addressRegion]])if(!v?.trim())e('business '+k+' missing');
  for(const v of[b.url,b.logo,b.image,b.sameAs].flat().map(v=>v?.url||v).filter(Boolean))if(!/^https?:\/\/./.test(v))e('business link is not a full web address: '+v);
  for(const o of b.openingHoursSpecification||[]){if(![o.opens,o.closes].every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)))e('opening hours must look like 08:00');
   if(!o.dayOfWeek?.length||![o.dayOfWeek].flat().every(d=>/^(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day$/.test(d)))e('opening hours need full day names')}}
 for(const q of g.find(x=>x['@type']==='FAQPage')?.mainEntity||[])if(!vis.includes(q.name)||!vis.includes(q.acceptedAnswer.text))e('FAQ data not visible on page: '+q.name);
 for(const m of h.matchAll(/(?:href|src|srcset|data-[dm])="([^"]+)"|url\(([^)]+)\)/g)){const r=m[1]||m[2];if(/^(https?:|mailto:|tel:)/.test(r)||(m[2]&&r[0]==='#'))continue; // url(#x) is a drawing pattern, not a link
  links++;
  let[p,a]=r.split('#');let to=p===''?f:p.startsWith('/')?p.slice(1):path.join(path.dirname(f),p);if(p&&(p.endsWith('/')||to===''||to==='.'))to=path.join(to,'index.html');
  if(!fs.existsSync(path.join(D,to))){e('dead link '+r);continue}linked.add(to);
  if(a&&!fs.readFileSync(path.join(D,to),'utf8').includes(`id="${a}"`))e('missing #'+a)}}
for(const f of files)if(!linked.has(f)&&f!=='404.html')bad.push(f+': nothing links to it');
const map=[...fs.readFileSync(D+'/sitemap.xml','utf8').matchAll(/<loc>https?:\/\/[^/]+\/(.*?)<\/loc>/g)].map(m=>m[1]+'index.html');
for(const f of files)if(f!=='404.html'&&!map.includes(f))bad.push(f+': not in sitemap'); for(const m of map)if(!files.includes(m))bad.push('sitemap has missing page '+m);
// area pages must not be copies of each other
const areas=files.filter(f=>/^areas\/.+\/index/.test(f)).map(f=>[f,new Set((fs.readFileSync(path.join(D,f),'utf8').match(/<main[\s\S]*?id="quote"/)[0].replace(/<[^>]+>/g,' ').toLowerCase().match(/[a-z’]+/g)).map((w,i,a)=>a.slice(i,i+4).join(' ')))]);
let worst=0;for(const[a,A]of areas)for(const[b,B]of areas)if(a<b){const s=[...A].filter(x=>B.has(x)).length/Math.min(A.size,B.size);worst=Math.max(worst,s);if(s>.35)bad.push(`${a} and ${b} too similar (${(s*100).toFixed()}%)`)}
console.log(`${files.length} pages, ${links} links checked, most similar pair of area pages: ${(worst*100).toFixed()}% shared wording`);
if(bad.length){console.log(bad.join('\n'));process.exit(1)}console.log('All checks passed');
