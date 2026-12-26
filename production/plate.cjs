const fs=require('node:fs'), path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {root,work,photo,prepare,cn}=require('./source.cjs');
globalThis.EXP=require(path.join(root,'assets/experiment.json'));
require(path.join(root,'assets/spatial.js'));
const D=EXP,S=PenSpace;
const cv=createCanvas(3840,2160),c=cv.getContext('2d');c.scale(2,2);
const bg='#08090d',ink='#fafafa',dim='#a3afc3',ice='#b8dbff';
function txt(s,x,y,size=38,col=ink,bold=0,align='left'){
 c.fillStyle=col;c.textBaseline='middle';c.textAlign=align;c.font=(bold?'bold ':'')+size+'px "'+cn+'"';c.fillText(s,x,y)
}
function line(arr,style,width=1.5){c.strokeStyle=style;c.lineWidth=width;c.beginPath();arr.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v));c.stroke()}
async function plate(id,title,name){
 const [t,X,Y,k]=D.frames[id];const image=await photo(id);
 c.fillStyle=bg;c.fillRect(0,0,1920,1080);
 txt(title,82,101,57,ink,1);txt('原片 '+t.toFixed(3)+' 秒   /   第 '+id+' 帧',1831,105,31,ice,0,'right');
 line([[85,176],[1833,176]],'#292c38');
 const x=86,y=227,w=346,h=w*16/9;
 c.save();c.beginPath();c.roundRect(x,y,w,h,24);c.clip();c.drawImage(image,x,y,w,h);
 line([[x+X*w/720,y+Y*h/1280],[x+(X+k*(1280-Y))*w/720,y+h]],'#2554a5',2);c.restore();
 S.draw(c,{x:456,y:156,w:840,h:739,t,zoom:.98,orbit:.2,elevation:.61});
 S.draw(c,{x:1296,y:173,w:558,h:316,t,view:'side',zoom:.84,elevation:.16,orbit:.13});
 S.draw(c,{x:1296,y:541,w:558,h:316,t,view:'top',zoom:.92});
 for(const [u,a,j] of [[257,'手机实拍',901],[892,'斜视示意',901],[1575,'侧视示意',510],[1575,'俯视示意',901]])txt(a,u,j,33,ink,1,'center');
 line([[85,962],[1833,962]],'#292c38');
 txt('笔尖之外   /   Codex 视觉实验',86,1016,28,dim);
 txt('三个模型沿用同一笔段和时间戳。笔尖高度和观察角度用于示意。',1833,1016,27,dim,0,'right');
 fs.writeFileSync(path.join(work,name+'.png'),cv.toBuffer('image/png'))
}
(async()=>{await plate(46,'Hi 的最后一点','多视角对照-Hi');await plate(1432,'“力”字的收笔','多视角对照-力')})().catch(e=>{console.error(e);process.exitCode=1})
