// Tells Bing and other IndexNow search engines about every page. Run after each upload to the live site: npm run tell-bing
// The key in site.config.json is meant to be public: it only proves the site and the message have the same owner.
import fs from 'node:fs';
const c=JSON.parse(fs.readFileSync('site.config.json','utf8'));if(!c.url||!c.indexNowKey){console.log('Set url and indexNowKey in site.config.json first');process.exit(1)}
const base=c.url.replace(/\/+$/,''),urls=[...fs.readFileSync('dist/sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
if(!urls.every(u=>u.startsWith(base))){console.log('dist/ was built for another address. Run npm run build first');process.exit(1)}
const r=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'content-type':'application/json; charset=utf-8'},body:JSON.stringify({host:new URL(base).host,key:c.indexNowKey,keyLocation:`${base}/${c.indexNowKey}.txt`,urlList:urls})});
console.log(r.ok?`Sent ${urls.length} pages`:`Refused: ${r.status} ${await r.text()}`);process.exit(r.ok?0:1);
