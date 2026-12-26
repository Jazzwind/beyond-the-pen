const fs=require('node:fs'), path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {root,work,photo,prepare,cn}=require('./source.cjs');
globalThis.EXP=require(path.join(root,'assets/experiment.json'));
require(path.join(root,'assets/spatial.js'));
const D=EXP,S=PenSpace;
const cp=require('node:child_process'),{once}=require('node:events');
require(path.join(root,'assets/overlay.js'));
const edit=require('./timing.json');
function camera(t){
 for(let i=1;i<edit.length;i++){
 const [s,b]=edit[i],[p,a]=edit[i-1];if(t<=b)return p+(t-a)/(b-a)*(s-p);
 }
 return 360;
}
const W=1920,H=1080,FPS=30,cv=createCanvas(W,H),c=cv.getContext('2d');
const ink='#f6f7fa',dim='#a6adbb',ice='#acd7ff',violet='#bfafff',muted='#747e92',hair='#292d38',bg='#08090d',panel='#11141c';
const num='Segoe UI',mono='Consolas';
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(v,h)),f=(t,a,b)=>clamp((t-a)/(b-a)),mix=(a,b,u)=>a+(b-a)*u,ease=v=>1-(1-clamp(v))**3,sw=v=>.5-.5*Math.cos(Math.PI*clamp(v));
const L=(s,x,y,size=36,color=ink,strong=0,align='left',family=cn)=>{
 c.font=(strong?'bold ':'')+size+'px "'+family+'","'+cn+'"';c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y)
};
const tag=(s,x,y,col=dim,align='left',size=29)=>L(s,x,y,size,col,0,align,mono);
function rect(x,y,w,h,r,col,edge=null,bw=1.4){c.beginPath();c.roundRect(x,y,w,h,r);if(col){c.fillStyle=col;c.fill()}if(edge){c.lineWidth=bw;c.strokeStyle=edge;c.stroke()}}
function line(ps,col=ink,width=2,dash=[]){
 if(ps.length<2)return;
 c.strokeStyle=col;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.setLineDash(dash);c.beginPath();c.moveTo(...ps[0]);for(let j=1;j<ps.length;j++)c.lineTo(...ps[j]);c.stroke();c.setLineDash([])
}
function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function gradient(x,y,w,h,...colors){const g=c.createLinearGradient(x,y,x+w,y+h);colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));return g}
const typegrad=(x,w)=>gradient(x,0,w,0,'#f3f9ff','#94c9ff','#cdbaff');
function reveal(v,fn,m=26){const b=ease(v);if(!b)return;c.save();c.globalAlpha*=b;c.translate(0,m*(1-b));fn();c.restore()}
function img(im,x,y,w,h,r=0,crop){c.save();rect(x,y,w,h,r);c.clip();if(crop)c.drawImage(im,...crop,x,y,w,h);else c.drawImage(im,x,y,w,h);c.restore()}
function top(title,detail=''){
 L(title,96,93,38,ink,1);
 if(detail)tag(detail,1824,94,dim,'right');
}
function cap(s,a,b,w=34){L(s,a,b,w,dim,0,'center')}
function arrow(x,y,x1,y1,cl=ice,w=4){let a=Math.atan2(y1-y,x1-x);line([[x,y],[x1,y1]],cl,w);line([[x1-19*Math.cos(a-.53),y1-19*Math.sin(a-.53)],[x1,y1],[x1-19*Math.cos(a+.53),y1-19*Math.sin(a+.53)]],cl,w)}
function fit(ps,x,y,w,h){
 const pts=ps.flatMap(p=>p.p),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),xl=Math.min(...xs),xr=Math.max(...xs),yt=Math.min(...ys),yb=Math.max(...ys),sc=Math.min(w/(xr-xl),h/(yb-yt));
 return ([a,b])=>[x+w/2+(a-(xl+xr)/2)*sc,y+h/2+(b-(yt+yb)/2)*sc]
}
function trace(ps,t,map,wd=8,col=ice,mark=true,air=false){
 let tip=null,last=null;
 for(let p of ps){
  if(p.st>t)break;
  let a=f(t,p.st,p.en),n=1+Math.floor((p.p.length-1)*a),pts=p.p.slice(0,n).map(map);
  if(air&&last)line([last,pts[0]],'#e5b796',wd*.47,[10,12]);
  if(t<=p.en){tip=map(S.point(p,t));pts.push(tip)}last=pts.at(-1);
  let style=typeof col==='function'?col(p):col;
  line(pts,style,wd);dot(...pts[0],wd*.51,style);
 }
 if(tip&&mark){dot(...tip,wd*1.6,'#608dff');dot(...tip,wd*.87,'white')}
}
const grp=n=>D.paths.filter(p=>p.group===n);
let image0=null,id=-1,original;
async function get(t){
 let a=0,b=D.frames.length-1;
 while(b-a>1){const k=(a+b)>>1;if(D.frames[k][0]<t)a=k;else b=k}
 const i=Math.abs(D.frames[a][0]-t)<Math.abs(D.frames[b][0]-t)?a:b;
 if(i!==id){id=i;image0=await photo(i)}
 return i;
}
// Measured axis and sample slices in original phone coordinates, independent of crop.
async function phone(t,x,y,w,h,mode=0,crop=[0,0,720,1280],r=28){
 const i=await get(t);img(image0,x,y,w,h,r,crop);
 let [time,tx,ty,k,wd]=D.frames[i],[X,Y,U,V]=crop;
 const M=(a,b)=>[x+(a-X)*w/U,y+(b-Y)*h/V],s=wd*Math.hypot(k,1)/2;
 if(mode>0){
  c.save();rect(x,y,w,h,r);c.clip();
  const axis=(z,d=0)=>M(tx+k*z+d,ty+z);
  if(mode<4){
   const el=mix(45,530,clamp(mode));for(let d of [-s,s]){line([axis(45,d),axis(el,d)],'#0c1d3677',7);line([axis(45,d),axis(el,d)],ice,3)}
   if(mode>1){for(let j=0;j<Math.min(8,Math.ceil((mode-1)*8));j++){
    const z=64+j*55;
    line([axis(z,-s),axis(z,s)],'#294459',2.8);dot(...axis(z,-s),5,'white');dot(...axis(z,s),5,'white');dot(...axis(z),8,'#10203c');dot(...axis(z),4,'#a5c9ff')
   }}
  }
  if(mode>2){let p=axis((1280-ty)*clamp(mode-2));
   line([axis(0),p],'#0c193ebb',6);line([axis(0),p],'#85beff',2.8);
   dot(...axis(0),9,'#21478d');dot(...axis(0),5,ink)}
  c.restore()
 }
 rect(x,y,w,h,r,null,'#ffffff23',1.5);return i
}
function timeText(t){return '00:'+t.toFixed(3).padStart(6,'0')}
function segments(t){return D.paths.filter(p=>p.st<=t).length}
function str3(n){return String(n).padStart(2,0)}
async function replay(t,solo=false){
 const y=solo?116:106,w=438,h=w*16/9,x=84;
 await phone(t,x,y,w,h,4);
 const fx=598,fw=1224;
 L('根据录像推算的笔迹',fx,y+32,43,ink,1);tag(timeText(t)+'   /   00:50.325',fx+fw,y+32,dim,'right',29);
 line([[fx,y+93],[fx+fw,y+93]],hair,2);
 const m=([a,b])=>[fx+32+(a-57)*.91,y+234+Math.round((b-291)/288)*209+(b-291-Math.round((b-291)/288)*288)*.91];
 for(let k=0;k<3;k++){
  const progress=D.paths.filter(p=>p.row===k),l=progress[0].st,r=progress.at(-1).en;
  const v=y+130+k*209;
  tag(str3(k+1),fx+2,v+15,t>=l&&t<=r?ice:muted,'left',24);
  line([[fx+49,v+15],[fx+fw,v+15]],'#1a1d26',1.6);
 }
 trace(D.paths,t,m,7.3,p=>p.en+1>t?ice:'#e4e8f4');
 const yy=y+h-11;
 line([[fx,yy],[fx+fw-218,yy]],hair,4);line([[fx,yy],[fx+(fw-218)*t/50.325,yy]],ice,4);
 tag(str3(segments(t))+' / 94 段',fx+fw,yy,ink,'right',26);
 if(solo){tag('原片 · 侧拍',84,968,dim,'left',28);L('亮点表示估计的触屏位置。抬笔期间不连线。',fx,966,30,dim);tag('1.0 ×',1822,967,ice,'right',30)}
}

function headings(a,b,x,y,p=86,q=13){L(a,x,y,p,ink,1);L(b,x,y+p+q,p,typegrad(x,p*Math.max(5,b.length)),1)}
function series(index,lo,hi,u,x,y,w,h,cl){
 let v=D.frames.slice(lo,hi).map(row=>index===3?Math.atan(-row[3])*180/Math.PI:row[index]),min=Math.min(...v),max=Math.max(...v);
 const a=v.map((q,i)=>[x+w*i/(v.length-1),y+h-h*(q-min)/(max-min)]),k=Math.floor(u*(v.length-1));
 line(a,hair,3.5);line(a.slice(0,k+1),cl,4);dot(...a[k],8,cl);return v[k]
}
async function start(t,cover){
 if(t<5){
  const q=cover?1.532:mix(.53,1.54,f(t,.25,4.55));
  S.draw(c,{x:778,y:0,w:1140,h:1018,t:q,orbit:.55+.18*sw(t/5),elevation:.57+sw(t/5)*.09,zoom:1.12,group:0,clean:true});
  reveal(t/.65,()=>{L('CODEX     /     视觉实验',101,278,31,ice,0,'left',num);L('笔尖之外',88,447,159,ink,1)});
  reveal((t-.32)/.8,()=>{L('看不见笔尖，',99,626,63,dim,0);L('能读出字吗？',99,713,63,typegrad(99,502),1)});
  if(cover)tag('06:00     从侧拍到原稿',102,931,dim);
  return
 }

 if(t<15){
  const s=t-5,m=sw(f(t,5,6));
  const tx=108,ty=102,w=443,h=788;
  await phone(s,tx,ty,w,h,0);
  rect(tx+20,ty+20,200,54,27,'#08090ddd');tag('唯一附件   01',tx+38,ty+47,ink,'left',24);
  reveal(s/.65,()=>{L('第一条消息',651,163,39,dim);tag('书写者 → Codex',1805,166,ice,'right',29)});
  reveal((s-.25)/.64,()=>{
   rect(645,248,1167,448,43,panel,hair);
   const q=['我听说你可以只看笔杆就判断出','我写的是什么字，我现在用，就是用','iPad 写了一些字，你看看能不能','研究出我写的是什么'];
   q.forEach((v,j)=>L(v,705,338+86*j,54,j===3?ice:ink,j===3?1:0))
  });
  reveal((s-.72)/.8,()=>tag('VID20261226093350.mp4    ·    50.325 秒',652,768,ink,'left',30));
  reveal((s-4.7)/.54,()=>L('只有录像和这句话。原稿还没发来。',655,855,36,ice,1));return
 }
 const u=sw(f(t,10,13)),v=clamp((t-15)/3);
 let crop=[0,385*u,720,720];
 const tt=5+(t-10)*.27;
 await phone(tt,92,90,808,808,t<15?0:4,crop,32);
 if(t<15){
  L('取景范围',1008,233,36,ice);headings('看得见笔尾，','笔尖呢？',1000,390,102);
  const [_,x,y,k]=S.at(tt),q=[92+x*808/720,90+(y-crop[1])*808/720];
  reveal((t-10.4)/.5,()=>{line([q,[q[0]+37,q[1]-53],[877,q[1]-53]],'#d3e6ff',2.2);dot(...q,8,ice);L('笔尾',824,q[1]-85,31,'white',1)});
  reveal((t-12)/.55,()=>L('笔尖在画面下方，估计位置要靠它的方向。',1007,691,35,dim))
 }else{
  L('我的起点',1010,178,34,dim);L('量出一条线。',1000,304,100,typegrad(1000,610),1);
  let map=(o,s)=>[o.x+s*o.k,o.y+s];for(let j=0;j<6;j++){let p=D.frames[150+6*j];let o={x:1315+(p[1]-450)*1.56,y:550+(p[2]-630),k:p[3]};
    if(j/6>v)continue;let a=map(o,0),b=map(o,262);line([a,b],j===5?ice:'#7f98c255',j===5?6:3);dot(...a,j===5?8:5,ice)}
  L('上端位置',1524,534,35,ink,1);L('倾斜方向',1524,677,35,ice,1);
  line([[1460,531],[1500,531]],dim,2);line([[1460,676],[1500,676]],dim,2)
 }
}
async function track(t){
 const s=t-20,tt=.534+s/8,mode=s<5?f(s,1,3):s<10?1.05:s<15?1.05+.95*f(s,10,12)+f(s,12,13.7):3;
 const step=s<5?0:s<10?1:s<15?2:3;
 const idx=await phone(tt,92,112,770,770,mode,[0,435,720,720],35);
 tag('原片  '+timeText(tt)+'     /     1 / 8 ×',94,64,dim);
 let col=['两条边','一个中点','一条中线','1,506 帧'][step];
 L(col,975,227,105,step===3?typegrad(975,640):ink,1);
 L(['只取笔杆左右两侧的明暗边界。','取左右两个横坐标的平均值。','把各个高度的中点连成近似直线。','每帧都留下一个位置和一个倾角。'][step],983,335,39,dim);
 if(step===3){
  let u=f(s,15,20),x=988,y=538,w=790,h=112;
  let v=series(1,16,91,u,x,y,w,h,ice),a=series(3,16,91,u,x,y+211,w,h,violet);
  tag('上端横坐标',x,y-45,ice);tag(v.toFixed(1)+' px',x+w,y-45,ice,'right');
  tag('与竖直方向的夹角',x,y+166,violet);tag(a.toFixed(1)+'°',x+w,y+166,violet,'right');return
 }
 const [_,tx,ty,k,wd]=D.frames[idx],X=1450+1.3*(tx-468),Y=462,F=z=>X+z*k;
 const V=370,delta=wd*1.07;
 function xy(z,u){return [F(z)+delta*u,Y+z]}
 const A=xy(0,-1),B=xy(0,1),E=xy(V,1),F2=xy(V,-1);
 c.beginPath();[A,B,E,F2].forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fillStyle='#131a29';c.fill();
 for(let side of [-1,1])line([xy(0,side),xy(V,side)],ice,3.4);
 if(!step){for(let [w,l] of [[-1,'左边'],[1,'右边']]){let pt=xy(156,w);dot(...pt,7,ice);line([pt,[pt[0]+90*w,pt[1]]],dim,2);L(l,pt[0]+112*w,pt[1],32,ice,0,w<0?'right':'left')}return}
 const u=step===1?0:Math.floor(3*f(s,10,12));
 for(let a=-u;a<=u;a++){const d=185+a*53,v=xy(d,0);
  line([xy(d,-1),xy(d,1)],dim,2);for(let k of [-1,1])dot(...xy(d,k),5.6,ink);dot(...v,8,ice)
 }
 if(step===1){
  const q=xy(185,0);line([q,[q[0]+132,q[1]+52],[q[0]+217,q[1]+52]],'#bdc6d4',2);L('中点',q[0]+237,q[1]+52,34,ink);
  for(let j of [-1,1]){const a=xy(180,j*.5);L('½',a[0],a[1]-24,30,dim,0,'center',num)}
 }else line([xy(0,0),xy(V*f(s,12,13.6),0)],ice,4)
}
function pivot(t){
 const u=sw(f(t,44,48.6)),a=mix(.11,.96,u),sx=1280,sy=471,dist=402,tip=[sx-dist*Math.sin(a),sy+dist*Math.cos(a)],end=[sx+dist*Math.sin(a),sy-dist*Math.cos(a)];
 headings('只看笔尾，','会怎样？',98,322,110);L('把握笔处想象成一个支点。',108,651,40,dim);
 const old=[[sx-44,sy+399],[sx+44,sy-399]];
 line(old,'#393f5055',34);
 line([tip,end],gradient(sx-20*Math.cos(a),sy-20*Math.sin(a),40*Math.cos(a),40*Math.sin(a),'#828593','#fbfcff','#f3f3f9','#81889a'),34);
 dot(sx,sy,15,'#586381');dot(sx,sy,8,'white');L('支点',sx+48,sy,30,dim);
 dot(...tip,12,ice);dot(...end,12,violet);
 L('笔尾',end[0]+38,end[1],34,violet);L('笔尖',tip[0]-39,tip[1],34,ice,0,'right');
 if(u>.13){arrow(end[0]-159,end[1]-49,end[0]+16,end[1]-49,violet);arrow(tip[0]+159,tip[1]+50,tip[0]-16,tip[1]+50,ice)}
}
async function project(t){
 let q=f(t,50,60),tm=.53402+.4*q;
 if(t<55){
  const [_,X,Y,k]=D.frames[await get(tm)],H=1700,z=X+k*(H-Y),P=(x,y)=>[398+x*.411,96+y*.411];
  // Unified aspect ratio for measured line and the extended reference plane.
  const [x,y]=P(0,0),w=720*.411,h=1280*.411;
  await phone(tm,x,y,w,h,0,[0,0,720,1280],18);
  const pt=P(z,H),v=sw(f(t,50.3,52.8));
  line([[117,pt[1]],[867,pt[1]]],violet,2.5);L('参考高度',765,pt[1]+48,32,violet,0,'center');
  line([P(X,Y),P(X+k*(1280-Y),1280)],'#214993',5);
  line([P(X+k*(1280-Y),1280),P(X+k*(1280-Y+(H-1280)*v),1280+(H-1280)*v)],ice,4,[9,11]);
  dot(...P(X,Y),8,ice);
  if(v>.9){dot(...pt,11,ice);L('交点',pt[0],pt[1]+50,32,ice,0,'center')}
  L('把线延长',1022,280,95,ink,1);L('到画面外。',1022,399,95,typegrad(1022,600),1);
  L('沿笔杆方向，找到同一高度上的交点。',1030,585,37,dim);tag('参考高度   1,700 px',1031,708,violet);tag('交点横坐标   '+z.toFixed(1)+' px',1031,772,ice)
 }else{
  const r=f(t,55,59.5),q=.53402+.40052*r;const [_,xx,yy,k]=S.at(q),z=xx+k*(1700-yy);
  L('从侧面到纸面',99,191,80,ink,1);
  const a=[['交点的左右移动',z.toFixed(1)+' px'],['笔尾的上下移动',yy.toFixed(1)+' px'],['笔杆倾斜角',(-Math.atan(k)*180/Math.PI).toFixed(1)+'°']];
  a.forEach(([l,m],i)=>{const y=348+114*i;L(l,104,y,38,dim);tag(m,736,y,i===1?violet:ice,'right',36);line([[105,y+57],[741,y+57]],hair,1.5)});
  L('根据动作调节比例，估算横向和纵向位移。',104,765,34,dim);
  arrow(824,502,974,502,dim,3);
  const ps=grp(0),map=fit(ps,1200,264,411,440);
  arrow(1126,217,1718,217,ice,3);arrow(1126,217,1126,795,violet,3);L('横向',1687,166,31,ice,0,'center');L('纵向',1126,843,31,violet,0,'center');
  let tip=map(S.point(ps[0],q));line([[1126,tip[1]],tip,[tip[0],217]],'#606778',2,[7,10]);trace(ps,q,map,9,ice)
 }
}

function bars(arr,x,y,w,h,progress){
 let n=Math.floor(w/6);
 for(let j=0;j<n;j++){
  let k=Math.floor(j*arr.length/n),top=Math.max(...arr.slice(k,Math.ceil((j+1)*arr.length/n))),z=Math.max(4,Math.min(1,top)*h);
  rect(x+j*w/n,y-z/2,3.5,z,1.72,j/n<=progress?ice:'#383f52')
 }
}
async function sounds(t){
 if(t<64.35||t>=74){
  const u=t<64.35?f(t,60,62.5):f(t,74,77.3),ps=grp(0),map=fit(ps,1124,213,515,514);
  const early=t<64.35;
  L('把抬笔的移动也画进去',100,219,38,dim);
  headings(early?'多出来的线，':'切开之后，',early?'从哪来？':'字就清楚了。',94,380,96);
  L(early?'虚线标出笔离开屏幕时的移动。':'停顿、转向和触屏声共同决定分段。',104,697,37,dim);
  trace(ps,early?mix(.534,1.54,u):1.54,map,12,typegrad(1124,500),false,false);
  for(let i=0;i<3;i++){
   const next=ps[i+1],p=map(ps[i].p.at(-1)),b=map(next.p[0]);
   if(early&&mix(.534,1.54,u)<next.st)continue;
   c.save();c.globalAlpha=early?1:1-f(u,.10+i*.26,.34+i*.26);
   line([p,b],'#e6b893',5,[9,10]);c.restore()
  }
  if(!early)reveal((t-77)/.47,()=>{L('94 段连续动作',104,820,48,ice,1);L('17 组字词',609,820,48,violet,1)});
  return
 }
 const q=clamp((t-66.57)/2.46),tm=q*2.46;
 await phone(tm,104,97,441,784,4);
 L('原片开头  2.46 秒',662,195,34,dim);L(t<69.2?'听见这几声了吗？':'一次轻响，一条线索。',650,320,79,ink,1);
 const x=658,w=1122;bars(D.wave.slice(0,246),x,590,w,280,q);
 if(q>0)line([[x+w*q,415],[x+w*q,752]],ink,2.4);
 for(let v of D.taps.filter(v=>v<=tm)){let xx=x+w*v/2.46;dot(xx,785,7,violet)}
 if(t>69.22)reveal((t-69.2)/.45,()=>L('全片 88 个强候选。声响和笔画并非一一对应。',662,856,34,dim))
}
async function three(t){
 const last=t>=100,u=last?t-100:t-80,g=last?16:0,ps=grp(g);
 const begin=ps[0].st,end=ps.at(-1).en,tm=clamp(begin+u/16,begin,end+.026),hold=tm>end,hit=S.sample(tm,g);
 if(last&&u>=10){
  let k=sw(f(u,10,19));
  if(u<15){
   L('“能力”的最后一个字。',97,201,63,ink,1);L('力',149,480,275,typegrad(149,324),1);
   L('47.228 秒起，先横折钩，再撇。',110,803,36,dim);
   S.draw(c,{x:689,y:3,w:1180,h:945,t:end,group:g,zoom:.94,elevation:.28+1.1*k,orbit:.68-k*.32});
  }else{
   S.draw(c,{x:0,y:0,w:987,h:925,t:1.54,group:0,zoom:.90,orbit:.87-k*.8,elevation:.77});
   headings('动作可以演示，','深度还要估计。',1020,351,85,19);L('我没有平板的触控数据。',1030,649,38,dim);L('笔的高度和机位角度用于示意。',1030,714,36,dim)
  }
  return
 }
 top(last?'最后两笔 · “能力”的“力”':'一秒，放慢十六倍。','原片  '+timeText(tm)+'    /    '+(hold?'定格':'1 / 16 ×'));
 const cam=.14+.18*sw(f(u,0,4))+(last?.37:.38)*sw(f(u,4,9))+(last?0:.37*sw(f(u,9,18)));
 const idx=await phone(tm,83,188,386,636,4,[0,93,720,1186],31);
 let p=S.draw(c,{x:475,y:100,w:842,h:695,t:tm,group:g,orbit:1.12-.70*sw(u/14),elevation:cam,zoom:.95});
 const map=fit(ps,1380,270,380,402),state=hold?'定格':hit.down?'落笔':'提笔';
 const a=ps.findIndex(p=>tm>=p.st&&tm<=p.en);
 line([[1336,183],[1336,805]],hair,1.4);
 trace(ps,tm,map,10,typegrad(1350,432),true);
 if(!hit.down&&!hold){
   const first=ps.flatMap(p=>p.p),aa=first.map(p=>p[0]),bb=first.map(p=>p[1]),k=Math.min(97/(Math.max(...aa)-Math.min(...aa)),71/(Math.max(...bb)-Math.min(...bb)));
   const loc=map([(hit.pos[0]+12)/k+(Math.max(...aa)+Math.min(...aa))/2,(hit.pos[1]-11)/k+(Math.max(...bb)+Math.min(...bb))/2]);dot(...loc,9,violet)
 }
 cap('手机侧拍',276,876,32);cap('空间示意  ·  '+(cam<.45?'侧视':'斜视'),891,876,32);cap('俯视轨迹  ·  '+state,1568,876,32);
 const x=610,w=579;line([[x,786],[x+w,786]],hair,4);for(let p of ps)line([[x+w*f(p.st,begin,end),786],[x+w*f(p.en,begin,end),786]],ice,5);
 dot(x+w*f(tm,begin,end),786,10,ink);
 if(hold&&!last)reveal((t-96.2)/.65,()=>L('Hi',1566,751,68,ice,1,'center',num));
}
function answer(t){
 if(t<180){
  top('我的第一次回答','核对原稿之前');
  const text=['Hi, this is a test.','这是一个测试。','看看 Codex 的能力。'];
  text.forEach((q,i)=>reveal((t-170.33-i*.77)/.8,()=>{
   tag(str3(i+1),124,294+198*i,muted);L(q,231,281+198*i,97,i===2?typegrad(234,936):ink,1);
   line([[128,395+198*i],[1770,395+198*i]],hair,1.6)
  }));
  reveal((t-172.75)/.6,()=>L('“的能力”  把握较低',1764,687,34,dim,0,'right'));
 }else if(t<185){
  const m=sw(f(t,180,185));
  L('后来收到的',106,327,75,dim);L('原稿截图。',96,453,105,ink,1);L('Goodnotes',109,621,41,ice,1,'left',num);tag('2360 × 1640',108,689);
  img(original,683,144,1130,700,36,[192+66*m,402+40*m,1534-178*m,(1534-178*m)*700/1130]);
 }else if(t<190){
  top('三行文字都对上了。','标点是我补的');
  ['Hi this is a test','这是一个测试','看看 Codex 的能力'].forEach((s,i)=>{
   L(s,111,277+207*i,67,ink,1);
   img(original,912,178+207*i,877,185,24,[[299,478,1223,245],[279,690,1168,275],[301,950,1200,274]][i]);
   line([[107,382+207*i],[1798,382+207*i]],hair,1);
  });
  reveal((t-186.2)/.55,()=>L('我多写了一个逗号、一个英文句点和两个中文句号。',109,881,38,ice));
 }else if(t<195){
  top('同一个“看”','字形仍有偏差');
  const p=grp(11);trace(p,mix(35.246,37.183,f(t,190,192.9)),fit(p,303,208,410,504),13,ice);
  img(original,1234,190,368,527,34,[281,986,166,237]);
  line([[960,198],[960,810]],hair,2);cap('根据录像推算',512,844);cap('原稿局部',1418,844);
 }else{
  L('这次，我用到了',952,203,45,dim,0,'center');
  const parts=['笔杆动作','触屏声','人工分段','上下文'];
  parts.forEach((s,i)=>reveal((t-195-i*.19)/.55,()=>{L(s,322+427*i,407,68,i%2?ice:ink,1,'center');if(i<3)L('+',538+i*427,408,57,muted,0,'center',num)}));
  line([[138,557],[1784,557]],hair,2);reveal((t-196.48)/.8,()=>{L('关掉声音，还能猜对吗？',960,711,84,typegrad(483,954),1,'center');cap('一次实验，还回答不了这个问题。',960,841,33)});
 }
}


const images={};
const Media={
  old:path.join(root,'assets/v1-sample.jpg'),
  v2:'v2.png',v1clip:'clip.png',band:'band.png',v2shot:'original.png',
  first:'first.png',plot:'plot.png',sync:'sync.png',v3:'comparison.jpg',tel:'detail.jpg'
};


function legend(x,y,label,color=ice){dot(x,y,7,color);L(label,x+24,y,30,ink)}
function pane(x,y,w,h,opt){c.save();rect(x,y,w,h,24);c.clip();InkCompare.draw(c,original,{x,y,w,h,...opt});c.restore()}
function compare(s,solo=false){
 const alpha=.94*sw(f(s,1.2,3.92))*(1-.92*sw(f(s,5.5,6.88))+.92*sw(f(s,7.3,9.61)));
 const w=1060,h=676,x=764,y=149;
 top('原稿和推算，叠在一起看。','按字词等比缩放并居中');
 pane(x,y,w,h,{stack:true,alpha});
 legend(113,276,'灰白  /  后来收到的截图','#e3e3e5');
 legend(113,352,'蓝色  /  根据录像推算','#70cfff');
 L('推算层透明度',103,514,35,dim);
 L(Math.round(100*alpha)+'%',103,622,96,ice,1,'left',num);
 line([[112,724],[633,724]],hair,6);line([[112,724],[112+521*alpha,724]],ice,6);dot(112+521*alpha,724,13,ink);
 L('单独对齐 17 组字词，宽高比例不变。',106,847,32,dim);
 if(solo)L('这张截图只用于核对。三行文字相符，字形和标点有差别。',960,987,37,ink,0,'center')
}
function look(s,moving=false){
 let a=sw(f(s,.37,2.6))*(1-.82*sw(f(s,3.48,4.79))+.82*sw(f(s,5.1,6.8)));
 top('把第一个“看”放大。','同一个字，三种看法');
 const g=grp(11);
 trace(g,38,fit(g,160,230,360,487),14,'#70cfff',false);
 pane(777,186,362,574,{group:11,alpha:0});
 if(!moving)pane(1394,186,362,574,{group:11,alpha:a});
 L('+',649,470,66,muted);L('=',1246,470,66,muted);
 cap('根据录像推算',340,830,37);cap('原稿局部',957,830,37);cap('两层对齐',1574,830,37);
 if(s>4.6)reveal((s-4.6)/.6,()=>{L('字形仍有偏差',1574,902,29,ice,1,'center')});
}
// First handwritten movement. Crop bounds do not chase the pen.
async function macro(t){
 const s=t-80;
 const start=D.frames[16],turn=D.frames[21],end=D.frames[28];
 const u=sw(f(s,.7,3.35));
 let a=s<4.2?16:s<9?Math.round(mix(16,21,f(s,4.2,8.6))):s<14.5?21:Math.round(mix(21,28,f(s,14.5,18.7)));
 const source=D.frames[a];
 const cx=mix(0,268,u),cy=mix(0,545,u),cw=mix(720,368,u),ch=mix(1280,262,u);
 const h=752,w=h*cw/ch;
 const x=108+(1056-w)/2,y=140;
 const map=p=>[x+(p[1]-cx)*w/cw,y+(p[2]-cy)*h/ch];
 await phone(source[0],x,y,w,h,0,[cx,cy,cw,ch],32);
 const A=map(start),B=map(turn),C=map(source);
 if(s<4){
  const zoom=sw(f(s,.05,1.04))*(1-sw(f(s,2.02,3.44)));
  c.save();c.globalAlpha=zoom;const xx=x+(298-cx)*w/cw,yy=y+(574-cy)*h/ch;
  rect(xx,yy,w*287/cw,h*208/ch,8,null,ink,3);c.restore()
 }
 if(s>=3.34){
  let pts=D.frames.slice(16,a+1).map(map);
  line(pts,'#0d2044cf',9);line(pts,'#7dccff',4.7);
  dot(...A,15,'#183b78');dot(...A,10,'#5eb9ff');
  if(a>=21){dot(...B,14,'#1a2444');dot(...B,9,violet)}
  dot(...C,12,'#061325');dot(...C,8,ink);
  if(s>=9&&s<14.65){
   const y0=241;
   for(let P of [A,B])line([P,[P[0],y0]],'#152543cc',2.5,[6,5]);
   arrow(A[0],y0,B[0],y0,'#101c36',4.5);
   rect(B[0]-9,y0-69,A[0]-B[0]+18,52,16,'#070f22df');L('54.35 px',(B[0]+A[0])/2,y0-43,27,ink,1,'center',mono)
  }
 }
 tag('手机实拍     /     固定取景',107,75,ice);tag('原片  '+timeText(source[0])+'    ·    '+a+' 帧',1810,76,dim,'right');
 if(s<4.2){
  headings('这一下，','有多快？',1222,330,86);
  L('先把实拍放大。',1229,634,40,dim)
 }else if(s<9.1){
  L('盯住笔尾。',1215,334,87,ink,1);
  legend(1237,516,'蓝点是起点','#66bcff');legend(1237,598,'白点是当前帧',ink);
  L('镜头位置不跟随笔移动。',1227,770,32,dim)
 }else if(s<14.65){
  L('向左移动',1220,290,62,ink,1);
  L('54.35',1217,438,135,typegrad(1210,455),1,'left',num);L('像素',1623,457,43,ice);
  tag('497.74  −  443.39',1228,589,dim,'left',36);L('16 帧  →  21 帧',1232,734,39,ink)
 }else{
  L('然后折返。',1224,278,78,ink,1);
  const pts=D.frames.slice(16,a+1).map(p=>[1247+(p[1]-440)*8,489+(p[2]-650)*4.2]);
  line(pts,ice,5);dot(...pts[0],8,'#7dbaf8');dot(...pts.at(-1),9,ink);
  L('整段动作只有 0.40 秒',1229,751,42,ice,1);
  tag('16  →  21  →  28  帧',1231,830,dim)
 }
}

let bandZoom;
function contrastFrame(){
 if(!bandZoom){
  bandZoom=createCanvas(380,214);let cc=bandZoom.getContext('2d');
  cc.drawImage(images.band,1500,354,380,214,0,0,380,214);
  const d=cc.getImageData(0,0,380,214);
  for(let i=0;i<d.data.length;i+=4){
   let a=Math.round(.299*d.data[i]+.587*d.data[i+1]+.114*d.data[i+2]);
   d.data[i]=d.data[i+1]=d.data[i+2]=Math.min(250,Math.max(0,18+(a-20)*17));
  }
  cc.putImageData(d,0,0);
 }
 return bandZoom
}
function tile(im,x,y,w,r=24){img(im,x,y,w,w*im.height/im.width,r);rect(x,y,w,w*im.height/im.width,r,null,'#494c5866',1.6)}
function labels(s,ls,x,y,sz=54){
 ls.forEach((v,i)=>reveal((s-.16*i)/.61,()=>L(v,x,y+i*(sz+20),sz,i===ls.length-1?ice:ink,1)));
}
function promptBlock(t,n,head,ss,x,y,w){
 reveal(t/.65,()=>{
  rect(x,y,w,233,31,panel,hair);tag(n+'   /   '+head,x+47,y+48,ice,'left',28);
  ss.forEach((q,i)=>L(q,x+45,y+116+i*59,40,ink));
 })
}
async function making(t){
 if(t<242.12){
  let u=sw(f(t,229.2,231.87)),v=sw(f(t,235.16,237.38));
  c.save();c.globalAlpha=1-sw(f(t,228.72,230.15));look(8.65,true);c.restore();
  const x=mix(1394,829,u),y=mix(186,246,u),w=mix(362,262,u),h=mix(574,416,u);
  c.save();c.globalAlpha=1-v;
  pane(x,y,w,h,{group:11,alpha:1});
  c.save();c.globalAlpha*=sw(f(t,230.27,231.92));
  await phone(36.58,251,246,234,416,4);cap('一段录像',368,741,38);cap('一次核对',960,741,38);
  arrow(565,454,752,454,muted,3);arrow(1168,454,1354,454,muted,3);
  tile(images.tel,1407,323,412);tile(images.v3,1365,366,401);
  cap('一部影片',1540,741,38);
  L('这些画面是怎么来的？',960,120,64,typegrad(421,1098),1,'center');
  c.restore();c.restore();
  if(t>235.16){
   c.save();c.globalAlpha=v;
   const tm=mix(36.58,.54,sw(f(t,235.24,238.84)));
   await phone(tm,mix(251,120,v),mix(246,135,v),mix(234,410,v),mix(416,729,v),4);
   const r=sw(f(t,236,239));line([[641,747],[1743,747]],hair,3);dot(1743-1102*r,747,10,ink);
   tag('原片  '+timeText(tm),642,804,dim);tag('回到第一次提问',1745,804,ice,'right');
   tag('第二部分    /    制作复盘',648,233,ice,'left',34);
   headings('从一句提问，','到三版影片。',633,398,112,22);
   c.restore()
  }
  return
 }
 if(t<252.57){
  let a=t-242.12,after=t>=247.55;
  top('第一次对话','只收到一段录像');
  tag(after?'02   /   同步回放':'01   /   首次轨迹',110,282,ice);
  if(!after){
   labels(a,['“你看看能不能','研究出我写的','是什么”'],104,422,66);
   tile(images.plot,790,148,1010);
   L('提问原文节选',109,784,30,dim);
  }else{
   labels(t-247.55,['把回放拖回去，','能对上吗？'],104,414,65);
   tag('原片  00:42.12',109,734,dim);
   tile(images.first,738,207,1074);
   const u=sw(f(t,248.5,251.3));
   line([[753,854],[1790,854]],hair,4);line([[753,854],[753+1037*.837*u,854]],ice,5);dot(753+1037*.837*u,854,10,ink);
  }
  return
 }
 if(t<259.14){
  const a=t-252.57;
  top('第二次对话','收到原稿截图之后');
  let items=[['整理项目','“不要直接放在 coding根目录”'],['保存证据','“全部写进一个 Markdown”'],['做成网页和影片','“最好以这种动画可视化的形式在网页和视频里都展示出来”']];
  tag('追加要求    /    原话节选',110,200,ice);
  items.forEach(([label,v],i)=>reveal((a-.32-i*1.24)/.68,()=>{
   let y=348+193*i;line([[112,y-92],[1800,y-92]],hair,1.6);
   L('0'+(i+1),114,y,39,muted,0,'left',mono);
   L(label,214,y,50,ink,1);L(v,696,y,i===2?39:47,ice)
  }));
  return
 }
 if(t<265.27){
  const p=grp(13),a=t-259.14,q=mix(39.94,42.14,f(a,.42,5.14));
  top('给每一段动作记下时间。','原片  '+timeText(q));
  tag('Codex   /   6 段动作',141,222,ice,'left',32);
  trace(p,q,fit(p,126,317,791,414),12,ice);
  line([[993,210],[993,834]],hair,1.6);
  tag('段落',1093,211,dim);tag('起点（秒）',1266,211,dim);tag('终点（秒）',1560,211,dim);
  p.forEach((r,i)=>{
   const y=319+i*91,col=q<r.st?muted:q>r.en?ink:ice;
   if(r.st<=q&&r.en>=q)rect(1062,y-41,689,80,16,'#192638');
   tag('0'+(i+1),1099,y,col,'left',30);tag(r.st.toFixed(3),1265,y,col,'left',37);tag(r.en.toFixed(3),1559,y,col,'left',37);
  });
  return
 }
 if(t<271.41){
  const a=t-265.27,q=39.95+1.64*sw(f(a,.18,4.62));
  top('用同一份记录驱动网页和影片。','原片  '+timeText(q));
  const u=sw(f(a,.32,2.4));
  c.save();c.globalAlpha=1-u;tile(images.sync,392,147,1136);c.restore();
  c.save();c.globalAlpha=u;
  await phone(q,112,180,354,629,4);
  S.draw(c,{x:494,y:109,w:689,h:656,t:q,group:13,orbit:.8-u*.6,elevation:.78,zoom:.88});
  let p=grp(13);trace(p,q,fit(p,1254,276,505,381),11,ice);line([[559,811],[1796,811]],hair,4);
  line([[559,811],[559+1237*q/50.325,811]],ice,4);dot(559+1237*q/50.325,811,11,ink);
  tag('00:00',559,866);tag('00:50',1796,866,dim,'right');
  c.restore();return
 }
 if(t<282.57){
  if(t<276.86){
   top('第一版    /    01:34','画面中的旧字幕保留原样');
   tile(images.v1clip,103,163,1161);
   labels(t-271.41,['画面太小，','时间也太短。'],1324,398,60);
   reveal((t-273)/.8,()=>{rect(103+1161*.055,163+653*.278,1161*.493,653*.502,17,null,ice,4)});
  }else{
   top('重新剪辑    /    整段回放','原片全长 50.325 秒');
   c.save();c.translate(27,163);c.scale(.73,.73);await replay(41.78+t-276.86);c.restore();
   tag('反馈原话',1416,308,ice);labels(t-276.86,['“那个笔记回放','也能放进去”'],1395,436,49);
   L('实拍持续到最后一笔。',1405,692,35,dim)
  }
  return
 }
 if(t<298.72){
  let a=t-282.57;
  if(t<287.71){
   top('第一版    /    片头','原话节选');
   tag('视觉方向',106,240,dim);labels(a,['“深色苹果风、','科技风”'],95,385,66);
   rect(111,698,76,33,16,'#dfff35');L('当时选的荧光绿',209,714,32,dim);
   tile(images.old,737,198,1088);
  }else if(t<293.16){
   top('看完第一版，他指出了两个问题。','反馈原话');
   tile(images.band,997,252,824);
   labels(t-287.71,['“我觉得这个视频的绿色','不是很好看”'],107,321,58);
   reveal((t-290)/.73,()=>{L('“一分四十二秒这个地方”',110,624,53,ink,1);tag('01:42  /  画面右侧',115,750,ice,'left',34);rect(1640,387,167,227,13,null,ice,4)});
  }else{
   top('01:42    /    背景细节','第一版影片截帧');
   const u=sw(f(t,293.32,295.49)),w=1098,h=618;
   img(images.band,112,190,w,h,22,[1500*u,354*u,1920-1540*u,1080-866*u]);
   c.save(); c.globalAlpha=sw(f(t,295.5,296.55));img(contrastFrame(),112,190,w,h,22);
   L('放大对比度   /   标线取样处为第 460 行（从 0 计）',119,859,31,dim);
   line([[112,496],[1210,496]],ice,1.6,[12,9]);c.restore();
   labels(t-293.16,['深浅变化，','成了台阶。'],1262,286,66);
   reveal((t-295.3)/.8,()=>{
    L('取右侧一行 380 个像素',1266,573,34,dim);
    let widths=[30,37,37,73,37,37,73,37,19];
    let left=1270;
    for(let k=0;k<9;k++){let r=widths[k]*1.34;c.fillStyle='rgb('+(207-18*k)+','+(218-18*k)+','+(231-18*k)+')';c.fillRect(left,655,r+.3,57);left+=r}
    L('9 级灰度  ·  增强示意',1266,777,34,ice);
   })
  }
  return
 }
 if(t<304.13){
  top('从第一版到第二版','去掉背景渐变');
  const u=sw(f(t,299.45,303));
  const x=332,w=1256,h=w*9/16,y=168;
  tile(images.old,x,y,w);c.save();c.beginPath();c.rect(x,y,w*u,h);c.clip();tile(images.v2,x,y,w);c.restore();
  if(u>0&&u<1)line([[x+w*u,y-17],[x+w*u,y+h+17]],ink,3);
  tag('第二版',126,489,ice);tag('第一版',1680,489,dim);return
 }
 if(t<316.3){
  const u=sw(f(t,309.7,311.7));
  top('同一张截图，谁发给了谁？','旁白视角');
  const x=99,y=210,w=905;
  tile(images.band,x,y,w);
  c.save();c.globalAlpha=u;tile(images.v2shot,x,y,w);c.restore();
  c.save();c.globalAlpha=1-u;
  tag('第一版   /   01:42',1080,264,dim);
  labels(t-304.13,['“这时，我才把平板上的','原稿截图发了过去。”'],1066,419,60);
  c.restore();
  c.save();c.globalAlpha=u;
  tag('第二版   /   03:02',1080,264,ice);
  labels(t-309.55,['“直到我交出答案，','才收到这张平板截图。”'],1066,419,61);
  c.restore();
  L('书写者',1095,697,38,ink,1);arrow(1258,696,1557,696,ice);tag('原稿',1407,649,dim,'center');
  L('Codex',1620,694,43,ice,1,'left',num);
  reveal((t-311.5)/.64,()=>L('反馈原话    “你的我应该是Codex是第一人称”',110,855,37,dim));
  return
 }
 if(t<321.56){
  top('听完第二版','反馈原话');
  const a=t-316.3;
  const n=158;
  for(let i=0;i<n;i++){
   let x=127+i*10.5,h=2+99*Math.pow(Math.abs(Math.sin(i*.172)*Math.cos(i*.068)*Math.sin(i*.717)),.5);
   line([[x,330-h],[x,330+h]],a*49>i?ice:hair,5)
  }
  L('“这个人声太慢了”',959,608,108,typegrad(351,1218),1,'center');
  reveal((a-1.43)/.65,()=>cap('“你去看一下那个AI破解文字马赛克那边现在生成的视频”',960,817,40));return
 }
 if(t<333.39){
  top('同一位女声，停顿差了多少？','本机语音库   /   Serena');
  const s=t-321.56;
  const arr=[['马赛克实验',.52,ice],['猜字第二版',1.24,violet]];
  tag('两句之间的停顿中位数',122,209,dim);
  arr.forEach(([label,time,col],i)=>{
   let y=398+i*212;
   L(label,111,y,51,ink,1);
   let x1=797,x2=x1+time*386;
   for(let j=0;j<143;j++){
    let x=458+j*7.6;let h=2+51*Math.abs(Math.cos(j*.9)*Math.sin(j*.31))**.66;
    if(x>x1&&x<x2)continue;
    line([[x,y-h],[x,y+h]],col,4)
   }
   line([[x1,y],[x2,y]],hair,3);line([[x1,y-18],[x1,y+18]],col,2.5);line([[x2,y-18],[x2,y+18]],col,2.5);
   let z=sw(f(s,1.2+i*.62,3.8+i*.62));
   line([[x1,y],[x1+(x2-x1)*z,y]],col,3);
   tag(time.toFixed(2)+' 秒',1796,y,col,'right',48)
  });
  if(t<327.22)cap('按人声起止时间统计   ·   波形为示意',960,816,34);
  else reveal((t-327.22)/.6,()=>{L('第三版',112,818,48,ice,1);L('缩短句间空白，按每句话的长度调整镜头。',456,818,45,ink)});
  return
 }
 if(t<339.56){
  top('把反馈落实到画面里。','第三版新增    /    本片时间');
  for(let j=0;j<2;j++)reveal((t-333.39-j*.79)/.91,()=>{
   const a=104+883*j;
   tag(j?'04:04    /    原稿叠图':'01:30    /    笔尾特写',a,234,ice);
   tile(j?images.v3:images.tel,a,305,825);
   L(j?'“把我实际给你的这个原文件去和它叠上去”':'“看清楚我的手机侧拍实际上笔的这个动作”',a,845,35,ink)
  });return
 }
 if(t<345.64){
  top('轮到你了。','先保留答案');
  await phone(.54+((t-339.56)*.34),134,149,413,734,0);
  const items=[['固定手机','从侧面拍，让笔杆留在画面里。'],['藏好答案','笔尖和字都放到镜头外。'],['保留声音','别读出答案，让手机录到碰屏声。']];
  items.forEach(([q,r],j)=>reveal((t-339.56-j*.98)/.75,()=>{
   const y=252+j*233;tag('0'+(j+1),721,y,ice,'left',35);
   L(q,831,y,58,ink,1);L(r,835,y+83,41,dim);
  }));return
 }
 let u=sw(f(t,356.2,357.22));
 c.save();c.globalAlpha=1-u;
 top('在 Codex 里，分两次发送。','练习示例    /    根据对话改写');
 promptBlock(t-345.64,'01','只附侧拍视频',['请根据这段侧拍猜我写了什么，标出时间和不确定的地方。','说明画面、声音和上下文各自提供了哪些线索。'],161,186,1598);
 promptBlock(t-347.99,'02','等我回答后，再附原稿截图',['这是原稿截图。请保留首次猜测，逐行叠加对照，','把标点差异单独列出来。'],161,468,1598);
 L('在网页里复制这两段话，或下载完整的四步练习。',166,836,36,dim);
 c.restore();
 c.save();c.globalAlpha=u*(1-sw(f(t,359.37,360)));
 S.draw(c,{x:827,y:0,w:1098,h:956,t:mix(.53,1.54,f(t,356.58,359.53)),group:0,orbit:.74-.22*u,elevation:.64,zoom:.91});
 tag('CODEX   /   笔尖之外',118,246,ice,'left',33);
 headings('下一段录像，','你打算写什么？',106,423,93,25);
 c.restore();
}

async function story(t,cover){
 if(t<20)await start(t,cover);
 else if(t<40)await track(t);
 else if(t<50)pivot(t);
 else if(t<60)await project(t);
 else if(t<80)await sounds(t);
 else if(t<100)await macro(t);
 else if(t<140)await three(t-20);
 else if(t<210)answer(t-20);
 else if(t<220)compare(t-210);
 else if(t<228.6)look(t-220);
 else await making(t);
}
async function main(){
  const [mode,...args]=process.argv.slice(2);
  const solo=mode==='replay';
  if(!['still','film','clip','replay'].includes(mode))
    throw Error('用法：node film.cjs still 秒数... | clip 起始秒 结束秒 | film | replay');
  original=await loadImage(path.join(root,'原始输入/IMG_1896.PNG'));
  for(const [key,file] of Object.entries(Media)){
    images[key]=await loadImage(path.isAbsolute(file)?file:path.join(__dirname,'history',file));
  }
  async function frame(seconds){
    c.save();c.fillStyle=bg;c.fillRect(0,0,W,H);
    if(solo){
      if(seconds<50.333)await replay(seconds,true);
      else compare(seconds-50.333,true);
    }else{
      const t=camera(seconds);
      if(t>=140&&t<190.333)await replay(t-140);
      else await story(t,false);
    }
    c.restore();
  }
  if(mode==='still'){
    if(!args.length)throw Error('请指定成片的时间位置，单位为秒');
    for(const t of args.map(Number)){
      if(!(t>=0&&t<400))throw Error('时间超出成片范围');
      await frame(t);
      fs.writeFileSync(path.join(work,t+'.jpg'),cv.toBuffer('image/jpeg',95));
    }
    return;
  }

  const clip=mode==='clip';
  const begin=clip?Math.round(Number(args[0])*FPS):0;
  const end=clip?Math.round(Number(args[1])*FPS):solo?1870:12000;
  if(!(begin>=0&&begin<end&&end<=12000))throw Error('请指定 0 到 400 秒以内的起止时间');
  if(!clip||end-begin>FPS)prepare();
  const output=path.join(work,clip?'clip-'+begin+'-'+end+'.mp4':mode+'.mp4');
  const offset=String(begin/FPS);
  // 以成片时间烧录字幕，再把截取片段的起始时间归零。
  const videoFilter=solo?[]:['-vf','setpts=PTS+'+offset+'/TB,ass=captions.ass,setpts=PTS-'+offset+'/TB'];
  const audio=solo?path.join(root,'assets/recording.mp4'):path.join(root,'交付/看笔杆猜字.mp4');
  const audioOptions=solo?['-af','apad','-c:a','aac','-b:a','192k']:
      clip?['-c:a','aac','-b:a','256k']:['-c:a','copy'];
  const encoder=cp.spawn('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgba',
      '-s','1920x1080','-r',String(FPS),'-i','pipe:0','-ss',offset,'-i',audio,
      '-map','0:v:0','-map','1:a:0','-map_metadata','-1','-map_chapters','-1',
      ...videoFilter,...audioOptions,'-c:v','libx264','-crf','15','-preset','fast','-threads','6',
      '-pix_fmt','yuv420p','-movflags','+faststart','-t',String((end-begin)/FPS),'-y',output],
      {cwd:__dirname,windowsHide:true,stdio:['pipe','inherit','inherit']});
  const done=once(encoder,'close');
  let writeError;
  encoder.stdin.on('error',err=>{writeError=err});
  try{
    for(let i=begin;i<end;i++){
      await frame(i/FPS);
      if(writeError)throw writeError;
      if(!encoder.stdin.write(cv.data()))await once(encoder.stdin,'drain');
      if((i-begin+1)%300===0)console.log(i-begin+1,'/',end-begin);
    }
  }finally{
    encoder.stdin.end();
  }
  const [code]=await done;
  if(code||writeError)throw writeError||Error('FFmpeg 退出码 '+code);
  console.log(output);
}
main().catch(e=>{console.error(e);process.exitCode=1});
