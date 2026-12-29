// Makes the share image and app icons. Needs Playwright.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const S=path.join(__dirname,'..','static'),b=f=>fs.readFileSync(path.join(S,f)).toString('base64');
(async()=>{const br=await chromium.launch(),p=await br.newPage({viewport:{width:1200,height:630}});
await p.setContent(`<style>@font-face{font-family:Y;font-weight:400 800;font-stretch:75% 100%;src:url(data:font/woff2;base64,${b('fonts/trowel.woff2')})}body{margin:0;width:1200px;height:630px;background:linear-gradient(90deg,#0e1a23e6,#0e1a2399 45%,#0e1a2300 75%),url(data:image/jpeg;base64,${b('img/og-base.jpg')});font-family:Y;color:#fff}h1{font:800 condensed 112px/.88 Y;letter-spacing:-.02em;margin:0;padding:44px 0 0 56px;width:640px}div{display:flex;align-items:center;gap:22px;padding:44px 0 0 56px;font:800 condensed 46px/.88 Y}div svg{height:84px}span{transform:skewX(-9deg)}b{display:block;color:#d9f252;padding-left:.55em}</style><div>${fs.readFileSync(S+"/logo-mark.svg","utf8")}<span>East Sussex <b>Plastering</b></span></div><h1>Plastering and rendering across East Sussex</h1>`);
await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:S+'/og.jpg',type:'jpeg',quality:84});
for(const[n,s]of[['icon-512',512],['apple-touch-icon',180]]){await p.setViewportSize({width:s,height:s});await p.setContent(`<style>body{margin:0;background:#14222d}svg{display:block}</style>`+fs.readFileSync(S+'/favicon.svg','utf8').replace('<svg','<svg width="'+s+'"'));await p.screenshot({path:`${S}/${n}.png`})}
await br.close()})();
