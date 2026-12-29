// Price ranges in words, worked out from prices.json the same way the price guide does, so the two always agree.
import fs from 'node:fs';
const P=JSON.parse(fs.readFileSync(new URL('./prices.json',import.meta.url),'utf8')),R=P.perM2;
const rnd=n=>{const s=n<1000?10:n<5000?50:100;return Math.round(n/s)*s},gbp=n=>'£'+rnd(n).toLocaleString('en-GB');
const sum=l=>{let lo=0,hi=0;for(const[r,q]of l){lo+=r[0]*q;hi+=r[1]*q}if(lo<P.minimumJob[0]){lo=P.minimumJob[0];hi=Math.max(hi,P.minimumJob[1])}return `${gbp(lo)} to ${gbp(hi)}`};
export const m2=k=>`£${R[k][0]} to £${R[k][1]}`;
export const room=(size,walls,ceiling)=>sum([...(walls?[[R[walls],P.rooms[size].walls]]:[]),...(ceiling?[[R[ceiling],P.rooms[size].ceiling]]:[])]);
export const house=(type,finish,walls,strip)=>{const h=P.houses[type],m=walls.reduce((n,w)=>n+h[w],0);return sum([[R[finish],m],...(strip?[[R.stripOutside,m]]:[]),...(h.tall?[[P.scaffoldPerWall,walls.length]]:[])])};
export const repair=s=>`${gbp(P.repair[s][0])} to ${gbp(P.repair[s][1])}`;
export const size=(k,w)=>k==='room'?P.rooms[w]:P.houses[w];
const all=['front','back','side','side'],three=['front','back','side'],two=['front','back'];
// the short price table on each service page
export const servicePrices={
 'plastering-and-skimming':[['Skim walls, average bedroom',room('medium','skimWall')],['Skim walls and ceiling, average bedroom',room('medium','skimWall','skimCeiling')],['Board and skim walls, average bedroom',room('medium','board')],['Skimming, per square metre',m2('skimWall')]],
 'ceilings-and-artex':[['Skim a plain bedroom ceiling',room('medium',0,'skimCeiling')],['Skim an Artex ceiling, average bedroom',room('medium',0,'artexCeiling')],['Skim an Artex ceiling, large room',room('large',0,'artexCeiling')],['Board and skim a ceiling, large room',room('large',0,'board')]],
 'rendering':[['Front of a terrace, monocouche',house('terrace','monocouche',['front'])],['Bungalow, all round, monocouche',house('bungalow','monocouche',all)],['Semi, three walls, silicone',house('semi','silicone',three)],['Detached house, all round, silicone',house('detached','silicone',all)]],
 'monocouche-render':[['Per square metre',m2('monocouche')],['Small extension, three walls',house('extension','monocouche',three)],['Semi, three walls',house('semi','monocouche',three)],['Detached house, all round',house('detached','monocouche',all)]],
 'silicone-and-acrylic-render':[['Per square metre',m2('silicone')],['Front of a terrace',house('terrace','silicone',['front'])],['Semi, three walls',house('semi','silicone',three)],['Detached house, all round',house('detached','silicone',all)]],
 'sand-and-cement-render':[['Per square metre, before painting',m2('sandCement')],['Garden wall, one side',house('garden','sandCement',['front'])],['Small extension, three walls',house('extension','sandCement',three)],['Semi, three walls',house('semi','sandCement',three)]],
 'lime-plastering-and-heritage':[['Lime plaster inside, per square metre',m2('limeInside')],['Lime render outside, per square metre',m2('limeOutside')],['Lime plaster walls, average bedroom',room('medium','limeInside')],['Lime render, front of a terrace',house('terrace','limeOutside',['front'])]],
 'render-repairs':[['Small patch',repair('small')],['Medium repair',repair('medium')],['Large repair',repair('large')],['Taking off old render, per square metre',m2('stripOutside')]]};
