// Phone menu
{
  const b=document.querySelector('.menu'),R=document.body,set=o=>{R.classList.toggle('open',o);b.setAttribute('aria-expanded',o);b.textContent=o?'Close':'Menu'};
  b.onclick=()=>set(!R.classList.contains('open'));addEventListener('keydown',e=>{if(e.key==='Escape'&&R.classList.contains('open')){set(false);b.focus()}});
  document.getElementById('nav').onclick=()=>set(false);
}
// Price button that sits under the thumb on phones, out of the way where it isn't needed
{
  const t=document.querySelector('.thumb'),film=document.querySelector('.film');
  if(t){const busy=new Set,q=document.getElementById('quote'),show=()=>t.classList.toggle('up',!busy.size&&scrollY>(film?film.offsetHeight-innerHeight*1.05:innerHeight*.6));
    const o=new IntersectionObserver(E=>{E.forEach(e=>e.isIntersecting?busy.add(e.target):busy.delete(e.target));show()});o.observe(q);o.observe(document.querySelector('footer'));addEventListener('scroll',show,{passive:true})}
}
// Finishes gallery arrows
document.querySelectorAll('.gal').forEach(g=>{
  const[p,n]=g.parentElement.querySelectorAll('.arr button'),go=d=>g.scrollBy({left:d*(g.firstElementChild.offsetWidth+14),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  if(p){p.onclick=()=>go(-1);n.onclick=()=>go(1)}
});
// Rough walls wipe away to finished ones as they come into view
{
  const o=new IntersectionObserver(E=>E.forEach(e=>{if(e.isIntersecting&&[...e.target.querySelectorAll('img')].every(i=>i.complete)){e.target.classList.add('done');o.unobserve(e.target)}}),{threshold:[.3,.45,.6,.8]});
  document.querySelectorAll('.wipe').forEach(c=>{o.observe(c);c.querySelectorAll('img').forEach(i=>i.addEventListener('load',()=>{o.unobserve(c);o.observe(c)}))});
}
// Before and after: slides by itself the first time, then follows the visitor's finger
document.querySelectorAll('.ba').forEach(b=>{
  const r=b.querySelector('input'),set=v=>{b.style.setProperty('--x',v+'%');r.value=v};let mine=false;
  r.addEventListener('input',()=>{mine=true;set(+r.value)});r.addEventListener('pointerdown',()=>mine=true);
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;set(100);
  const stop=innerWidth<761&&b.querySelector('[src*=house]')?72:42; // on phones the house's wall sits to the right
  new IntersectionObserver((E,o)=>{if(!E[0].isIntersecting)return;o.disconnect();let t0;const go=t=>{if(mine)return;t0??=t;const p=Math.min(1,Math.max(0,(t-t0-500)/2200)),e=1-(1-p)**3;set(100-(100-stop)*e);if(p<1)requestAnimationFrame(go)};requestAnimationFrame(go)},{threshold:.55}).observe(b);
});
// The film: scroll position picks the frame
{
  const film=document.querySelector('.film');
  if(film){
    const c=film.querySelector('canvas'),x=c.getContext('2d'),beats=[...film.querySelectorAll('.beat')],rail=[...film.querySelectorAll('.rail li')],tall=matchMedia('(max-aspect-ratio:4/5)');
    const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
    const past=()=>document.body.classList.toggle('past',film.getBoundingClientRect().bottom<90);
    addEventListener('scroll',past,{passive:true});past();
    if(still)document.documentElement.classList.add('still');
    else{
      let F=[],n=0,cur=0,last=-1,run=0;const stops=[0,.12,.45,.80,1];
      const target=()=>{const r=film.getBoundingClientRect();return Math.max(0,Math.min(1,-r.top/(r.height-innerHeight)))};
      const load=()=>{ // rough pass first, then fill in between, so it works before everything has arrived
        const id=++run,dir=tall.matches?film.dataset.t:film.dataset.w;n=+(tall.matches?film.dataset.nt:film.dataset.nw);F=Array(n);last=-1;
        const order=[],seen=new Set;for(const s of[16,8,4,2,1])for(let i=0;i<n;i+=s)if(!seen.has(i)){seen.add(i);order.push(i)}if(!seen.has(n-1))order.splice(1,0,n-1);
        let k=0;const next=()=>{if(id!==run||k>=order.length)return;const i=order[k++],m=new Image;m.onload=()=>{if(id===run){F[i]=m;last=-1;wake()}next()};m.onerror=next;m.src=dir+String(i).padStart(3,'0')+'.webp'};
        for(let i=0;i<5;i++)next();
      };
      const size=()=>{const d=Math.min(devicePixelRatio||1,1.5);c.width=innerWidth*d;c.height=c.clientHeight*d;last=-1};
      // scroll position -> film position, so the picture matches the words on screen
      const K=[[0,0],[.32,.09],[.56,.46],[.80,.82],[1,1]],when=t=>{let i=1;while(i<K.length-1&&t>K[i][0])i++;const[a,b]=K[i-1],[c,d]=K[i];return b+(t-a)/(c-a)*(d-b)};
      const draw=t=>{
        let i=Math.round(when(t)*(n-1)),d=0;while(d<n&&!F[i-d]&&!F[i+d])d++;const j=F[i-d]?i-d:i+d,m=F[j];
        if(m&&j!==last){const k=Math.max(c.width/m.width,c.height/m.height),w=m.width*k,h=m.height*k;x.drawImage(m,(c.width-w)*(tall.matches?.5:.72),(c.height-h)/2,w,h);last=j;c.classList.add('on')}
        for(const b of beats){const a=+b.dataset.in,z=+b.dataset.out,o=Math.max(0,Math.min(1,(t-a)/.035,(z-t)/.035)),y=t<(a+Math.min(z,1))/2?1:-1;b.style.opacity=o;b.style.visibility=o?'visible':'hidden';b.style.transform=`translateY(${(1-o)*46*y}px)`}
        rail.forEach((l,i)=>{const p=Math.max(0,Math.min(1,(t-stops[i])/(stops[i+1]-stops[i])));l.style.setProperty('--p',p);l.classList.toggle('on',p>0&&p<1||(i===3&&p===1))});
      };
      let on=false;const tick=()=>{const t=target();cur+=(t-cur)*.16;if(Math.abs(t-cur)<.0004)cur=t;draw(cur);if(cur!==t)requestAnimationFrame(tick);else on=false};
      const wake=()=>{if(!on){on=true;requestAnimationFrame(tick)}};
      addEventListener('scroll',wake,{passive:true});let w0=innerWidth;addEventListener('resize',()=>{if(innerWidth!==w0||!tall.matches){w0=innerWidth;size()}wake()});tall.addEventListener('change',()=>{size();load();wake()});
      size();wake();if(document.readyState==='complete')load();else addEventListener('load',load);
    }
  }
}
