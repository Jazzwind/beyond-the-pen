// Shared model for the film and browser. World units visualise motion only.
// The measured frame slope drives the projected barrel direction. Contact is
// chosen from the published segments, while height in air is illustrative.
(function(root){
'use strict';
const D=root.EXP, pi=Math.PI, sq=Math.sqrt, cos=Math.cos,sin=Math.sin, clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x)), lerp=(a,b,t)=>a+(b-a)*t,
  vMix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t)), smooth=x=>x*x*(3-2*x);
const groups=D.groups.map((g,i)=>{
 const parts=D.paths.filter(p=>p.group===i), p=parts.flatMap(x=>x.p), X=p.map(a=>a[0]),Y=p.map(a=>a[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),s=Math.min(97/Math.max(1,x1-x0),71/Math.max(1,y1-y0));
 return {parts,start:g[1],end:g[2],local:a=>[(a[0]-(x0+x1)/2)*s-12,(a[1]-(y0+y1)/2)*s+11,0]};
});
function at(t){
 let a=0,b=D.frames.length-1;
 while(b-a>1){let k=(a+b)>>1;if(D.frames[k][0]<=t)a=k;else b=k}
 return vMix(D.frames[a],D.frames[b],clamp((t-D.frames[a][0])/(D.frames[b][0]-D.frames[a][0])));
}
function point(p,t){
 const u=clamp((t-p.st)/(p.en-p.st))*(p.p.length-1),k=Math.min(Math.floor(u),p.p.length-2);
 return vMix(p.p[k],p.p[k+1],u-k)
}
function sample(t,fixed){
 const row=at(t);
 let i=fixed??0;
 if(fixed==null)while(i+1<groups.length&&t>=(groups[i].end+groups[i+1].start)/2)i++;
 const g=groups[i],ps=g.parts,next=ps.findIndex(p=>t<=p.en);
 let pos,down=false;
 if(next<0){pos=g.local(ps.at(-1).p.at(-1));pos[2]=Math.min(1,(t-g.end)*10)*8}
 else if(t>=ps[next].st){pos=g.local(point(ps[next],t));down=true}
 else if(!next){pos=g.local(ps[0].p[0]);pos[2]=Math.min(1,(g.start-t)*10)*8}
 else{const a=ps[next-1],b=ps[next],u=clamp((t-a.en)/(b.st-a.en));pos=g.local(vMix(a.p.at(-1),b.p[0],smooth(u)));pos[2]=8*sin(u*pi)}
 return {row,group:i,pos,down,parts:ps,local:g.local}
}
function draw(c,o){
 const {x=0,y=0,w,h,t=1.54,view='angle',orbit=0,zoom=1,lock=false}=o;
 const {row,group,pos,down,parts,local}=sample(t,o.group);
 const yaw=({angle:-.43,side:-.12,top:0}[view]??-.43)+orbit;
 const el=o.elevation??({angle:.66,side:.28,top:pi/2}[view]??.66);
 const co=cos(yaw),si=sin(yaw),cs=cos(el),sn=sin(el);
 const K=clamp(-row[3],.14,1.1), l=137/Math.hypot(1,K,.29), dir=[K*l,-.29*l,l], tail=pos.map((a,i)=>a+dir[i]);
 const center=lock?pos:[0,0,view==='top'?0:view==='side'?38:34], dis=550;
 const size=zoom*Math.min(w/303,h/(view==='top'?186:view==='side'?190:220));
 const px=x+w*(lock?.46:.5),py=y+h*(lock?.62:.49);
 function P(q){
  const X=q[0]-center[0],Y=q[1]-center[1],Z=(q[2]||0)-center[2],d=si*X+co*Y,k=dis*size/(dis-d*cs-Z*sn);
  return [px+(co*X-si*Y)*k,py+(sn*d-cs*Z)*k]
 }
 const tip=P(pos), end=P(tail);
 function path(a,close=true){c.beginPath();c.moveTo(a[0][0],a[0][1]);for(let i=1;i<a.length;i++)c.lineTo(a[i][0],a[i][1]);if(close)c.closePath()}
 function fill(a,col){path(a);c.fillStyle=col;c.fill()}
 function line(a,col,sw=1){if(a.length<2)return;path(a,false);c.strokeStyle=col;c.lineWidth=sw;c.stroke()}
 function spot(a,r,col){c.beginPath();c.arc(...a,r,0,pi*2);c.fillStyle=col;c.fill()}
 function grad(A,B,v){const g=c.createLinearGradient(...A,...B);v.forEach((q,i)=>Array.isArray(q)?g.addColorStop(...q):g.addColorStop(i/(v.length-1),q));return g}
 function rect(W,H,r,z){let a=[];for(let k=0;k<4;k++){
   const u=k===0||k===3?W-r:r-W,v=k<2?H-r:r-H;
   for(let j=0;j<=10;j++){const th=(k+j/10)*pi/2;a.push(P([u+r*cos(th),v+r*sin(th),z]))}
 }return a}
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.lineCap='round';c.lineJoin='round';
 const rim=rect(119,81,11,0),base=rect(119,81,11,-5.7);
 const xs=rim.map(p=>p[0]),ys=rim.map(p=>p[1]),L=Math.min(...xs),R=Math.max(...xs),T=Math.min(...ys),B=Math.max(...ys);
 const silver=grad([L,T],[R,B],['#383c49','#aeb5c2','#606878','#292c34','#6e7385','#444958','#c5c8d6','#484d5b','#777d8a']);
 fill(base,'#181b23');line(base.concat([base[0]]),'#6c7284',Math.max(.5,.36*size));
 for(let j=0;j<rim.length;j++){let k=(j+1)%rim.length;fill([base[j],base[k],rim[k],rim[j]],silver)}
 fill(rect(119,81,11,-4.96),silver);
 fill(rim,grad([L,T],[R,B],['#cbd0df','#535d78','#eef4ff','#787f91','#404554','#dde5fe','#58616e']));
 fill(rect(118.25,80.25,10.4,.08),'#050609');
 line([P([-20,81,-2.3]),P([-15,81,-2.3])],'#13151e',1.4*size);
 for(let j=0;j<10;j++)spot(P([54+2.25*j,81,-2.6]),size*.59,'#151722');
 const glass=rect(111.7,73.7,6.8,.11);
 const screen=grad(P([-110,74,0]),P([106,-64,0]),[[0,'#17213c'],[.24,'#111622'],[.54,'#161b29'],[.81,'#21263c'],[1,'#2e3454']]);
 fill(glass,screen);line(glass.concat([glass[0]]),'#737f9e73',.36*size);
 spot(P([0,-77,0]),size*1.2,'#20283a');spot(P([.2,-77.2,0]),size*.55,'#384366');
 c.save();path(glass);c.clip();
 if(!o.clean){
  for(let j=-6;j<7;j++)line([P([j*17,-76,0]),P([j*17,76,0])],'#adbcdf22',.24*size);
  for(let j=-4;j<5;j++)line([P([-115,j*17,0]),P([115,j*17,0])],'#adbcdf22',.24*size);
 }
 const contact=P([pos[0],pos[1],0]);
 const shadow=P([pos[0]+dir[0]+dir[2]*.38,pos[1]+dir[1]+dir[2]*.18,0]);
 for(let k=1;k<=4;k++)line([contact,shadow],grad(contact,shadow,['#03051042','#05071100']),size*(3+k*1.25));
 const ink=grad(P([-47,23,0]),P([34,-4,0]),['#9dd8ff','#cadfff','#b8b6ff']);
 for(const p of parts){
  if(t<p.st)break;
  const k=Math.floor(clamp((t-p.st)/(p.en-p.st))*(p.p.length-1)), pts=p.p.slice(0,k+1).map(a=>P(local(a)));
  if(t<p.en)pts.push(P(local(point(p,t))));
  line(pts,ink,Math.max(1,2.05*size));spot(pts[0],size*.94,ink)
 }
 if(pos[2]>.05){c.setLineDash([size,size*1.3]);line([contact,tip],'#bdd1ffa0',size*.55);c.setLineDash([])}
 c.restore();
 if(!o.hidePen){
  const dx=end[0]-tip[0],dy=end[1]-tip[1],len=Math.hypot(dx,dy),q=Math.atan2(dy,dx);
  c.save();c.translate(...tip);c.rotate(q);
  const r=3.86*size,ss=len/137,r2=r*(1+.17*sn),body=grad([0,-r],[0,r],[[0,'#98a0b1'],[.08,'#f7f9ff'],[.28,'#ffffff'],[.59,'#e0e3ec'],[.85,'#a1a8b8'],[.96,'#777f91'],[1,'#d2dbf1']]);
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.2*ss,-.53*size,1*ss,-.7*size);c.lineTo(12.2*ss,-r*.92);c.quadraticCurveTo(13.4*ss,-r,15.8*ss,-r);c.lineTo(len,-r2);
  c.bezierCurveTo(len+r2*1.2,-r2,len+r2*1.2,r2,len,r2);
  c.lineTo(15*ss,r);c.quadraticCurveTo(13.5*ss,r,11.9*ss,r*.9);c.lineTo(.75*ss,.64*size);c.quadraticCurveTo(0,.5*size,0,0);c.closePath();c.fillStyle=body;c.fill();
  line([[5*ss,-1.63*size],[5*ss,1.63*size]],'#858ea3',size*.29);
  line([[14*ss,-r*.94],[14*ss,r*.94]],'#59617588',size*.18);
  line([[17*ss,-r*.55],[len-2*size,-r2*.55]],'#ffffff85',size*.26);
  line([[21*ss,r*.32],[len-4*size,r2*.32]],'#e9edfa63',size*.62);
  c.restore();
  if(down){spot(tip,size*1.79,'#769df9');spot(tip,size*.9,'#f1f7ff')}
 }
 c.restore();
 return {tip,tail:end,down,group,pos};
}
root.PenSpace={draw,sample,point,at};
})(typeof window!='undefined'?window:globalThis);
