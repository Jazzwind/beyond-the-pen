(()=>{
'use strict';
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)],ctx=s=>$(s).getContext('2d');
const E=window.EXP, P=window.PenSpace, blue='#8fbeff', ice='#bcdeff', lilac='#beb9ff', white='#f4f6ff', muted='#a5adbd';
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x)),mix=(a,b,t)=>a+(b-a)*t;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches, narrow=matchMedia('(max-width:760px)');
const text=(q,v)=>{if($(q).textContent!==v)$(q).textContent=v};
const press=(el,state)=>el.setAttribute('aria-pressed',String(state));
function pick(selector,selected){
 $$(selector).forEach((v,i)=>{v.classList.toggle('is',i===selected);press(v,i===selected)});
}
function fit(c,scale=2){
 const el=c.canvas,w=Math.max(1,Math.round(el.clientWidth*scale)),h=Math.max(1,Math.round(el.clientHeight*scale));
 if(el.width!==w||el.height!==h){el.width=w;el.height=h}
 else c.clearRect(0,0,w,h);
 return [w,h];
}
function line(c,p,col=white,width=2,dash=[]){
 if(!p.length)return;
 c.beginPath();c.lineCap='round';c.lineJoin='round';c.strokeStyle=col;c.lineWidth=width;c.setLineDash(dash);
 for(let q of p)c.lineTo(...q);c.stroke();c.setLineDash([]);
}
function point(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function label(c,s,x,y,size=25,col=muted,align='left'){
 c.fillStyle=col;c.font='500 '+size+'px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';c.textAlign=align;c.fillText(s,x,y);
}
function ink(c,w){const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#91ceff');g.addColorStop(.52,'#d4e7ff');g.addColorStop(1,'#b6afff');return g}
function nearest(t){
 let i=0,j=E.frames.length-1;
 while(j-i>1){const k=(i+j)>>1;if(E.frames[k][0]<=t)i=k;else j=k}
 return t-E.frames[i][0]<=E.frames[j][0]-t?i:j;
}
function bounds(pts){
 const X=pts.map(q=>q[0]),Y=pts.map(q=>q[1]);return [Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)];
}
function mapper(paths,w,h,factor=1){
 const [l,u,r,b]=bounds(paths.flatMap(q=>q.p)),s=Math.min(w/(r-l),h/(b-u))*factor;
 return ([x,y])=>[(x-(r+l)/2)*s+w/2,(y-(b+u)/2)*s+h/2];
}
// Draw up to the same fractional sample as PenSpace, including incomplete strokes.
function drawPaths(c,paths,map,t,color,width,tip=true){
 for(const p of paths){
  if(t<p.st)break;
  const q=clamp((t-p.st)/(p.en-p.st)),n=Math.floor(q*(p.p.length-1));
  const a=p.p.slice(0,n+1).map(map);
  if(q<1)a.push(map(P.point(p,t)));
  line(c,a,color,width);point(c,...a[0],width*.49,color);
  if(tip&&q<1){point(c,...a.at(-1),width*1.18,'#5992ff');point(c,...a.at(-1),width*.54,white)}
 }
}
const hero=ctx('#orbit');
function drawHero(s){
 const [w,h]=fit(hero,Math.min(2.25,2400/Math.max(1,hero.canvas.clientWidth)));
 const phase=(s+4.9)%9.5,alpha=clamp(Math.min(phase,9.5-phase)/.44);
 const t=.534+clamp((phase-.4)/4.3)*1.016;
 const opts={w,h,t,group:0,view:'angle',mode:'word',orbit:.64+.13*Math.sin(s*.56),elevation:.59+.045*Math.sin(s*.43),zoom:narrow.matches?1.008:.87,clean:true};
 if(alpha<1)P.draw(hero,{...opts,t:.533,hidePen:true});
 hero.save();hero.globalAlpha=alpha;P.draw(hero,opts);hero.restore();
}
drawHero(0);



const video=$('#source'),camera=ctx('#tracker'),space=ctx('#space'),paper=ctx('#paper'),wave=ctx('#wave'),seek=$('#seek');
let track=true,all=false,lock=false,view='angle',orbit=.65,displayTime=0,drag=null;
function mark(i){
 const c=camera;
 c.clearRect(0,0,720,1280);if(!track)return;
 const [,x,y,k,w]=E.frames[i],dx=w*Math.hypot(k,1)/2;
 c.save();c.shadowColor='#00000088';c.shadowBlur=5;
 for(const sign of [-1,1])line(c,[[x+k*36+sign*dx,y+36],[x+k*442+sign*dx,y+442]],'#6da4ffbc',2.5);
 line(c,[[x,y],[x+k*(1280-y),1280]],'#102750b0',8,[12,12]);
 line(c,[[x,y],[x+k*(1280-y),1280]],'#abcdff',3,[12,12]);
 line(c,E.frames.slice(Math.max(0,i-21),i+1).map(a=>[a[1],a[2]]),ice,4);
 point(c,x,y,13,'#306af4');point(c,x,y,6,white);c.restore();
}
function signal(t){
 const c=wave,w=c.canvas.width,h=c.canvas.height,now=w*t/E.duration;
 c.clearRect(0,0,w,h);
 const step=narrow.matches?15:6;
 for(let i=0;i<w;i+=step){
  const a=Math.floor(i/w*E.wave.length),b=Math.ceil((i+step)/w*E.wave.length);
  const amp=Math.max(.05,...E.wave.slice(a,b))*h*.42;
  line(c,[[i,h/2-amp],[i,h/2+amp]],i<=now?blue:'#5d6371',step*.52);
 }
 line(c,[[now,3],[now,h-3]],white,narrow.matches?13:5);
}
const groups=E.groups.map((_,i)=>E.paths.filter(p=>p.group===i));
function model(t){
 const [w,h]=fit(space,2.4);
 const zoom=lock?1.95:(view==='top'?.98:.85);
 return P.draw(space,{w,h,t,view,orbit,mode:'word',zoom,lock,clean:true});
}
// The 90 kHz video timestamps have more digits than the published table.
// A tiny offset puts the decoder inside the requested frame even if the table
// rounded the start down. Draw and label that frame at its measured PTS.
function locate(t){
 const frame=E.frames[nearest(t)][0];
 video.currentTime=t<=0?0:t>=E.duration?E.duration:frame+.0001;
 update();
}
function update(t=video.currentTime){
 const i=nearest(t),measured=E.frames[i][0];
 if(Math.abs(t-measured)<.0003)t=measured;
 displayTime=clamp(t,0,E.duration);
 mark(i);
 text('#frame',String(i+1).padStart(4,'0'));
 const {group,down}=model(t),[w,h]=fit(paper,2.4);
 const strokes=all?E.paths:groups[group],map=mapper(strokes,w,h,all?.93:.76);
 const lineSize=all?Math.max(2,w*.0052):Math.max(3,Math.min(w,h)*.024);
 // The dim guide preserves context through the longer pauses between words.
 if(!all)drawPaths(paper,strokes,map,Infinity,'#ffffff12',lineSize*.68,false);
 drawPaths(paper,strokes,map,all?Infinity:t,ink(paper,w),lineSize);
 const finished=all?94:E.paths.filter(p=>p.en<=t).length;
 text('#counter',String(finished).padStart(2,'0')+' / 94');
 text('#contact',all?'三行全图':down?'推算落笔':t<.534?'等待落笔':finished===94?'已完成':'推算抬笔');
 $('#contact').classList.toggle('on',!all&&down);
 text('#clock','00:'+displayTime.toFixed(2).padStart(5,'0'));
 seek.value=displayTime;signal(displayTime);
 $$('.chapters button').forEach((b,j)=>b.classList.toggle('is',t>=[.34,11,35.08,39.85][j]&&t<=[8.1,27.7,47.9,42.15][j]&&!(j===2&&t>=39.85&&t<=42.15)));
}
function whole(b){
 all=b;text('#all',b?'回到单字':'看全图');press($('#all'),b);
 $('#paper').setAttribute('aria-label',all?'三行推算笔画':'当前字词的推算笔画');
}
function play(){
 stopSound();whole(false);
 video.play().catch(e=>{if(e.name!=='AbortError')text('#contact','请点播放')});
}
function jump(t){
 video.currentTime=clamp(t,0,E.duration);whole(false);update();play();
}
function go(t){
 $('.deck').scrollIntoView({block:'center'});jump(t);
}
function step(dir){
 video.pause();whole(false);
 const i=clamp(nearest(displayTime)+dir,0,E.frames.length-1);
 locate(E.frames[i][0]);
}
function audio(){
 video.muted=!video.muted;press($('#mute'),!video.muted);
 $('#mute').setAttribute('aria-label',video.muted?'打开原声':'关闭原声');
 $('#mute use').setAttribute('href',video.muted?'#silent':'#sound');
}
$('#start').onclick=()=>go(0);
$('#toggle').onclick=()=>video.paused?play():video.pause();
$('#prev').onclick=()=>step(-1);
$('#next').onclick=()=>step(1);
$('#reset').onclick=()=>jump(0);
$('#speed').onchange=e=>{video.playbackRate=+e.target.value};
$('#mute').onclick=audio;
$('#all').onclick=()=>{video.pause();whole(!all);update(displayTime)};
$('#cross').onclick=e=>{
 track=!track;press(e.currentTarget,track);text('#cross',track?'隐藏标记':'显示标记');mark(nearest(displayTime));
};
$('#zoom').onclick=e=>{
 lock=!lock;press(e.currentTarget,lock);text('#zoom span',lock?'退出跟随':'跟随笔尖');
 e.currentTarget.setAttribute('aria-label',lock?'退出跟随':'跟随笔尖并放大');model(displayTime);
};
$$('[data-view]').forEach((el,i)=>el.onclick=()=>{
 view=el.dataset.view;orbit=i===0?.65:0;pick('[data-view]',i);model(displayTime);
});
pick('[data-view]',0);
$('#space').onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary)return;
 drag=[e.clientX,orbit];e.currentTarget.setPointerCapture(e.pointerId);
};
$('#space').onpointermove=e=>{
 if(!drag||!e.isPrimary)return;
 orbit=drag[1]+(e.clientX-drag[0])*Math.PI/e.currentTarget.clientWidth;
 model(displayTime);
};
$('#space').onlostpointercapture=()=>{drag=null};
$('.deck').onkeydown=e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||e.target.matches('input,select,button'))return;
 if(e.code==='Space'){$('#toggle').click();e.preventDefault()}
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  const dir=e.key==='ArrowLeft'?-1:1;
  if(e.target===$('#space')){orbit+=.12*dir;model(displayTime)}else step(dir);
  e.preventDefault();
 }
};
seek.max=E.duration;
seek.oninput=e=>{whole(false);locate(+e.target.value)};
$$('[data-time]').forEach(b=>b.onclick=()=>jump(+b.dataset.time));
for(const name of ['play','pause','loadeddata','seeked','ended'])video.addEventListener(name,()=>{
 $('#state').setAttribute('href',video.paused?'#play':'#pause');
 $('#toggle').setAttribute('aria-label',video.paused?'播放':'暂停');
 if(name==='pause'&&!video.seeking&&!video.ended&&video.requestVideoFrameCallback)update(displayTime);else update();
});
// Use each decoded video's presentation time. The paused frame follows the exact selected time.
if(video.requestVideoFrameCallback){
 const renderFrame=(_now,meta)=>{
  if(!video.paused&&!video.seeking)update(meta.mediaTime);
  video.requestVideoFrameCallback(renderFrame);
 };
 video.requestVideoFrameCallback(renderFrame);
}


const lab=ctx('#labCanvas'),still=new Image(),stylus=new Image(),sound=new Audio();
sound.preload='none';sound.src='assets/recording.mp4';
let stage=0,labTime=0,moving=!reduced,air=false;
function stopSound(){
 sound.pause();
 if(stage===2)text('#labaction','听原声');
}
function selectStep(k){
 stopSound();stage=k;labTime=moving?0:3.8;air=false;
 $$('.step').forEach((el,i)=>{
  el.classList.toggle('is',i===k);el.setAttribute('aria-expanded',String(i===k));
 });
 $('#extent').hidden=k!==1;
 text('#labtitle',['找到中轴','延长笔杆','捕捉轻响','筛选笔画'][k]);
 text('#labinfo',['实拍截帧 · 约 7.1 秒','延长距离','原声 · 前 2.5 秒','推算 · 0.53 至 1.54 秒'][k]);
 text('#labaction',['下一步 →','下一步 →','听原声','连上空中轨迹'][k]);
 text('#labpause',moving?'暂停演示':'继续演示');drawLab();
}
function axis(c,t){
 if(still.naturalWidth)c.drawImage(still,0,340,720,640,0,0,720,640);
 c.fillStyle='#0a0c1930';c.fillRect(0,0,720,640);
 const [,x,y,k,w]=E.frames[nearest(7.1)],top=y-340,half=w*Math.hypot(1,k)/2;
 const f=t%5.7,count=Math.min(10,2+Math.floor(f*4.8));
 for(let i=0;i<count;i++){
  const d=50+i*48,u=x+d*k,v=top+d;
  line(c,[[u-half,v],[u+half,v]],'#13294d',3);
  for(let side of [-1,1])point(c,u+side*half,v,6,white);
  point(c,u,v,7,'#346ffe');
 }
 const end=clamp((f-1.15)/1.1)*590;
 if(end>0){line(c,[[x,top],[x+end*k,top+end]],'#16294c',7);line(c,[[x,top],[x+end*k,top+end]],blue,3.5)}
 point(c,x,top,10,'#2763f4');
 line(c,[[x,top],[760,top],[780,top]],blue,2.6);
 label(c,'笔杆上端',802,top+11,35,ice);
 for(const [i,s] of ['左右边缘','两边中点','估计中轴'].entries()){
  const mid=238+i*74;
  if(i<2)point(c,802,mid,9,i?'#427eff':white);else line(c,[[790,mid+10],[814,mid-10]],blue,5);
  label(c,s,839,mid+10,32,white);
 }
 label(c,'与竖直方向约成',790,510,29,muted);
 label(c,Math.round(Math.atan(-k)*180/Math.PI)+'°',790,588,66,ice);
}
function extend(c,t){
 const pivot=[570,240],a=.60+.2*Math.sin(t*1.3),epsilon=7*Math.PI/180;
 const d=145+(+$('#extent').value)*2.03;
 const pos=(r,ang=a)=>[pivot[0]-r*Math.sin(ang),pivot[1]+r*Math.cos(ang)];
 const tip=pos(d),alt=pos(d,a+epsilon);
 if(stylus.naturalWidth){
  c.save();c.translate(...tip);c.rotate(a-Math.PI/2);
  const width=230+d;
  c.globalAlpha=.25;c.drawImage(stylus,0,-18,width,36);
  c.globalAlpha=1;c.beginPath();c.rect(d,-24,245,48);c.clip();c.drawImage(stylus,0,-18,width,36);c.restore();
 }
 line(c,[pivot,alt],lilac,3,[9,12]);line(c,[pivot,tip],blue,4,[9,11]);
 point(c,...pivot,9,'#527df6');point(c,...tip,11,blue);point(c,...alt,9,lilac);
 line(c,[tip,alt],white,3);
 line(c,[pos(-136),[400,112],[320,112]],'#9baac1',2);
 label(c,'可见的笔杆',295,125,34,white,'right');
 label(c,'假设支点',626,250,31,muted);
 line(c,[[tip[0]+26,tip[1]],[654,tip[1]],[705,tip[1]-42],[730,tip[1]-42]],blue,2);
 label(c,'推算位置',752,tip[1]-30,34,ice);
 label(c,'相差 7°',54,594,32,lilac);
 label(c,'偏移约 '+Math.round(d*2*Math.sin(epsilon/2))+' 像素',1040,594,32,white,'right');
 text('#labinfo','延长 '+Math.round(d)+' px');
}
function energy(c,t){
 const pos=s=>54+s/2.5*992,now=sound.paused?(t*.55)%2.5:sound.currentTime;
 label(c,'高频能量',54,73,34,white);
 point(c,802,63,8,lilac);label(c,'可能的落笔声',1047,73,30,lilac,'right');
 for(let i=0;i<250;i++){
  const x=pos(i/100),a=E.wave[i]*181;
  line(c,[[x,316-a],[x,316+a]],i/100<=now?blue:'#525c72',2.8);
 }
 for(let tap of E.taps.filter(t=>t<=2.5)){
  line(c,[[pos(tap),120],[pos(tap),505]],'#c6bdff8c',2,[7,8]);point(c,pos(tap),514,7,lilac);
 }
 for(let j=0;j<=5;j++)label(c,(.5*j).toFixed(1)+'s',pos(.5*j),588,29,muted,'center');
 line(c,[[pos(now),110],[pos(now),532]],white,4);
}
const hi=groups[0],hiBox=bounds(hi.flatMap(p=>p.p));
// Reproject the original intermediate frames and scale using only the first four intervals.
const raw=E.frames.map(([,x,y,k])=>{const z=x+k*(1700-y),u=z*.2-y-265*(k+.5);return [u,(z-.24*u)*.63]});
const rawBox=bounds(hi.flatMap(p=>raw.slice(p.a,p.b+1)));
function separate(c,t){
 const now=.534+clamp((t%6)/3.75)*1.01;
 const fn=mapper(hi,1100,540,.78),map=p=>{const [x,y]=fn(p);return [x,y+12]};
 drawPaths(c,hi,map,Infinity,'#ffffff10',6,false);
 if(air){
  const convert=pt=>map([0,1].map(k=>mix(hiBox[k],hiBox[k+2],(pt[k]-rawBox[k])/(rawBox[k+2]-rawBox[k]))));
  for(let i=1;i<hi.length;i++){
   const a=hi[i-1],b=hi[i],j=nearest(now),pts=raw.slice(a.b,Math.min(b.a,j)+1).map(convert);
   if(pts.length>1){
    pts[0]=map(a.p.at(-1));if(j>=b.a)pts[pts.length-1]=map(b.p[0]);
    line(c,pts,lilac,5,[11,12]);
   }
  }
 }
 drawPaths(c,hi,map,now,ink(c,1100),11);
 label(c,air?'淡紫虚线为估计的抬笔动作':'只留下四段落笔轨迹',550,599,31,air?lilac:muted,'center');
}
function drawLab(){
 lab.clearRect(0,0,1100,640);[axis,extend,energy,separate][stage](lab,labTime);
}
$$('.step').forEach((el,i)=>el.onclick=()=>{
 selectStep(i);
 if(narrow.matches&&$('.demo').getBoundingClientRect().bottom>innerHeight)el.scrollIntoView({block:'start'});
});
$('#extent').oninput=drawLab;
$('#labpause').onclick=()=>{
 if(!sound.paused){labTime=sound.currentTime/.55;stopSound();moving=true}
 moving=!moving;text('#labpause',moving?'暂停演示':'继续演示');drawLab();
};
$('#labaction').onclick=()=>{
 if(stage<2){selectStep(stage+1);return}
 if(stage===2){
  if(!sound.paused){stopSound();return}
  video.pause();sound.currentTime=0;text('#labaction','停止原声');
  if(!moving){moving=true;text('#labpause','暂停演示')}
  sound.play().catch(()=>text('#labaction','重试原声'));return;
 }
 air=!air;labTime=3.85;text('#labaction',air?'隐藏空中轨迹':'连上空中轨迹');drawLab();
};
sound.ontimeupdate=()=>{if(sound.currentTime>=2.5&&!sound.paused)stopSound()};
still.onload=stylus.onload=drawLab;
still.src='assets/poster.jpg';stylus.src='assets/stylus.svg';



// Decode just 13 fixed source crops, using their original presentation times.
const lens=ctx('#lens-area'),clip=$('#lens-source'),snaps=new Map(),ticks=[];
const va=16,vb=21,vc=28;
let focusFrame=va,playing=!reduced,remaining=0;
function cacheStrip(){
 const bounds=[310,587,300,192],init=()=>{clip.currentTime=E.frames[va][0]+.002};
 clip.onseeked=()=>{
  const i=nearest(clip.currentTime);
  if(i<va||i>vc||snaps.has(i))return;
  const el=document.createElement('canvas');el.width=300;el.height=192;
  el.getContext('2d').drawImage(clip,...bounds,0,0,300,192);
  snaps.set(i,el);
  if(focusFrame===i)showFocus(i);
  if(i<vc)clip.currentTime=E.frames[i+1][0]+.002;
 };
 if(clip.readyState>=1)init();else clip.onloadedmetadata=init;
}
function lensPoint(i){const [,x,y]=E.frames[i];return [(x-310)*4.5,(y-587)*4.5]}
function showFocus(i){
 focusFrame=i;
 const c=lens;
 if(!snaps.has(i)){c.clearRect(0,0,1350,864);label(c,'正在读取原片…',675,432,46,muted,'center');return}
 c.drawImage(snaps.get(i),0,0,1350,864);
 const current=lensPoint(i),[x,y]=current;
 // Labels stay fixed. The crop doesn't chase the pen.
 c.fillStyle='#0205131f';c.fillRect(0,0,1350,864);
 for(const [k,title,dx,dy] of [[va,'A',208,145],[vb,'B',-210,-105],[vc,'C',176,-102]]){
  const [a,b]=lensPoint(k),q=a+dx,r=b+dy,s=dx>0?1:-1;
  const active=i===k,col=active?white:'#e4eaff';
  const pts=[[a,b],[q-s*76,r],[q-s*18,r]];
  line(c,pts,'#0f172eb5',9);line(c,pts,col,3.6);
  point(c,a,b,13,col);
  c.fillStyle=active?'#225fdf':'#101624ca';
  c.beginPath();c.roundRect(q-44,r-40,88,80,19);c.fill();
  label(c,title,q,r+19,55,white,'center');
 }
 const trail=Array.from({length:i-va+1},(_,j)=>lensPoint(va+j));
 line(c,trail,'#141d416e',18);line(c,trail,'#77c9ff',8);
 point(c,x,y,22,'#256ff3');point(c,x,y,9,white);
 text('#lens-count','编号 '+i);text('#lens-time',E.frames[i][0].toFixed(3)+' 秒');
 for(const [j,el] of ticks.entries()){el.classList.toggle('past',j+va<i);el.classList.toggle('now',j+va===i)}
 $$('[data-lens]').forEach(b=>{const active=+b.dataset.lens===i;b.classList.toggle('is',active);press(b,active)});
}
for(let i=va;i<=vc;i++){
 const el=document.createElement('span');ticks.push(el);$('.macro-ticks').append(el);
}
function delay(i){
 // One quarter speed between samples. Give the three marked positions a reading pause.
 const dt=i<vc?4*(E.frames[i+1][0]-E.frames[i][0]):.1335;
 return dt+({16:.55,21:1.04,28:.93}[i]||0);
}
function lensRun(on){
 playing=on;remaining=delay(focusFrame);
 $('#lens-play use').setAttribute('href',on?'#pause':'#play');
 $('#lens-play').setAttribute('aria-label',on?'暂停特写':'播放特写');
}
function stopAt(i){lensRun(false);showFocus(clamp(i,va,vc))}
$('#lens-play').onclick=()=>lensRun(!playing);
$('#lens-prev').onclick=()=>stopAt(focusFrame-1);
$('#lens-next').onclick=()=>stopAt(focusFrame+1);
$$('[data-lens]').forEach(b=>b.onclick=()=>stopAt(+b.dataset.lens));
$('.macro').onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();stopAt(focusFrame+(e.key==='ArrowLeft'?-1:1))}
 if(e.code==='Space'&&e.target===$('.macro')){e.preventDefault();lensRun(!playing)}
};
function syncAt(t){
 video.pause();stopSound();whole(false);
 $('#speed').value='0.25';video.playbackRate=.25;
 locate(t);$('.deck').scrollIntoView({block:'center'});
}
$('#lens-sync').onclick=()=>{stopAt(focusFrame);syncAt(E.frames[focusFrame][0])};
lensRun(playing);showFocus(va);cacheStrip();

function copyTrigger(button,source,status){
 $(button).onclick=async()=>{
  const p=$(source);
  try{await navigator.clipboard.writeText(p.textContent);text(status,'已复制提示词')}
  catch{
   const sel=getSelection(),range=document.createRange();range.selectNodeContents(p);sel.removeAllRanges();sel.addRange(range);
   let succeeded=false;try{succeeded=document.execCommand('copy')}catch{}
   if(succeeded)sel.removeAllRanges();
   text(status,succeeded?'已复制提示词':'已选中文字，请用系统菜单复制');
  }
 };
}
copyTrigger('#duplicate','#prompt','#copy-status');
copyTrigger('#copy-ask','#quick-ask','#ask-status');
copyTrigger('#copy-check','#quick-check','#check-status');
copyTrigger('#copy-edit','#edit-example','#edit-status');

const answers=['Hi this is a test','这是一个测试','看看 Codex 的能力'];
const diffs=[
 '“Hi” 的两根竖线和 “test” 的连笔很突出。我第一次回答时加了逗号和句号，截图里没有。',
 '我看到了走之底和三点水。再联系上一行的意思，就读出了“这是一个测试”。原稿行尾没有句号。',
 '前两个“看”的动作很像，Codex 里的长竖很显眼。最后的“的能力”，我当时把握最小。原稿行尾也没有句号。'
];
const guess=ctx('#guess'),crops=[[287,495,1240,209],[274,701,1150,251],[295,955,1200,273]];
let row=0,compareStart=-3000;

const original=$('#original'),surfaces=$$('.layer-rows canvas');
let stacked=false;
const choice=$('#inspect-word'),big=$('#word-view');
function listWords(){
 const key=String(row);
 if(choice.dataset.row!==key){
  choice.dataset.row=key;
  while(choice.options.length>1)choice.remove(1);
  E.groups.forEach(([name],i)=>{
   if(groups[i][0].row===row)choice.add(new Option(i===11?'第一个看':i===12?'第二个看':name,String(i)));
  });
 }
 choice.value='-1';
}
choice.onchange=matchInk;
function matchInk(){
 const alpha=Number($('#alpha').value)/100;
 text('#alpha-text',Math.round(alpha*100)+'%');pick('[data-match]',row);
 const g=stacked?-1:Number(choice.value);
 $('.layer-rows').classList.toggle('stacked',stacked);
 big.hidden=g<0;$('#inspect-note').hidden=g<0;
 if(g>=0&&original.naturalWidth&&window.InkCompare){
  const [name,start,end]=E.groups[g];
  text('#inspect-note',(g===16?'“能力”的“力”':g===11?'第一个“看”':g===12?'第二个“看”':'“'+name+'”')+' · 原片 '+start.toFixed(3)+' 至 '+end.toFixed(3)+' 秒');
  big.setAttribute('aria-label',name+' 的放大叠图');
  window.InkCompare.draw(big.getContext('2d'),original,{x:0,y:0,w:big.width,h:big.height,group:g,alpha});
 }
 for(const [i,canvas] of surfaces.entries()){
  canvas.hidden=g>=0||(!stacked&&i!==row);
  if(canvas.hidden||!original.naturalWidth||!window.InkCompare)continue;
  window.InkCompare.draw(canvas.getContext('2d'),original,{x:0,y:0,w:canvas.width,h:canvas.height,row:i,alpha});
 }
}
original.addEventListener('load',matchInk);
$('#alpha').oninput=matchInk;
$('#stack').onclick=()=>{
 stacked=!stacked;press($('#stack'),stacked);
 text('#stack',stacked?'只看选中行':'同时看三行');
 $('#match-controls').hidden=stacked;choice.value='-1';matchInk();
};
$$('[data-match]').forEach((b,i)=>b.onclick=()=>compare(i,false));

function reveal(f){
 const v=E.paths.filter(p=>p.row===row);
 guess.clearRect(0,0,1420,200);
 drawPaths(guess,v,([x,y])=>[x,y-291-row*288+100],mix(v[0].st,v.at(-1).en,f),ink(guess,1420),6.4);
}
function compare(r,fade=true){
 row=r;listWords();matchInk();pick('[data-row]',r);text('#pred',r?answers[r]+'。':'Hi, this is a test.');
 text('#truth',answers[r]);text('#diff',diffs[r]);
 const [x,y,w,h]=crops[r];
 $('#crop').style.aspectRatio=w+'/'+h;
 Object.assign($('#crop img').style,{width:236000/w+'%',left:-100*x/w+'%',top:-100*y/h+'%'});
 if(!reduced&&fade){compareStart=performance.now();reveal(0)}else reveal(1);
}
$$('[data-row]').forEach((b,i)=>b.onclick=()=>compare(i));
$('#restart').onclick=()=>go([.36,11,35.1][row]);

let story=0,storyTime=0;
const timing=ctx('#timeplot');
function plot(t){
 const c=timing,a=39.9,b=42.15,now=reduced?41.45:a+clamp((t%10.8)/9)*(b-a),px=x=>64+872*(x-a)/(b-a);
 c.clearRect(0,0,1000,600);
 label(c,'原片时间',64,75,33,white);
 label(c,now.toFixed(2)+' 秒',936,77,46,ice,'right');
 const pts=E.frames.filter(f=>f[0]>=a&&f[0]<=b);
 for(const [j,title] of ['实拍画面','三维示意','推算轨迹'].entries()){
  const y=141+j*147;
  const subtitles=['第 '+(nearest(now)+1)+' 帧',P.sample(now).down?'笔尖落下':'笔尖抬起','已完成 '+E.paths.filter(p=>p.en<=now).length+' 段'];
  label(c,title,64,y,29,muted);label(c,subtitles[j],936,y,29,muted,'right');
  line(c,[[64,y+66],[936,y+66]],'#303647',2);
  if(j===0)for(const [s] of pts)line(c,[[px(s),y+43],[px(s),y+89]],s<=now?ice:'#525b71',5);
  if(j===1)line(c,Array.from({length:340},(_,i)=>{const s=mix(a,b,i/339);return [px(s),y+82-P.sample(s).pos[2]*5]}),blue,4);
  if(j===2)for(const p of groups[13]){
   line(c,[[px(p.st),y+66],[px(p.en),y+66]],'#535275',10);
   if(p.st<=now)line(c,[[px(p.st),y+66],[px(Math.min(now,p.en)),y+66]],lilac,10);
  }
  point(c,px(now),j===1?y+82-P.sample(now).pos[2]*5:y+66,6,white);
 }
 for(const y of [142,289,436])line(c,[[px(now),y+25],[px(now),y+107]],white,3);
}
function changeStory(i){
 story=i;storyTime=0;pick('[data-story]',i);
 $$('.copy article').forEach((el,j)=>{el.hidden=i!==j});
 $$('.story-art').forEach((el,j)=>{el.hidden=i!==j});
 if(i===2)plot(0);
}
$$('[data-story]').forEach((b,i)=>b.onclick=()=>changeStory(i));
$('#sync-demo').onclick=()=>syncAt(41.45);
const modal=$('#screen'),film=$('#movie');
const clips=['交付/看笔杆猜字.mp4','交付/深色同步回放.mp4',null,'assets/recording.mp4'];
const probes=clips.slice(0,2).map((src,i)=>{
 const probe=document.createElement('video');probe.preload='metadata';probe.muted=true;probe.playsInline=true;
 probe.onloadedmetadata=()=>{
  if(!Number.isFinite(probe.duration))return;
  const s=Math.round(probe.duration),stamp=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  text(i?'#replay-duration':'#film-duration',' · '+stamp);
  if(i===0)text('#movie-length',stamp);
 };
 probe.src=src;return probe;
});
let era=0;
function showEra(i){
 era=i;pick('[data-era]',i);
 $('#era').src=i?'assets/cover.jpg':'assets/v1-sample.jpg';
 $('#era').alt=i?'新版海报，银白手写笔和深色玻璃平板':'初版开场原帧，荧光绿标题和同心圆';
}
$$('[data-era]').forEach((b,i)=>b.onclick=()=>showEra(i));showEra(0);
$$('[data-topic]').forEach(b=>b.onclick=()=>{
 const i=+b.dataset.topic;
 if(i===1)showEra(0);
 changeStory(i);$('#story-title').scrollIntoView({block:'start'});
});
function openModal(mode,t=0){
 video.pause();stopSound();menu(false);
 film.hidden=!clips[mode];film.classList.toggle('vertical',mode===3);
 original.hidden=mode!==2;$('#vintage').hidden=mode!==4;
 if(mode===4){$('#vintage').src=$('#era').getAttribute('src');$('#vintage').alt=$('#era').alt}
 text('#dialogtitle',['笔尖之外 · 完整短片','深色同步回放 · 含原稿对照','Goodnotes · 手写原稿','输入录像 · 网页副本',era?'新版海报':'第一版 · 开场原帧'][mode]);
 modal.showModal();
 if(clips[mode]){
  film.src=clips[mode];
  if(t>0)film.currentTime=t;
  film.play().catch(()=>{if(film.error)text('#dialogtitle','未能播放，请检查本地影片文件')});
 }
}
$('#input-video').onclick=()=>openModal(3);
$('#expand-era').onclick=()=>openModal(4);
$$('[data-film]').forEach(b=>b.onclick=()=>openModal(0,+b.dataset.film));
$$('.openfilm').forEach(b=>b.onclick=()=>openModal(0));
$('#classic').onclick=()=>openModal(1);
$('#viewall').onclick=()=>openModal(2);
$('.dismiss').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal)modal.close()};
modal.onclose=()=>{film.pause();film.removeAttribute('src');film.load()};
function menu(open){
 $('#top').classList.toggle('open',open);
 $('#menu').setAttribute('aria-expanded',String(open));
 $('#menu use').setAttribute('href',open?'#close':'#menuicon');
}
$('#menu').onclick=()=>menu(!$('#top').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#menu')&&$('#top').classList.contains('open'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
const onScroll=()=>$('#top').classList.toggle('solid',scrollY>12);
addEventListener('scroll',onScroll,{passive:true});
const visible=new Set();
const observer=new IntersectionObserver(entries=>{
 for(const e of entries){if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target)}
});
const demo=$('.demo'),storyArt=$('.story-display');
[hero.canvas,demo,storyArt,lens.canvas].forEach(el=>observer.observe(el));
let last=0,heroTime=0;
function tick(ms){
 requestAnimationFrame(tick);
 if(ms-last<29)return;
 const dt=Math.min(.1,(ms-last)/1000);last=ms;
 if(!reduced&&visible.has(hero.canvas)){heroTime+=dt;drawHero(heroTime)}
 if(playing&&visible.has(lens.canvas)&&snaps.size===13&&!modal.open){
  remaining-=dt;
  if(remaining<=0){showFocus(focusFrame===vc?va:focusFrame+1);remaining+=delay(focusFrame)}
 }
 if(!video.requestVideoFrameCallback&&!video.paused)update();
 if(!sound.paused&&sound.currentTime>=2.5)stopSound();
 if((moving||!sound.paused)&&visible.has(demo)){if(moving)labTime+=dt;drawLab()}
 if(!reduced&&ms-compareStart<2000)reveal(clamp((ms-compareStart)/1360));
 if(!reduced&&story===2&&visible.has(storyArt)){storyTime+=dt;plot(storyTime)}
}
addEventListener('resize',()=>{drawHero(heroTime);update(displayTime)});
onScroll();selectStep(0);compare(0,false);changeStory(0);update();requestAnimationFrame(tick);
})();
