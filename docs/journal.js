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


/* Article index, reading preferences and image viewer. */
const rootEl=document.documentElement;
let hideMessage;
function notice(message){
 const node=$('#toast');clearTimeout(hideMessage);
 node.textContent=message;node.classList.add('show');
 hideMessage=setTimeout(()=>node.classList.remove('show'),2300);
}
function getPref(name,fallback=''){
 try{return localStorage.getItem('lm-'+name)??fallback}catch{return fallback}
}
function setPref(name,value){
 try{localStorage.setItem('lm-'+name,value);return true}catch{return false}
}
async function copyText(value,message='已复制'){
 try{await navigator.clipboard.writeText(value);notice(message)}
 catch{
   const tmp=document.createElement('textarea');tmp.value=value;
   tmp.style.cssText='position:fixed;left:-999px;top:0;opacity:0';
   const focused=document.activeElement;
   document.body.append(tmp);tmp.focus();tmp.select();
   let ok=false;try{ok=document.execCommand('copy')}catch{}
   tmp.remove();focused?.focus({preventScroll:true});
   if(ok)notice(message);else window.prompt('请手动复制',value);
 }
}
function activateTheme(){
 const b=$('.theme');
 if(!b)return;
 const update=()=>{
  const dark=rootEl.dataset.theme==='dark';
  b.title=dark?'切换到浅色':'切换到深色';b.setAttribute('aria-label',b.title);
  $('meta[name="theme-color"]').content=dark?'#132126':'#faf9f5';
 };
 b.onclick=()=>{rootEl.dataset.theme=rootEl.dataset.theme==='dark'?'light':'dark';setPref('theme',rootEl.dataset.theme);update()};
 update();
}
function justChanged(el){
 if(!reduce.matches) el.animate([{opacity:.45,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:460,easing:'cubic-bezier(.15,.8,.3,1)'});
}
function swipe(el,handler){
 let from=null;
 el.addEventListener('touchstart',e=>{
  const t=e.touches[0];from=e.touches.length===1?[t.clientX,t.clientY]:null;
 },{passive:true});
 el.addEventListener('touchend',e=>{
   if(!from)return;
   const t=e.changedTouches[0],d=from[0]-t.clientX,y=from[1]-t.clientY;from=null;
   if(Math.abs(d)>36&&Math.abs(d)>Math.abs(y)*1.5){
     if(e.cancelable)e.preventDefault();handler(Math.sign(d));
   }
 },{passive:false});
 el.addEventListener('touchcancel',()=>from=null);
}
let saved=new Set(), refreshIndex=()=>{};
function readSaved(){
 try{const ids=JSON.parse(getPref('saved','[]'));if(Array.isArray(ids))saved=new Set(ids.filter(x=>typeof x==='string'))}catch{}
}
function paintSaved(){
 $$('[data-bookmark]').forEach(b=>{
   const on=saved.has(b.dataset.bookmark);
   b.setAttribute('aria-pressed',String(on));
   b.title=on?'移出收藏':'收藏文章';
   const title=b.getAttribute('aria-label').split('《')[1];
   b.setAttribute('aria-label',(on?'取消收藏':'收藏')+(title?'《'+title:''));
 });
 if($('.onlySaved span'))$('.onlySaved span').textContent=String($$('.entry').filter(e=>saved.has(e.dataset.key)).length);
}
function bindSaved(){
 readSaved();paintSaved();
 $$('[data-bookmark]').forEach(b=>b.onclick=()=>{
   const key=b.dataset.bookmark;
   const before=saved.has(key);if(before)saved.delete(key);else saved.add(key);
   const stored=setPref('saved',JSON.stringify([...saved]));
   paintSaved();refreshIndex(false);
   notice(before?'已移出收藏':stored?'已收藏到这台设备':'仅在本次浏览中收藏');
 });
 addEventListener('storage',e=>{if(e.key==='lm-saved'||!e.key){readSaved();paintSaved();refreshIndex(false)}});
 addEventListener('pageshow',e=>{if(e.persisted){readSaved();paintSaved();refreshIndex(false)}});
}
function journalIndex(){
 const buttons=$$('[data-topic]'),entries=$$('.entry'),input=$('.searchBox input'),layout=$('.layoutToggle'),only=$('.onlySaved'),noticeBar=$('.hits');
 let topic=buttons.find(el=>el.dataset.topic===location.hash.slice(1))?.dataset.topic||'all';
 let favorites=false;
 input.value=new URL(location.href).searchParams.get('q')?.slice(0,120)||'';
 function layoutMode(list){
   $('.entries').classList.toggle('rowsMode',list);
   layout.title=list?'切换为网格':'切换为列表';layout.setAttribute('aria-label',layout.title);
   layout.setAttribute('aria-pressed',String(list));
 }
 layoutMode(getPref('layout')==='rows');
 layout.onclick=()=>{
   const list=!$('.entries').classList.contains('rowsMode');
   layoutMode(list);setPref('layout',list?'rows':'grid');justChanged($('.entries'));
 };
 function apply(persist=true){
   let found=0;
   const words=input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
   buttons.forEach(a=>a.dataset.topic===topic?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
   only.setAttribute('aria-pressed',String(favorites));
   entries.forEach(el=>{
     const show=(topic==='all'||el.dataset.topicName===topic)&&(!favorites||saved.has(el.dataset.key))&&words.every(word=>el.dataset.search.includes(word));
     el.hidden=!show;if(show)found++;
   });
   $('.empty').hidden=found!==0;
   $('.empty h2').textContent=favorites&&!saved.size?'还没有收藏':'没有找到文章';
   $('.empty p').textContent=favorites&&!saved.size?'点文章旁的小书签，就能在这台设备上再读。':'换个关键词，或者清除当前筛选。';
   noticeBar.hidden=!found||(!words.length&&!favorites&&topic==='all');
   $('.hits span').textContent=(favorites?'本机收藏　·　':'')+'找到 '+found+' 篇文章';
   if(persist){
     const state=new URL(location.href);
     state.hash=topic==='all'?'':topic;
     state.searchParams.delete('q');
     if(state.href!==location.href)history.replaceState(null,'',state);
   }
 }
 buttons.forEach(a=>a.onclick=e=>{
  e.preventDefault();topic=a.dataset.topic;apply();justChanged($('.entries'));
 });
 only.onclick=()=>{favorites=!favorites;apply();justChanged($('.entries'))};
 input.addEventListener('input',()=>apply());
 $$('.resetSearch').forEach(b=>b.onclick=()=>{input.value='';favorites=false;topic='all';apply();input.focus({preventScroll:true})});
 addEventListener('hashchange',()=>{topic=buttons.find(a=>a.dataset.topic===location.hash.slice(1))?.dataset.topic||'all';apply(false)});
 addEventListener('keydown',e=>{
   if((e.key==='/'&&document.activeElement!==input)||((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')){
     e.preventDefault();input.focus();input.select();
   }
   if(e.key==='Escape'&&document.activeElement===input){
     if(input.value){input.value='';apply()}else input.blur();
   }
 });
 refreshIndex=apply;apply(false);
}
function reading(){
 const wrap=$('.essayIn'),progress=$('.readingLine'),links=$$('.toc a');
 const blocks=links.map(a=>$(a.hash)),fontButtons=[$('.smaller'),$('.larger')];
 let size=Math.max(9,Math.min(14,parseInt(getPref('size','10'),10)||10)),scheduled=false;
 function draw(){
   scheduled=false;
   const end=$('.end').getBoundingClientRect().top+scrollY-innerHeight*.78;
   progress.style.transform='scaleX('+Math.min(1,Math.max(0,scrollY/Math.max(1,end)))+')';
   let active=0;
   blocks.forEach((x,i)=>{if(x.getBoundingClientRect().top<innerHeight*.32)active=i});
   links.forEach((link,i)=>i===active?link.setAttribute('aria-current','true'):link.removeAttribute('aria-current'));
 }
 function schedule(){if(!scheduled){requestAnimationFrame(draw);scheduled=true}}
 function updateSize(){
   document.body.style.setProperty('--scale',size/10);
   fontButtons[0].disabled=size<=9;fontButtons[1].disabled=size>=14;
   schedule();
 }
 fontButtons.forEach((b,n)=>b.onclick=()=>{size+=n===0?-1:1;setPref('size',String(size));updateSize()});
 updateSize();addEventListener('scroll',schedule,{passive:true});
 new ResizeObserver(schedule).observe(wrap);
 $('.share').onclick=()=>copyText(location.origin+location.pathname,'文章链接已复制');
 $$('.copyCode').forEach(b=>b.onclick=()=>copyText($('code',b.parentElement).textContent,'代码已复制'));
}
function viewer(){
 const dialog=$('.zoom'),big=$('img',dialog),plates=$$('.plate'),thumbs=$$('.thumb');
 let at=0;
 function present(){
   const im=$('.platePhoto img',plates[at]);
   big.src=im.src;big.alt=im.alt;
   $('.zoomRail span').textContent=String(at+1).padStart(2,'0')+' / '+String(plates.length).padStart(2,'0');
 }
 function show(n,save=true){
   at=(n+plates.length)%plates.length;
   plates.forEach((plate,i)=>{
     plate.hidden=at!==i;
     if(i===at)thumbs[i].setAttribute('aria-current','true');else thumbs[i].removeAttribute('aria-current');
   });
   const now=plates[at];
   if(save)history.replaceState(null,'','#'+now.dataset.plate);
   if(dialog.open){present();justChanged(big)}else justChanged(now);
 }
 function fromHash(){show(Math.max(0,plates.findIndex(p=>p.dataset.plate===location.hash.slice(1))),false)}
 if(plates.length){
   thumbs.forEach((a,n)=>a.onclick=e=>{e.preventDefault();show(n)});
   $$('.gp').forEach(b=>b.onclick=()=>show(at-1));$$('.gn').forEach(b=>b.onclick=()=>show(at+1));
   const step=delta=>show(at+delta);
   swipe($('.plates'),step);swipe(big,step);
   addEventListener('keydown',e=>{
     if(e.altKey||e.ctrlKey||e.metaKey)return;
     if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
   });
   fromHash();addEventListener('hashchange',fromHash);
 }
 if(dialog.showModal){
   $$('.enlarge,.platePhoto').forEach(a=>a.onclick=e=>{
     if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
     e.preventDefault();
     if(plates.length)present();else{const pic=$('img',a);big.src=pic.src;big.alt=pic.alt}
     dialog.showModal();justChanged(big);
   });
   dialog.onclick=e=>{if(e.target===dialog||e.target===big)dialog.close()};
 }
}
activateTheme();bindSaved();
const toTop=$('footer a[href="#top"]');
if(toTop)toTop.onclick=e=>{
 e.preventDefault();
 window.scrollTo({top:0,behavior:reduce.matches?'instant':'smooth'});
 $('header .brand').focus({preventScroll:true});
};
if($('.hero'))landscape($('.hero'));
if($('.entries'))journalIndex();
if($('.essayIn'))reading();
if($('.zoom'))viewer();
