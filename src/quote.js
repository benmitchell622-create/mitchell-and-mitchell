// Step-by-step price guide. Prices come from src/prices.json.
{
  const f=document.querySelector('form[data-quote]');
  if(f){
    const P=JSON.parse(f.querySelector('.rates').textContent),$=s=>f.querySelector(s),$$=s=>[...f.querySelectorAll(s)];
    const steps=$$('.step'),prog=$$('.prog li'),back=$('.back'),next=$('.next'),send=$('.send'),msg=$('.msg'),amt=$('.amt'),lines=$('.lines');
    const on=n=>$$(`[name="${n}"]:checked`).filter(e=>!e.matches(':disabled')).map(e=>e.dataset.k||e.value),one=n=>on(n)[0];
    let cur=0,shown=[0,0],raf,range=null;
    f.noValidate=true;f.classList.add('live');$('.price').hidden=false;
    // which questions apply to the job picked
    const apply=()=>{
      const j=one('Job'),t=new Set([j]);
      if(j==='lime')t.add($('[name=Where]:checked').dataset.k==='out'?'house':'rooms');
      if(j==='render')t.add('house');
      if(['skim','ceiling','board'].includes(j))t.add('rooms');
      if(t.has('rooms')&&j!=='ceiling')t.add('surfaces');
      if(j&&j!=='repair'&&j!=='board')t.add('condition');
      $$('[data-for]').forEach(e=>{const yes=e.dataset.for.split(',').some(x=>t.has(x));e.hidden=!yes;if('disabled'in e)e.disabled=!yes});
      const b=P.houses[one('Building')],kind=one('Building');
      $$('[name=Walls]').forEach(e=>{const s=e.dataset.k.startsWith('side'),off=!b||(s&&!b.side)||(kind==='semi'&&e.dataset.k==='side2');e.closest('label').hidden=off;if(off)e.checked=false});
      const sideL=$('[data-k=side1]').closest('label').querySelector('b');sideL.textContent=kind==='semi'?'Side':'Left side';
      f.dataset.kind=kind||'';
      f.style.setProperty('--col',one('Colour')||'#f3f1ea');
      $('.age').hidden=one('Age')!=='Before 1919'||j==='lime';
      return t;
    };
    const price=t=>{
      const j=one('Job'),L=[],R=P.perM2,add=(n,r,q=1)=>q&&L.push([n,r[0]*q,r[1]*q]);
      if(!j)return L;
      if(j==='repair'){add(one('Where')==='out'?'Outside repair':'Inside repair',P.repair[one('Damage')]);return L}
      const cond=one('Condition');
      if(t.has('rooms')){
        let w=0,c=0,n=0;$$('[data-room]').forEach(e=>{const k=Math.max(0,Math.min(12,parseInt(e.value)||0));n+=k;w+=k*P.rooms[e.dataset.room].walls;c+=k*P.rooms[e.dataset.room].ceiling});
        if(!n)return L;
        const s=j==='ceiling'?['ceiling']:on('Surfaces');if(!s.includes('walls'))w=0;if(!s.includes('ceiling'))c=0;
        const art=j==='ceiling'&&one('Artex')!=='no';
        add(j==='board'?'Board and skim walls':j==='lime'?'Lime plaster walls':'Skim walls',j==='board'?R.board:j==='lime'?R.limeInside:R.skimWall,w);
        add(j==='board'?'Board and skim ceilings':j==='lime'?'Lime plaster ceilings':art?'Skim textured ceilings':'Skim ceilings',j==='board'?R.board:j==='lime'?R.limeInside:art?R.artexCeiling:R.skimCeiling,c);
        if(j!=='board'){if(cond==='bad')add('Take off loose plaster',R.stripInside,w+c);if(cond==='some')add('Allowance for loose plaster',[0,R.stripInside[1]],(w+c)/2)}
      }else{
        const b=P.houses[one('Building')],ws=on('Walls');let m=0;ws.forEach(k=>m+=b[k.startsWith('side')?'side':k]);if(!m)return L;
        const fin=j==='lime'?'lime':one('Finish'),r=fin==='lime'?R.limeOutside:fin==='any'?[R.sandCement[0],R.silicone[1]]:R[fin];
        add({lime:'Lime render',any:'Render, finish to be chosen',silicone:'Silicone render',monocouche:'Monocouche render',sandCement:'Sand and cement render'}[fin]+`, about ${m}m²`,r,m);
        if(cond==='bad')add('Take off old render',R.stripOutside,m);if(cond==='some')add('Allowance for loose render',[0,R.stripOutside[1]],m/2);
        if(b.tall)add('Scaffolding',P.scaffoldPerWall,ws.length);
      }
      const lo=L.reduce((a,x)=>a+x[1],0),hi=L.reduce((a,x)=>a+x[2],0);
      if(L.length&&lo<P.minimumJob[0])L.push(['Small job minimum',P.minimumJob[0]-lo,Math.max(0,P.minimumJob[1]-hi)]);
      return L;
    };
    const rnd=n=>{const s=n<1000?10:n<5000?50:100;return Math.round(n/s)*s},gbp=n=>'£'+rnd(n).toLocaleString('en-GB'),span=(a,b)=>rnd(a)===rnd(b)?gbp(a):a<1?'up to '+gbp(b):gbp(a)+' to '+gbp(b);
    const draw=()=>{
      const L=price(apply()),to=[1,2].map(i=>L.reduce((a,x)=>a+x[i],0));
      range=L.length?span(...to):null;
      lines.replaceChildren(...L.map(([n,a,b])=>{const li=document.createElement('li'),s=document.createElement('span'),v=document.createElement('span');s.textContent=n;v.textContent=span(a,b);li.append(s,v);return li}));
      cancelAnimationFrame(raf);
      if(!L.length){shown=[0,0];amt.textContent=one('Job')?'Add the size to see a price':'Pick a job to start';return}
      if(matchMedia('(prefers-reduced-motion:reduce)').matches||!shown[1]){shown=to;amt.textContent=range;return}
      const from=shown,t0=performance.now();amt.setAttribute('aria-busy','true');
      const tick=t=>{const u=Math.max(0,Math.min(1,(t-t0)/450)),e=1-(1-u)**3;shown=from.map((x,i)=>x+(to[i]-x)*e);amt.textContent=u<1?gbp(shown[0])+' to '+gbp(shown[1]):range;if(u<1)raf=requestAnimationFrame(tick);else amt.removeAttribute('aria-busy')};
      raf=requestAnimationFrame(tick);
    };
    const go=(n,focus=true)=>{
      cur=n;steps.forEach((s,i)=>s.hidden=i!==n);prog.forEach((p,i)=>{p.className=i<n?'done':'';i===n?p.setAttribute('aria-current','step'):p.removeAttribute('aria-current')});
      back.hidden=!n;next.hidden=n===4;send.hidden=n!==4;msg.textContent='';
      if(focus){steps[n].querySelector('h3').focus({preventScroll:true});const y=f.getBoundingClientRect().top;if(y<60||y>innerHeight*.6)f.scrollIntoView({block:'start'})}
    };
    const fwd=()=>{
      if(!cur&&!one('Job'))return msg.textContent='Pick the closest match to carry on.';
      if(cur===1&&!range)return msg.textContent=$('[data-room]').matches(':disabled')?'Tap at least one wall.':on('Surfaces').length||one('Job')==='ceiling'?'Add at least one room.':'Choose walls, ceiling or both.';
      go(cur+1);
    };
    next.onclick=fwd;back.onclick=()=>go(cur-1);
    f.addEventListener('input',()=>{msg.textContent='';draw()});
    f.addEventListener('click',e=>{const b=e.target.closest('[data-add]');if(!b)return;const i=b.parentElement.querySelector('input');i.value=Math.max(0,Math.min(12,(parseInt(i.value)||0)+ +b.dataset.add));msg.textContent='';draw()});
    f.addEventListener('submit',async e=>{
      e.preventDefault();
      if(cur<4)return fwd();
      const bad=steps[4].querySelector(':invalid');if(bad)return bad.reportValidity();
      const d=new FormData(f),{endpoint,email}=f.dataset;if(d.get('website'))return;d.delete('website');
      $$('[data-room]').forEach(i=>{if(!(parseInt(i.value)>0))d.delete(i.name)});
      const out=new FormData();for(const k of new Set(d.keys())){const v=d.getAll(k).filter(Boolean).join(', ');if(v)out.set(k,v)}
      if(range)out.set('Price guide shown',range);
      if(endpoint){
        send.disabled=true;msg.textContent='Sending…';
        try{const r=await fetch(endpoint,{method:'POST',body:out,headers:{Accept:'application/json'}});if(!r.ok)throw 0;msg.textContent='Thanks, your request has been sent. We will be in touch.'}
        catch{msg.textContent='Sorry, that did not send. Please call or email us instead.'}
        send.disabled=false;
      }else if(email){
        location.href='mailto:'+email+'?subject='+encodeURIComponent('Quote request: '+out.get('Job')+', '+out.get('Town'))+'&body='+encodeURIComponent([...out].map(([k,v])=>k+': '+v).join('\n'));
        msg.textContent='Your email app should open with everything filled in. If it does not, email '+email+'.';
      }else msg.textContent='This is a preview, so nothing was sent. Enquiries switch on once contact details are added.';
    });
    addEventListener('pageshow',draw);draw();go(0,false);
  }
}
