// Makes the share image and app icons. Needs Playwright.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const S=path.join(__dirname,'..','static'),b=f=>fs.readFileSync(path.join(S,f)).toString('base64');
(async()=>{const br=await chromium.launch(),p=await br.newPage({viewport:{width:1200,height:630}});
await p.setContent(`<style>@font-face{font-family:Y;src:url(data:font/woff2;base64,${b('fonts/young.woff2')})}body{margin:0;width:1200px;height:630px;background:url(data:image/jpeg;base64,${b('img/og-base.jpg')});font-family:Y;color:#1a2322}h1{font:400 70px/1.06 Y;margin:0;padding:120px 0 0 56px;width:530px}p{margin:34px 0 0 56px;font:30px Y}</style><h1>Plastering and rendering across East Sussex</h1><p>East Sussex Plastering</p>`);
await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:S+'/og.jpg',type:'jpeg',quality:84});
for(const[n,s]of[['icon-512',512],['apple-touch-icon',180]]){await p.setViewportSize({width:s,height:s});await p.setContent(`<style>body{margin:0;background:#efc04a}svg{display:block}</style>`+fs.readFileSync(S+'/favicon.svg','utf8').replace('<svg','<svg width="'+s+'"'));await p.screenshot({path:`${S}/${n}.png`})}
await br.close()})();
