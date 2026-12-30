// Turn key states from tools/capture.cjs into silent gesture tutorials.
// Real browser frames supply the UI, photographs, text and saved-state feedback.
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const root=path.resolve(__dirname,'..'),work=path.join(root,'.test-run','reels');
const media=path.join(root,'site','media');
const ff=process.env.FFMPEG||'ffmpeg';
const fps=30,images={},s=1.5,W=920,H=432;
let ratio;
const canvas=createCanvas(W*s,H*s),ctx=canvas.getContext('2d');
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const range=(t,start,end)=>ease((t-start)/(end-start));
const blend=(a,b,k)=>a+(b-a)*k;
function track(t,keyframes){
  for(let i=1;i<keyframes.length;i++){
    const [t0,x0,y0]=keyframes[i-1],[t1,x1,y1]=keyframes[i];
    if(t<=t1){
      const step=range(t,t0,t1);
      return [blend(x0,x1,step),blend(y0,y1,step)-Math.min(14,Math.abs(x1-x0)/7)*Math.sin(step*Math.PI)];
    }
  }
  return keyframes.at(-1).slice(1);
}
function layer(name,alpha=1,x=0,y=0,w=W,h=H,dy=0){
  if(alpha<=.001)return;
  ctx.save();ctx.globalAlpha=alpha;
  ctx.drawImage(images[name],x*ratio,y*ratio,w*ratio,h*ratio,x,y+dy,w,h);ctx.restore();
}
function cursor(x,y,t,down,clicks){
  ctx.save();ctx.translate(x,y);
  if(down){
    ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.fillStyle='#116cff47';ctx.fill();
    ctx.lineWidth=1.5;ctx.strokeStyle='#fff';ctx.stroke();
  }
  for(const press of clicks){
    const d=(t-press)/.43;
    if(d<0||d>1)continue;
    ctx.save();ctx.globalAlpha=1-d;
    ctx.beginPath();ctx.arc(0,0,9+19*ease(d),0,Math.PI*2);
    ctx.lineWidth=2.6;ctx.strokeStyle='#307bff';ctx.stroke();ctx.restore();
  }
  const size=down ? .87 : 1;
  ctx.scale(size,size);
  ctx.shadowColor='rgba(7,22,50,.45)';ctx.shadowBlur=4;ctx.shadowOffsetY=2;
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(3,23);ctx.lineTo(8.2,17.8);ctx.lineTo(12.8,26.5);
  ctx.lineTo(17.5,24.1);ctx.lineTo(13,15.6);ctx.lineTo(21.5,15);ctx.closePath();
  ctx.fillStyle='#0e1729';ctx.fill();ctx.shadowColor='transparent';
  ctx.lineWidth=2.2;ctx.lineJoin='round';ctx.strokeStyle='white';ctx.stroke();ctx.restore();
}
function ghost(x,y,opacity){
  if(opacity<=0)return;
  ctx.save();ctx.globalAlpha=opacity;ctx.translate(x-34,y-36);ctx.rotate(-.11);
  ctx.beginPath();ctx.roundRect(-23,-23,46,46,10);ctx.fillStyle='#fff';
  ctx.shadowColor='rgba(10,20,40,.26)';ctx.shadowBlur=13;ctx.shadowOffsetY=4;ctx.fill();
  ctx.shadowColor='transparent';ctx.beginPath();ctx.roundRect(-21,-21,42,42,8);ctx.clip();
  ctx.drawImage(images.base,218*ratio,90*ratio,252*ratio,252*ratio,-21,-21,42,42);ctx.restore();
}
const crossing=[[0,208,297],[.7,301,206],[1,301,206],[1.42,361,172],[2.1,361,172]];
const settings={
  drag:{duration:5.5,poster:3.25,path:[...crossing,[2.85,604,272],[3.58,604,272],[4.35,662,309],[5.5,662,309]],clicks:[.93,3.53]},
  dock:{duration:5.5,poster:3.25,path:[...crossing,[2.94,619,348],[3.58,619,348],[4.35,687,287],[5.5,687,287]],clicks:[.93,3.53]},
  quick:{duration:4.6,poster:1.62,path:[[0,252,249],[.6,118,163],[.88,118,163],[1.18,210,125],[2.4,210,125],[3.13,266,174],[4.6,266,174]],clicks:[.8,2.3]},
  note:{duration:8,poster:5.39,path:[[0,256,301],[.75,361,172],[1.46,361,172],[2.06,457,225],[2.53,457,225],[3,559,258],[4.96,559,258],[5.46,617,252],[5.92,617,252],[6.5,698,273],[8,698,273]],clicks:[.92,2.41,5.78]}
};
// Keep a stable point of interest as the camera closes in. A moving crop
// follows the actual destination and then opens back out to the full board.
function focusCamera(mode,t){
  const quick=mode==='quick',dock=mode==='dock',note=mode==='note';
  const engage=range(t,.1,.98);
  const arrived=range(t,1.05,dock?2.85:2.35);
  const edit=note?range(t,2.36,3.14):0;
  const release=note?5.85:quick?2.33:3.59;
  const returning=range(t,release,release+.78);
  const strength=engage*(1-returning);
  const zoom=1+strength*(quick ? .62:dock ? .35-.23*arrived:note ? .36+.19*arrived+.43*edit:.35+.14*arrived);
  const cx=quick?241:blend(350,note?498:dock?471:511,arrived)+edit*24;
  const cy=quick?135:blend(193,dock?284:211,arrived)-edit*21;
  const x=Math.max(0,Math.min(W-W/zoom,cx-W/(2*zoom)));
  const y=Math.max(0,Math.min(H-H/zoom,cy-H/(2*zoom)));
  ctx.setTransform(s*zoom,0,0,s*zoom,-x*s*zoom,-y*s*zoom);
}
function dragOutline(mode,t){
  const quick=mode==='quick';
  const end=mode==='note'?1.28:quick?2.43:1.78;
  const edge=range(t,.59,.88)*(1-range(t,end-.27,end));
  const ready=quick?range(t,.92,1.09):0;
  if(edge<=0)return;
  const [left,top,w,h]=quick?[3,3,200,251]:[221,3,246,426];
  ctx.save();ctx.globalAlpha=edge;
  ctx.beginPath();ctx.roundRect(left,top,w,h,11);
  ctx.lineWidth=5.6;ctx.strokeStyle='rgba(255,255,255,.95)';ctx.stroke();
  ctx.lineWidth=3.2;
  ctx.strokeStyle=ready>.5?'#19b377':'#1672ff';ctx.stroke();
  ctx.restore();
}
function success(t){
  const k=range(t,2.28,2.46)*(1-range(t,2.89,3.13));
  if(k<=0)return;
  ctx.save();ctx.translate(103,122);ctx.scale(.62+.38*k,.62+.38*k);ctx.globalAlpha=k;
  ctx.beginPath();ctx.arc(0,0,20,0,Math.PI*2);ctx.fillStyle='#13aa71';
  ctx.shadowColor='#09332d66';ctx.shadowBlur=17;ctx.fill();
  ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(-2,6);ctx.lineTo(9,-6);
  ctx.strokeStyle='white';ctx.lineWidth=3;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();ctx.restore();
}
function render(mode,t){
  const config=settings[mode];
  const [x,y]=track(t,config.path);
  focusCamera(mode,t);
  images.base=images['base-'+mode];
  layer('base');
  let down=false;
  if(mode==='drag'||mode==='dock'){
    down=t>=.93&&t<3.53;
    const enter=range(t,1.48,1.69),exit=range(t,3.53,3.71),active=range(t,mode==='drag'?2.43:2.69,mode==='drag'?2.57:2.81);
    const rect=mode==='drag'?[321,38,413,369]:[28,210,864,222];
    layer(mode,enter*(1-exit),...rect);
    layer(mode+'-focus',active*(1-exit),...rect);
    ghost(x,y,enter*(1-active));
    layer(mode==='dock'?'dock-ok':'photo-ok',range(t,3.74,3.92)*(1-range(t,5.05,5.33)));
  }else if(mode==='quick'){
    down=t>=.8&&t<2.3;
    ctx.save();ctx.translate(x-210,y-125);
    if(t>=1.18)layer('quick',range(t,1.12,1.22)*(1-range(t,2.3,2.4)),181,10,302,151);
    ctx.restore();
    layer('quick-ok',range(t,2.4,2.6)*(1-range(t,4.05,4.45)));
  }else{
    const enter=range(t,.94,1.13),edit=range(t,2.42,2.57);
    layer('right',enter*(1-edit));layer('right-focus',range(t,1.81,1.93)*(1-edit));
    const length=Math.min(11,Math.max(0,Math.floor((t-2.88)/.157)));
    layer(length?'text-'+length:'empty',edit*(1-range(t,5.78,5.94)));
    layer('note-ok',range(t,6.04,6.22)*(1-range(t,7.58,7.93)));
    down=config.clicks.some(c=>t>=c&&t<c+.11);
  }
  dragOutline(mode,t);
  if(mode==='quick')success(t);
  ctx.save();ctx.globalAlpha=range(t,0,.23)*(1-range(t,config.duration-.32,config.duration));
  cursor(x,y,t,down,config.clicks);ctx.restore();
}
async function convert(name,cfg){
  const source=path.join(media,name+'.mp4');
  const args=['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',canvas.width+'x'+canvas.height,'-r',String(fps),'-i','pipe:0','-an','-c:v','libx264','-crf','15','-threads','3','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',source];
  const proc=spawn(ff,args,{windowsHide:true,stdio:['pipe','ignore','inherit']});
  const done=once(proc,'close');
  for(let i=0;i<Math.round(cfg.duration*fps);i++){
    render(name,i/fps);
    if(!proc.stdin.write(canvas.data()))await once(proc.stdin,'drain');
  }
  proc.stdin.end();if((await done)[0])throw Error('mp4 '+name);
  render(name,cfg.poster);
  fs.writeFileSync(path.join(media,name+'-still.webp'),canvas.toBuffer('image/webp',91));
  const animation=spawn(ff,['-hide_banner','-loglevel','error','-y','-i',source,'-an','-vf','fps=15,scale=920:432:flags=lanczos','-c:v','libwebp_anim','-quality','84','-loop','0',path.join(media,name+'.webp')],{windowsHide:true,stdio:'inherit'});
  if((await once(animation,'close'))[0])throw Error('animated webp '+name);
  console.log(name,cfg.duration,fs.statSync(source).size);
}
async function build(){
  if(range(4,1,2)!==1||range(0,1,2)!==0)throw Error('Invalid frame timing');
  fs.mkdirSync(media,{recursive:true});
  for(const name of fs.readdirSync(work).filter(x=>x.endsWith('.png')&&x!=='base.png'))images[path.basename(name,'.png')]=await loadImage(path.join(work,name));
  images.base=images['base-drag'];
  ratio=images.base.width/W;
  if(ratio<1||images.base.height!==H*ratio)throw Error('Unexpected screenshot size');
  const chosen=process.argv.slice(2);
  for(const name of chosen.length?chosen:Object.keys(settings)){
    const cfg=settings[name];
    if(process.env.PREVIEW){
      render(name,cfg.poster);
      fs.writeFileSync(path.join(root,'.test-run',name+'-focus.png'),canvas.toBuffer('image/png'));
    }else await convert(name,cfg);
  }
}
build().catch(e=>{console.error(e);process.exitCode=1});
