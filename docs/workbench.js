'use strict';
/* These tools run locally. No image or input is sent to a server. */
(()=>{
 const tabs=$$('[data-tab]'),select=$('#imageChoice'),fileInput=$('#pickFile'),surface=$('.workSurface');
 if(!surface)return;
 const pictures=Array.from(select.options,o=>o.value);
 const canvas=$('.sampler'),ctx=canvas.getContext('2d',{willReadFrequently:true}),marker=$('.pointerMark');
 const box=$('.cropBox'),cropPic=$('.cropBox img'),posX=$('#posX'),posY=$('#posY'),ratios=$$('[data-ratio]');
 const band=$('.colorBand'),swatch=$('.swatchNow'),label=$('.fileStatus');
 let asset,localSrc='',selected='',current='palette',sX=0,sY=0,ratio=9/16,seq=0,cropRect,drag=null;
 const asHex=rgb=>'#'+Array.from(rgb,x=>Math.round(x).toString(16).padStart(2,'0')).join('').toUpperCase();
 function dominant(photo){
   const small=document.createElement('canvas');
   small.width=112;small.height=82;
   const g=small.getContext('2d');g.drawImage(photo,0,0,112,82);
   const data=g.getImageData(0,0,112,82).data,samples=[];
   for(let i=0;i<data.length;i+=4)if(data[i+3]>=96)samples.push([data[i],data[i+1],data[i+2]]);
   if(!samples.length)return [];
   const light=c=>c[0]*.25+c[1]*.63+c[2]*.12;
   samples.sort((a,b)=>light(a)-light(b));
   const colors=Array.from({length:6},(_,i)=>samples[Math.floor(samples.length*(i+.5)/6)]);
   for(let pass=0;pass<9;pass++){
     const sums=colors.map(()=>[0,0,0,0]);
     for(const pixel of samples){
       let best=Infinity,choice=0;
       for(let i=0;i<colors.length;i++){
         const v=colors[i],d=(v[0]-pixel[0])**2+(v[1]-pixel[1])**2+(v[2]-pixel[2])**2;
         if(d<best){choice=i;best=d}
       }
       const sum=sums[choice];sum[0]+=pixel[0];sum[1]+=pixel[1];sum[2]+=pixel[2];sum[3]++;
     }
     sums.forEach((s,i)=>{if(s[3])colors[i]=s.slice(0,3).map(x=>x/s[3])});
   }
   return Array.from(new Set(colors.sort((a,b)=>light(a)-light(b)).map(asHex)));
 }
 function sample(x,y){
   if(!asset||current!=='palette')return;
   sX=Math.min(canvas.width-1,Math.max(0,Math.round(x)));
   sY=Math.min(canvas.height-1,Math.max(0,Math.round(y)));
   const pixel=ctx.getImageData(sX,sY,1,1).data,hex=asHex(pixel.slice(0,3)),rgb='rgb('+Array.from(pixel.slice(0,3)).join(', ')+')';
   const rb=canvas.getBoundingClientRect(),rs=surface.getBoundingClientRect();
   marker.style.left=rb.left-rs.left+(sX+.5)/canvas.width*rb.width+'px';
   marker.style.top=rb.top-rs.top+(sY+.5)/canvas.height*rb.height+'px';
   marker.style.background=swatch.style.background=hex;
   $('.hexNow b').textContent=hex;$('.rgbNow').textContent=rgb;
   $('.hexNow').onclick=()=>copyText(hex,'已复制 '+hex);
   $('.rgbNow').onclick=()=>copyText(rgb,'已复制 RGB 色值');
 }
 function pick(e){
   const r=canvas.getBoundingClientRect();
   sample((e.clientX-r.x)/r.width*canvas.width-.5,(e.clientY-r.y)/r.height*canvas.height-.5);
 }
 canvas.onpointerdown=e=>{if(e.isPrimary){canvas.setPointerCapture(e.pointerId);pick(e)}};
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))pick(e)};
 canvas.onkeydown=e=>{
   const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
   if(!move)return;
   e.preventDefault();const factor=e.shiftKey?10:1;
   sample(sX+move[0]*factor,sY+move[1]*factor);
 };
 function setColor(){
   const factor=Math.min(1,4096/Math.max(asset.width,asset.height));
   canvas.width=Math.max(1,Math.round(asset.width*factor));canvas.height=Math.max(1,Math.round(asset.height*factor));
   ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(asset,0,0,canvas.width,canvas.height);
   sX=canvas.width*.5;sY=canvas.height*.5;
   if(selected==='coast'){sX=canvas.width*.686;sY=canvas.height*.33}
   if(selected==='red'){sX=canvas.width*.48;sY=canvas.height*.68}
   const colors=dominant(asset);band.replaceChildren();
   for(const color of colors){
    const b=document.createElement('button');
    b.type='button';b.style.background=color;b.title='复制 '+color;b.setAttribute('aria-label',b.title);
    b.onclick=()=>copyText(color,'已复制 '+color);band.append(b);
   }
   $('.copyPalette').disabled=!colors.length;
   $('.copyPalette').onclick=()=>copyText(':root {\n'+colors.map((c,i)=>'  --color-'+(i+1)+': '+c+';').join('\n')+'\n}','已复制 CSS 色板');
 }
 function dimensions(){
   if(!asset||current==='utm')return;
   const w=asset.naturalWidth,h=asset.naturalHeight;
   const ratioOnScreen=current==='crop'?ratio:w/h;
   const maxW=surface.clientWidth,maxH=surface.clientHeight;
   if(!maxW||!maxH)return;
   const width=Math.min(maxW,maxH*ratioOnScreen),height=width/ratioOnScreen;
   const focus=current==='crop'?box:canvas;
   focus.style.width=width+'px';focus.style.height=height+'px';
   if(current==='crop'){
    const cw=Math.min(w,h*ratio),ch=Math.min(h,w/ratio);
    posX.disabled=w-cw<.5;posY.disabled=h-ch<.5;
    cropRect={left:(w-cw)*posX.value/100,top:(h-ch)*posY.value/100,cw,ch};
    cropPic.style.objectPosition=posX.value+'% '+posY.value+'%';
    $('output[for=posX]').textContent=posX.value+'%';
    $('output[for=posY]').textContent=posY.value+'%';
    $('.cropCode code').textContent='object-fit: cover;\nobject-position: '+cropPic.style.objectPosition+';';
    $('.cropResult span').textContent=Math.max(1,Math.round(cw))+' × '+Math.max(1,Math.round(ch))+' px';
   }else sample(sX,sY);
 }
 async function loadImage(key,url,name){
   const id=++seq;
   const next=new Image();
   label.textContent='正在读取图片…';next.src=url;
   try{
     await next.decode();
     if(id!==seq)return;
     if(next.naturalWidth*next.naturalHeight>44000000)throw Error('large');
     asset=next;selected=key;cropPic.src=url;
     if(key==='local'){
       if(localSrc)URL.revokeObjectURL(localSrc);
       localSrc=url;
       select.querySelector('[value=local]')?.remove();
       const o=document.createElement('option');o.value='local';o.textContent=name;select.add(o);
     }
     select.value=key;
     posX.value=key==='red'?57:key==='coast'?68:50;
     posY.value=key==='red'?82:50;
     label.textContent=next.naturalWidth+' × '+next.naturalHeight+' px';
     setColor();dimensions();
   }catch(err){
     if(key==='local')URL.revokeObjectURL(url);
     if(id!==seq)return;
     label.textContent=err.message==='large'?'图片尺寸太大，请换一张较小的图。':'图片未能读取，请换用 JPG、PNG、WebP 或 AVIF 文件。';
     if(selected)select.value=selected;
   }
 }
 function builtIn(key){
   if(pictures.includes(key))loadImage(key,'assets/'+key+'.webp');
 }
 select.onchange=()=>{
   const name=select.value;
   if(name==='local'&&localSrc){
     const last=$('#imageChoice option[value=local]').textContent;
     const im=new Image(),id=++seq;im.src=localSrc;
     im.decode().then(()=>{if(id!==seq)return;selected='local';asset=im;cropPic.src=localSrc;
      label.textContent=im.naturalWidth+' × '+im.naturalHeight+' px';posX.value=posY.value=50;setColor();dimensions()}).catch(()=>{label.textContent='请重新选择 '+last});
   }else builtIn(name);
   history.replaceState(null,'','#'+current+(name!=='local'?'/'+name:''));
 };
 $('.localFile').onclick=()=>fileInput.click();
 fileInput.onchange=()=>{
   const f=fileInput.files?.[0];if(!f)return;fileInput.value='';
   if(!['image/jpeg','image/png','image/webp','image/avif'].includes(f.type)){notice('请选择 JPG、PNG、WebP 或 AVIF 图片');return}
   if(f.size>25*1024*1024){notice('请选择 25 MB 以内的图片');return}
   loadImage('local',URL.createObjectURL(f),f.name);
   history.replaceState(null,'','#'+current);
 };
 ratios.forEach(button=>button.onclick=()=>{
   ratios.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
   const [a,b]=button.dataset.ratio.split('/').map(Number);ratio=a/b;dimensions();
 });
 posX.oninput=dimensions;posY.oninput=dimensions;
 box.onpointerdown=e=>{
   if(!asset||!e.isPrimary)return;
   box.setPointerCapture(e.pointerId);
   const r=box.getBoundingClientRect();
   const z=Math.max(r.width/asset.naturalWidth,r.height/asset.naturalHeight);
   drag={x:e.clientX,y:e.clientY,left:+posX.value,top:+posY.value,dx:asset.naturalWidth*z-r.width,dy:asset.naturalHeight*z-r.height};
 };
 box.onpointermove=e=>{
   if(!drag||!box.hasPointerCapture(e.pointerId))return;
   if(drag.dx>1)posX.value=Math.round(drag.left-(e.clientX-drag.x)*100/drag.dx);
   if(drag.dy>1)posY.value=Math.round(drag.top-(e.clientY-drag.y)*100/drag.dy);
   dimensions();
 };
 box.onlostpointercapture=()=>drag=null;
 $('.copyPos').onclick=()=>copyText($('.cropCode code').textContent,'已复制 CSS');
 $('.download').onclick=()=>{
   if(!cropRect||!asset)return;
   const {left,top,cw,ch}=cropRect;
   const dst=document.createElement('canvas');
   dst.width=Math.max(1,Math.round(cw));dst.height=Math.max(1,Math.round(ch));
   dst.getContext('2d').drawImage(asset,left,top,cw,ch,0,0,dst.width,dst.height);
   dst.toBlob(file=>{
    if(!file){notice('保存失败，请换用较小的图片');return}
    const a=document.createElement('a');
    a.download='lucenma-'+dst.width+'x'+dst.height+'.png';
    a.href=URL.createObjectURL(file);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000);
   },'image/png');
 };
 new ResizeObserver(dimensions).observe(surface);
 function route(){
   let [tab,key]=location.hash.slice(1).split('/');
   if(!tabs.some(t=>t.dataset.tab===tab))tab='palette';
   current=tab;
   tabs.forEach(t=>t.dataset.tab===tab?t.setAttribute('aria-current','page'):t.removeAttribute('aria-current'));
   $('.imageBench').hidden=tab==='utm';$('.linkBench').hidden=tab!=='utm';
   $('.colorTool').hidden=tab!=='palette';$('.positionTool').hidden=tab!=='crop';
   box.hidden=tab!=='crop';canvas.hidden=marker.hidden=tab!=='palette';
   if(tab!=='utm'){
     const art=pictures.includes(key)?key:selected||(tab==='crop'?'red':'coast');
     if(art!==selected)builtIn(art);else dimensions();
   }
   justChanged(tab==='utm'?$('.linkBench'):$('.imageBench'));
 }
 window.addEventListener('hashchange',route);route();
 const form=$('.utmForm'),out=$('.resultURL'),copyButton=$('.copyUTM');
 const field=name=>form.elements.namedItem(name);
 const value=name=>field(name).value.trim();
 const keys=['source','medium','campaign','content','term'];
 function previewLink(){
   copyButton.disabled=true;out.classList.remove('isLink');
   if(!value('url')){out.textContent='填写目标网址、来源、媒介和活动名称后，这里会显示完整链接。';return}
   try{
    const url=new URL(value('url'));
    if(!/^https?:\/\//i.test(value('url'))||url.username||url.password||!url.hostname)throw Error('url');
    if(!keys.slice(0,3).every(k=>value(k))){out.textContent='请补全来源、媒介和活动名称。';return}
    for(const key of keys){
      const name='utm_'+key;
      if(value(key))url.searchParams.set(name,value(key));else url.searchParams.delete(name);
    }
    out.textContent=url.href;out.classList.add('isLink');
    copyButton.disabled=false;
   }catch{out.textContent='请填写以 https:// 或 http:// 开头、不含账号密码的完整网址。'}
 }
 form.addEventListener('submit',e=>{e.preventDefault();previewLink()});
 form.addEventListener('input',previewLink);
 form.addEventListener('reset',()=>setTimeout(previewLink,0));
 $('.showExample').onclick=()=>{
   const example={url:'https://example.com/catalog?lang=en#details',source:'spring_fair',medium:'qr',campaign:'spring_show',content:'counter',term:''};
   for(const [k,v] of Object.entries(example))field(k).value=v;
   previewLink();
 };
 copyButton.onclick=()=>{if(!copyButton.disabled)copyText(out.textContent,'推广链接已复制')};
 previewLink();
})();
