// Registration for this screenshot only. Each group has one translation and
// one scale. Original pixels are drawn directly. No rotations or local warping.
(function(root){
'use strict';
const boxes=[[356,578,90,122],[545,563,201,116],[876,530,76,120],[1091,583,65,72],[1235,513,228,122],[323,809,98,136],[497,750,103,191],[676,829,60,15],[816,769,74,148],[985,751,165,149],[1199,703,155,160],[349,1029,71,183],[456,1022,97,186],[623,1021,287,150],[959,1005,115,162],[1146,972,131,193],[1316,965,119,189]];
const crops=[[282,480,1232,222],[282,702,1232,247],[282,949,1232,288]];
const mapped=boxes.map(([left,top,w,h],g)=>{
 const ps=root.EXP.paths.filter(p=>p.group===g),pts=ps.flatMap(p=>p.p);
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
 const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 const scale=Math.min((w-6)/(maxX-minX),(h-6)/(maxY-minY));
 const at=([x,y])=>[left+w/2+scale*(x-(minX+maxX)/2),top+h/2+scale*(y-(minY+maxY)/2)];
 return {group:g,row:ps[0].row,paths:ps.map(p=>p.p.map(at)),scale};
});
function draw(c,image,options){
 const {x=0,y=0,w,h,row=0,alpha=.8,group=-1,stack=false,color='#70cfff'}=options;
 const rect=group>=0?boxes[group]:null;
 const [u,v,W,H]=rect?[rect[0]-18,rect[1]-18,rect[2]+36,rect[3]+36]:stack?[282,470,1232,777]:crops[row];
 const s=Math.min(w/W,h/H),dx=x+(w-W*s)/2,dy=y+(h-H*s)/2;
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 c.fillStyle='#333333';c.fillRect(x,y,w,h);
 c.drawImage(image,u,v,W,H,dx,dy,W*s,H*s);
 c.globalAlpha*=Math.min(1,Math.max(0,alpha));c.strokeStyle=color;c.fillStyle=color;
 c.lineCap='round';c.lineJoin='round';c.lineWidth=Math.max(1.2,s*6.35);
 for(const g of mapped){
   if(group>=0?g.group!==group:!stack&&g.row!==row)continue;
   for(const pts of g.paths){
    c.beginPath();pts.forEach(([a,b],i)=>{const px=dx+(a-u)*s,py=dy+(b-v)*s;if(i===0)c.moveTo(px,py);else c.lineTo(px,py)});c.stroke();
   }
 }
 c.restore();
}
root.InkCompare={draw,boxes,crops,mapped};
})(typeof window==='undefined'?globalThis:window);
