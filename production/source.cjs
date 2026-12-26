const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {GlobalFonts,loadImage} = require('@napi-rs/canvas');
const root = path.resolve(process.env.PEN_ROOT || path.join(__dirname,'..'));
const work = path.join(__dirname,'work');
const cache = path.join(work,'frames');
const video = path.join(root,'assets/recording.mp4');
const cn = ['Microsoft YaHei','Noto Sans CJK SC','PingFang SC','Source Han Sans SC']
  .find(name=>GlobalFonts.has(name));
if (!cn) throw Error('请先安装中文字体，如 Noto Sans CJK SC。');
fs.mkdirSync(work,{recursive:true});

function extract(args){
  return execFileSync('ffmpeg',['-v','error','-nostdin','-i',video,'-an',...args],
    {windowsHide:true,maxBuffer:8*1024*1024});
}

// 静帧模式只解码指定帧，不在仓库缓存整段视频。
function photo(i){
  const file = path.join(cache,i+'.jpg');
  if (fs.existsSync(file)) return loadImage(file);
  const image = extract(['-vf','select=eq(n\\,'+i+')','-frames:v','1','-q:v','2',
                         '-c:v','mjpeg','-f','image2pipe','pipe:1']);
  if (!image.length) throw Error('缺少源视频帧 '+i);
  return loadImage(image);
}

// 长片渲染先按解码顺序展开，保留从 0 开始的帧号。
function prepare(){
  fs.mkdirSync(cache,{recursive:true});
  extract(['-y','-fps_mode','passthrough','-start_number','0','-q:v','2',path.join(cache,'%d.jpg')]);
  if (!fs.existsSync(path.join(cache,'1505.jpg'))) throw Error('侧拍样片不完整');
}
module.exports={root,work,photo,prepare,cn};
