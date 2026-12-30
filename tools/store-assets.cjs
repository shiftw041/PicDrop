// Prepare localized store assets from the extension UI captured by capture.cjs.
const fs=require('node:fs/promises');
const path=require('node:path');
const sharp=require('sharp');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'..');
const output=path.join(root,'dist','edge');
const scenes=[
  ['quick','轻拖图片，松手即存','Drag and release to save'],
  ['drag-focus','继续按住，选择收藏夹','Keep holding to pick a folder'],
  ['dock-focus','将收图面板吸附在底部','Dock the picker at the bottom'],
  ['text-11','把备注写进图片','Save a note inside the image']
];
async function build(){
  const docs=await fs.readFile(path.join(root,'docs/store.md'),'utf8');
  const section=title=>docs.split('## '+title+'\n\n')[1].split('\n## ')[0].trim();
  await fs.mkdir(output,{recursive:true});
  await fs.copyFile(path.join(root,'site/picdrop.zip'),path.join(output,'picdrop.zip'));
  await fs.copyFile(path.join(root,'site/picdrop.user.js'),path.join(root,'dist','picdrop.user.js'));
  const logo=await sharp(path.join(root,'tools/picdrop.svg')).resize(300,300).png().toBuffer();
  await fs.writeFile(path.join(output,'logo.png'),logo);
  const icon=await loadImage(logo);
  await fs.writeFile(path.join(output,'review.txt'),section('Certification notes'));
  await fs.writeFile(path.join(output,'permissions.txt'),section('用途与权限').replaceAll('**',''));
  await fs.writeFile(path.join(root,'dist','greasyfork.md'),section('Greasy Fork'));
  for(const en of [false,true]){
    const dir=path.join(output,en?'en':'zh-CN');
    await fs.mkdir(dir,{recursive:true});
    const description=section(en?'English':'简体中文');
    if(description.length<250||description.length>10000)throw Error('Invalid listing description');
    await fs.writeFile(path.join(dir,'description.txt'),description);
    console.log(dir,description.length);
    for(const [i,[key,zh,english]] of scenes.entries()){
      const screenshot=await loadImage(path.join(root,'.test-run',en?'reels-en':'reels',key+'.png'));
      const canvas=createCanvas(1280,800),c=canvas.getContext('2d');
      const bg=c.createLinearGradient(0,0,540,800);
      bg.addColorStop(0,'#fbfdff');bg.addColorStop(1,'#dfedff');
      c.fillStyle=bg;c.fillRect(0,0,1280,800);
      const font='"Segoe UI","Microsoft YaHei UI","Noto Sans CJK SC",sans-serif';
      c.drawImage(icon,62,46,42,42);
      c.font='bold 25px '+font;c.fillStyle='#1165f1';c.fillText('PicDrop',117,77);
      c.font='bold 54px '+font;c.fillStyle='#11213e';
      c.fillText(en?english:zh,60,160);
      c.fillStyle='white';c.shadowColor='rgba(40,77,140,.18)';c.shadowBlur=36;c.shadowOffsetY=13;
      c.beginPath();c.roundRect(58,200,1164,558,27);c.fill();
      c.shadowColor='transparent';
      c.beginPath();c.roundRect(70,212,1140,534,17);c.clip();
      c.drawImage(screenshot,70,212,1140,534);
      await fs.writeFile(path.join(dir,String(i+1)+'-'+key+'.png'), canvas.toBuffer('image/png'));
    }
  }
}
build().catch(e=>{console.error(e);process.exitCode=1});
