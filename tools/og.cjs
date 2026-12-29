// Makes the share image and app icons. Needs Playwright.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const S=path.join(__dirname,'..','static'),b=f=>fs.readFileSync(path.join(S,f)).toString('base64');
(async()=>{const br=await chromium.launch(),p=await br.newPage({viewport:{width:1200,height:630}});
await p.setContent(`<style>@font-face{font-family:Y;font-weight:400 800;font-stretch:75% 100%;src:url(data:font/woff2;base64,${b('fonts/trowel.woff2')})}body{margin:0;width:1200px;height:630px;background:linear-gradient(90deg,#0a1216e6,#0a121699 45%,#0a121600 75%),url(data:image/jpeg;base64,${b('img/og-base.jpg')});font-family:Y;color:#fff}h1{font:800 condensed 112px/.88 Y;letter-spacing:-.02em;margin:0;padding:86px 0 0 56px;width:640px}p{margin:34px 0 0 58px;font:700 34px Y;color:#ffbe62}</style><h1>Plastering and rendering across East Sussex</h1><p>East Sussex Plastering</p>`);
await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:S+'/og.jpg',type:'jpeg',quality:84});
for(const[n,s]of[['icon-512',512],['apple-touch-icon',180]]){await p.setViewportSize({width:s,height:s});await p.setContent(`<style>body{margin:0;background:#1d4a40}svg{display:block}</style>`+fs.readFileSync(S+'/favicon.svg','utf8').replace('<svg','<svg width="'+s+'"'));await p.screenshot({path:`${S}/${n}.png`})}
await br.close()})();
