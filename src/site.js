document.documentElement.classList.add('js');
// Wall picker tabs
{
  const tabs=[...document.querySelectorAll('.tabs button')];
  const show=i=>tabs.forEach((t,k)=>{t.setAttribute('aria-selected',k===i);t.tabIndex=k===i?0:-1;document.getElementById(t.getAttribute('aria-controls')).hidden=k!==i});
  tabs.forEach((t,i)=>{t.onclick=()=>show(i);t.onkeydown=e=>{const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();const n=(i+d+tabs.length)%tabs.length;show(n);tabs[n].focus()}}});
  if(tabs.length)show(0);
}
// Quote form
{
  const f=document.querySelector('form[data-quote]');
  if(f)f.addEventListener('submit',async e=>{
    e.preventDefault();
    const msg=f.querySelector('.msg'),btn=f.querySelector('button'),d=new FormData(f),{endpoint,email}=f.dataset;
    if(d.get('website'))return;
    d.delete('website');
    if(endpoint){
      btn.disabled=true;msg.textContent='Sending…';
      try{const r=await fetch(endpoint,{method:'POST',body:d,headers:{Accept:'application/json'}});if(!r.ok)throw 0;f.reset();msg.textContent='Thanks, your message has been sent. We will be in touch.'}
      catch{msg.textContent='Sorry, that did not send. Please call or email us instead.'}
      btn.disabled=false;
    }else if(email){
      const t=[...d].map(([k,v])=>k+': '+v).join('\n');
      location.href='mailto:'+email+'?subject='+encodeURIComponent('Quote request: '+d.get('Job')+', '+d.get('Town'))+'&body='+encodeURIComponent(t);
      msg.textContent='Your email app should open with the message ready to send. If it does not, email '+email+'.';
    }else msg.textContent='This is a preview, so nothing was sent. Enquiries switch on once contact details are added.';
  });
}
// Plaster-the-wall hero
{
  const hero=document.querySelector('.hero'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(hero){
    const c=hero.querySelector('canvas'),x=c.getContext('2d'),tr=hero.querySelector('.trowel'),btn=hero.querySelector('.hint button');
    const small=matchMedia('(max-width:760px)');
    let W,H,S,pat,img,last=null,auto=0,run=0,ang=0,end=null;
    const size=()=>{
      W=hero.clientWidth;H=hero.clientHeight;S=Math.min(devicePixelRatio||1,1.5);c.width=W*S;c.height=H*S;x.setTransform(S,0,0,S,0,0);
      if(!img?.naturalWidth)return;
      const k=Math.max(W/img.naturalWidth,H/img.naturalHeight),ox=small.matches?(W-img.naturalWidth*k)/2:0;
      pat=x.createPattern(img,'repeat');pat.setTransform(new DOMMatrix().translate(ox,(H-img.naturalHeight*k)/2).scale(k));
    };
    const blade=()=>small.matches?96:170;
    // one trowel pass: a ragged-edged ribbon of plaster, thickness shadow slipped underneath
    const lay=(a,b)=>{
      if(!pat)return;
      const L=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(L/7)),dx=(b.x-a.x)/(L||1),dy=(b.y-a.y)/(L||1),w=blade()/2;
      const p=new Path2D(),e=new Path2D();
      for(let i=0;i<=n;i++){
        const cx=a.x+dx*L*i/n,cy=a.y+dy*L*i/n;
        for(const s of[-1,1]){const r=5+Math.random()*9,o=s*(w-r*.7);e.moveTo(cx-dy*o+r,cy+dx*o);e.arc(cx-dy*o,cy+dx*o,r,0,7)}
      }
      // start from the previous stroke's end edge, so curves leave no slits
      const q=w-6,k=end&&end.x===a.x&&end.y===a.y&&end.dx*dx+end.dy*dy>0?end:{dx,dy},A=[a.x-k.dy*q-k.dx*4,a.y+k.dx*q-k.dy*4],B=[b.x-dy*q,b.y+dx*q],C=[b.x+dy*q,b.y-dx*q],D=[a.x+k.dy*q-k.dx*4,a.y-k.dx*q-k.dy*4];
      for(const t of[[A,B,C],[A,C,D],[A,B,D],[B,C,D]]){const s=(t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[1][1]-t[0][1])*(t[2][0]-t[0][0]);if(s<0)t.reverse();p.moveTo(...t[0]);p.lineTo(...t[1]);p.lineTo(...t[2]);p.closePath()}
      end={x:b.x,y:b.y,dx,dy};
      x.globalCompositeOperation='source-over';x.fillStyle=pat;x.fill(p);x.fill(e);
      x.globalCompositeOperation='destination-over';x.fillStyle='rgba(20,10,5,.42)';x.save();x.translate(5,7);x.fill(p);x.fill(e);x.restore();
      x.globalCompositeOperation='source-over';
    };
    const hold=(p,dx,dy)=>{const t=Math.atan2(dy,dx)*57.3;let d=((t-ang+540)%360)-180;if(Math.abs(d)>90)d-=Math.sign(d)*180;ang+=d*.3;const w=small.matches?130:210,h=w*120/210; // svg has no offsetWidth

      tr.style.transform=`translate(${p.x-w/2}px,${p.y-h/2}px) rotate(${ang+90}deg)`;tr.style.opacity=1};
    const at=e=>{const r=hero.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
    const move=e=>{
      const p=at(e);if(e.target!==c||(e.pointerType!=='mouse'&&!last)){last=null;tr.style.opacity=0;return}
      auto=0;if(last){const dx=p.x-last.x,dy=p.y-last.y;if(Math.hypot(dx,dy)<3)return;lay(last,p);hold(p,dx,dy)}last=p};
    // opening sweep across the bare brick
    const play=()=>{
      const m=small.matches,P=m?[[-.1,.67],[.55,.64],[1.1,.67],[1.15,.77],[.5,.765],[.1,.80]]:[[.58,.12],[.78,.07],[1.04,.10],[1.08,.27],[.84,.245],[.645,.31],[.655,.47],[.80,.50]];
      const at=t=>{const k=Math.min(P.length-2,Math.floor(t)),u=t-k,g=i=>P[Math.max(0,Math.min(P.length-1,i))],[a,b,d,e]=[g(k-1),g(k),g(k+1),g(k+2)],f=j=>.5*(2*b[j]+(d[j]-a[j])*u+(2*a[j]-5*b[j]+4*d[j]-e[j])*u*u+(3*b[j]-a[j]-3*d[j]+e[j])*u**3);return{x:f(0)*W,y:f(1)*H}};
      const id=++run;auto=1;let t0,prev=at(0);const T=3400,lastP=P.length-1;
      const step=t=>{if(!auto||id!==run)return;t0??=t;const u=Math.min(1,(t-t0)/T),e=u<.5?2*u*u:1-(-2*u+2)**2/2,p=at(Math.min(lastP-1e-4,e*lastP));
        if(Math.hypot(p.x-prev.x,p.y-prev.y)>1){lay(prev,p);hold(p,p.x-prev.x,p.y-prev.y);prev=p}
        if(u<1)requestAnimationFrame(step);else{auto=0;setTimeout(()=>{if(!last&&id===run)tr.style.opacity=0},900)}};
      requestAnimationFrame(step);
    };
    const load=()=>{img=new Image();img.onload=()=>{size();if(!still)setTimeout(play,250)};img.src=small.matches?c.dataset.m:c.dataset.d};
    hero.addEventListener('pointermove',move);hero.addEventListener('pointerdown',e=>{if(e.target===c){last=at(e);auto=0}});
    for(const n of['pointerup','pointercancel'])hero.addEventListener(n,e=>{if(e.pointerType!=='mouse'){last=null;tr.style.opacity=0}});
    hero.addEventListener('pointerleave',()=>{last=null;tr.style.opacity=0});
    btn.onclick=()=>{run++;auto=0;last=null;x.clearRect(0,0,W,H);tr.style.opacity=0};
    small.addEventListener('change',load);
    let w0=innerWidth;addEventListener('resize',()=>{if(innerWidth!==w0){w0=innerWidth;auto=0;size()}});
    if(document.readyState==='complete')load();else addEventListener('load',load);
  }
}
