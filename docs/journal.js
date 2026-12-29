'use strict';
const paths={"pause": "M9 5v14M15 5v14", "play": "M7 4v16l13-8z", "quiet": "M3 10v4m4-6v8m5-6v4m5-6v8m4-6v4", "sound": "M3 10v4m4-7v10m5-14v18m5-14v10m4-7v4"};
const icon=(n,w=20)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${n==='dots'?3:n==='pause'?2.5:1.55}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[n]}"/></svg>`
function soundLabel(){
 let el=$('.sound');if(!el)return
 el.setAttribute('aria-pressed',sounding);el.title=sounding?'关闭氛围音乐':'播放氛围音乐'
 el.setAttribute('aria-label',el.title);el.innerHTML=icon(sounding?'sound':'quiet')
}
async function sound(){
 if(!music){
 const ctx=new (window.AudioContext||window.webkitAudioContext)(),master=ctx.createGain();master.connect(ctx.destination);master.gain.value=.0
 let echo=ctx.createDelay(),feedback=ctx.createGain();echo.delayTime.value=.53;feedback.gain.value=.26
 echo.connect(feedback);feedback.connect(echo);echo.connect(master)
 const phrase=[0,7,14,16,19,14,7,9,-3,4,12,16,19,12,7,4,-5,2,7,11,14,7,2,7,-2,5,9,14,17,12,9,5];let n=0
 function note(){
 if(!sounding||document.hidden)return
 let time=ctx.currentTime,step=phrase[n%phrase.length]
 function bell(p,volume,length){
 let osc=ctx.createOscillator(),env=ctx.createGain()
 osc.frequency.value=220*Math.pow(2,p/12);env.gain.setValueAtTime(.0001,time);env.gain.exponentialRampToValueAtTime(volume,time+.09);env.gain.exponentialRampToValueAtTime(.0001,time+length)
 osc.connect(env);env.connect(master);env.connect(echo);osc.start(time);osc.stop(time+length+.05)
 }
 bell(step,.075,3.9);if(n%8===0){bell(step-12,.1,8);bell(step-5,.05,7)}n++
 }
 music={ctx,master,note};setInterval(note,860)
 }
 let {ctx,master,note}=music;sounding=!sounding
 if(sounding){await ctx.resume();note()}
 master.gain.setTargetAtTime(sounding?.52:0,ctx.currentTime,.12)
 soundLabel()
}

const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let music=null, sounding=false;
function landscape(hero){
 const pics=$$('.scape'),titles=$$('.featured a'),pause=$('.pause'),audio=$('.sound');
 const canvas=$('.sky'),g=canvas.getContext('2d');
 let i=0,paused=reduce.matches,seen=true,raf=0,w=0,h=0,clock=0,last=0;
 const motes=Array.from({length:50},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
 const flock=Array.from({length:7},(_,n)=>[n*.022+Math.random()*.009,(n%2?1:-1)*n*.009+Math.random()*.012,.56+Math.random()*.63,Math.random()*5]);
 function paint(){
   g.clearRect(0,0,w,h);
   if(i!==0){
     g.fillStyle=i===1?'#ffffffe6':'#24190fbd';
     for(const [a,b,d,f] of flock){
       const t=(clock*.014+.93)%1, x=w*(t*1.41-.25-a), y=h*((i===1?.175:.33)+b*.45)+6*Math.sin(t*4+f);
       const r=d*Math.max(4,Math.min(w/154,11)),angle=clock*4+f,rise=Math.sin(angle)*.32-.14;
       g.save();g.translate(x,y);g.scale(r,r);g.rotate(-.17+Math.cos(angle*.22)*.12);
       g.beginPath();g.moveTo(-1,rise);g.quadraticCurveTo(-.43,rise-.21,0,0);
       g.quadraticCurveTo(.46,rise-.21,1,rise+.04);g.quadraticCurveTo(.53,rise-.105,.015,.135);
       g.quadraticCurveTo(-.51,rise-.1,-1,rise);g.fill();g.restore();
     }
   }
   if(i===2)return;
   for(const [a,b,d,f] of motes){
     const x=(a+clock*(i?.028:.009)*(d+.3))%1*w,y=h*((i?.64:.37)+(i?.36:.47)*b)+Math.sin(f*10+clock*.65)*13;
     g.fillStyle='rgba(255,244,183,'+Math.max(0,Math.sin(clock*(i?1.3:.84)+f*12))*(i?.85:.58)+')';
     g.beginPath();g.ellipse(x,y,d*(i?2:1)+.45,d*.9+.35,f*6+clock,0,Math.PI*2);g.fill();
   }
 }
 function redraw(){
   const d=Math.min(2,devicePixelRatio);
   w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=w*d;canvas.height=h*d;
   g.setTransform(d,0,0,d,0,0);paint();
 }
 function frame(t){
   if(t-last>33){
     clock+=Math.min(80,t-last)/1000;last=t;paint();
   }
   raf=requestAnimationFrame(frame);
 }
 function run(){
   cancelAnimationFrame(raf);
   if(!paused&&seen&&!document.hidden)raf=requestAnimationFrame(frame);
   pause.title=paused?'继续动效':'暂停动效';
   pause.setAttribute('aria-label',pause.title);pause.innerHTML=icon(paused?'play':'pause');
   hero.classList.toggle('still',paused);
 }
 function change(inc){
   const focused=document.activeElement===titles[i];
   i=(i+inc+pics.length)%pics.length;
   hero.dataset.slide=String(i);
   pics.forEach((img,n)=>{
    img.classList.toggle('current',n===i);
    img.setAttribute('aria-hidden',String(n!==i));
    titles[n].hidden=n!==i;
   });
   $('.count b').textContent=String(i+1).padStart(2,'0');
   $('.count i').style.transform='translateX('+i*100+'%)';
   if(focused)titles[i].focus({preventScroll:true});
   paint();
 }
 $('.next').onclick=()=>change(1);$('.prev').onclick=()=>change(-1);
 pause.onclick=()=>{paused=!paused;run()};
 if(window.AudioContext||window.webkitAudioContext){
   soundLabel();
   audio.onclick=()=>sound().catch(()=>{sounding=false;soundLabel();audio.title='暂时无法播放音乐'});
 }else audio.hidden=true;
 document.addEventListener('visibilitychange',()=>{
   run();
   if(sounding&&music){
     if(document.hidden)music.ctx.suspend();else music.ctx.resume();
   }
 });
 reduce.addEventListener('change',e=>{paused=e.matches;run()});
 new IntersectionObserver(([e])=>{seen=e.isIntersecting;run()}).observe(hero);
 new ResizeObserver(redraw).observe(hero);
 window.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||hero.getBoundingClientRect().bottom<innerHeight*.52)return;
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();change(e.key==='ArrowLeft'?-1:1)}
 });
 let start;
 hero.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||e.target.closest('button,a'))return;
   start=[e.clientX,e.clientY];hero.setPointerCapture(e.pointerId);
 });
 hero.addEventListener('pointerup',e=>{
   if(!start||!e.isPrimary)return;
   const dx=start[0]-e.clientX,dy=start[1]-e.clientY;start=null;
   if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)*1.2)change(Math.sign(dx));
 });
 hero.addEventListener('pointercancel',()=>start=null);
 $$('.round').forEach(m=>{
   m.onpointermove=e=>{
     if(paused||e.pointerType!=='mouse')return;
     const r=m.getBoundingClientRect();
     m.style.translate=(e.clientX-r.left-r.width/2)*.16+'px '+(e.clientY-r.top-r.height/2)*.24+'px';
   };
   m.onpointerleave=()=>m.style.translate='';
 });
 const rows=$$('.story');
 $$('.filters button').forEach((b,n)=>b.onclick=()=>{
   $$('.filters button').forEach(opt=>opt.setAttribute('aria-pressed',String(opt===b)));
   rows.forEach(r=>r.hidden=n!==0&&r.dataset.cat!==b.textContent);
 });
 if(!reduce.matches){
   const observer=new IntersectionObserver(entries=>{
     for(const e of entries)if(e.isIntersecting){
       observer.unobserve(e.target);
       e.target.animate([{opacity:.08,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:620,easing:'ease-out'});
     }
   });
   rows.forEach(r=>observer.observe(r));
 }
 redraw();run();
}
function reader(){
 const progress=$('.progress'), share=$('.share'),signature=$('.signature');
 function drawBar(){progress.style.transform='scaleX('+Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))+')'}
 window.addEventListener('scroll',drawBar,{passive:true});
 new ResizeObserver(drawBar).observe(document.body);drawBar();
 if(signature&&!reduce.matches){
   signature.onpointermove=e=>{const r=signature.getBoundingClientRect();signature.style.setProperty('--px',100*(e.clientX-r.x)/r.width+'%')};
   signature.onpointerleave=()=>signature.style.removeProperty('--px');
 }
 if(share){
   let size=10;
   try{size=Number(localStorage.getItem('lucen-size'))||10}catch{}
   function resize(d){
     size=Math.min(14,Math.max(9,size+d));document.body.style.setProperty('--scale',size/10);
     $('.smaller').disabled=size===9;$('.larger').disabled=size===14;
     if(d)try{localStorage.setItem('lucen-size',String(size))}catch{}
   }
   $('.smaller').onclick=()=>resize(-1);$('.larger').onclick=()=>resize(1);resize(0);
   share.onclick=async()=>{
     const status=$('.actions span'),url=location.href.split('#')[0];
     try{await navigator.clipboard.writeText(url);status.textContent='已复制'}catch{status.textContent=url}
   };
 }
 const dialog=$('.zoom');
 if(dialog&&dialog.showModal){
   $$('.enlarge').forEach(a=>a.onclick=e=>{
     if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
     e.preventDefault();const pic=$('img',a),large=$('img',dialog);
     large.src=pic.src;large.alt=pic.alt;dialog.showModal();
   });
   dialog.onclick=()=>dialog.close();
 }
}
if($('.hero'))landscape($('.hero'));else if($('.readingBar'))reader();
