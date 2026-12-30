// Capture actual PicDrop interactions against a local photo board. No personal profile is used.
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const base=path.resolve(__dirname,'..'),temp=path.join(base,'.test-run'),extension=path.join(base,'extension');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const files=['4321802','12198920','12613239','12008043','2274725','19017585','4628204'];
const html=`<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;background:white;display:grid;grid-template-columns:206px 252px 202px 224px;gap:12px}
figure{margin:0;display:flex;flex-direction:column;gap:12px}
img{display:block;border-radius:13px;object-fit:cover;width:100%;min-width:0;flex:none}
</style>`+
[[[0,257],[1,163]],[[2,432]],[[3,180],[4,240]],[[5,281],[6,139]]]
.map(col=>'<figure>'+col.map(([i,h])=>'<img src="/'+files[i]+'.jpg" style="height:'+h+'px">').join('')+'</figure>').join('');
async function main(){
  const lang=process.argv.includes('--english')?'en':'zh';
  const out=path.join(temp,lang==='en'?'reels-en':'reels');
  await fs.mkdir(out,{recursive:true});
  const images=new Map();
  for(const id of files)images.set('/'+id+'.jpg',await fs.readFile(path.join(temp,'photos',id+'.jpg')));
  const server=http.createServer((req,res)=>{
    const bytes=images.get(req.url);
    if(!bytes&&req.url!=='/'){res.writeHead(404);res.end();return}
    res.writeHead(200,{'content-type':bytes?'image/jpeg':'text/html; charset=utf-8'});res.end(bytes||html);
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const scratch=await fs.mkdtemp(path.join(temp,'recording-'));
  let ctx;
  try{
    const downloadsPath=path.join(scratch,'output');
    ctx=await chromium.launchPersistentContext(path.join(scratch,'profile'),{
      channel:process.env.PICDROP_BROWSER||'chromium',headless:true,downloadsPath,viewport:{width:920,height:432},deviceScaleFactor:1.5,
      args:['--lang=zh-CN','--disable-gpu','--disable-extensions-except='+extension,'--load-extension='+extension,'--no-first-run','--disable-background-networking']
    });
    const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:8000});
    const config=async settings=>{
      await worker.evaluate(data=>chrome.storage.local.set(data),settings);await wait(200);
    };
    await config({lang,theme:'light',classify:true,quick:true,notes:false,folders:lang==='en'?['Ideas','Design','Walls','Photos']:['灵感','设计','壁纸','摄影']});
    const page=await ctx.newPage();
    await page.goto('http://127.0.0.1:'+server.address().port+'/');
    await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
    await page.bringToFront();await wait(350);
    async function board(mode,order){
      await page.evaluate(async ids=>{
        const photos=[...document.images];
        for(let i=0;i<ids.length;i++)photos[i].src='/'+ids[i]+'.jpg';
        await Promise.all(photos.map(img=>img.decode()));
      },order.map(i=>files[i]));
      await capture('base-'+mode,250);
    }
    const m=page.mouse,cdp=await ctx.newCDPSession(page);
    const capture=async (name,ms=160)=>{
      await wait(ms);
      const result=await cdp.send('Page.captureScreenshot',{format:'png',optimizeForSpeed:true,clip:{x:0,y:0,width:920,height:432,scale:1.5}});
      await fs.writeFile(path.join(out,name+'.png'),Buffer.from(result.data,'base64'));
    };
    async function saved(name){
      await wait(180);
      for(let i=0;i<70;i++){
        const items=await worker.evaluate(()=>chrome.downloads.search({orderBy:['-startTime'],limit:1}));
        if(items[0]?.state==='complete')break;
        await wait(65);
      }
      await capture(name,205);
      await wait(1600);
    }
    async function hold(){
      await m.move(301,206);await m.down();await m.move(361,172);await wait(520);
      await m.move(900,32);await wait(130);
    }
    await board('drag',[0,1,2,3,4,5,6]);
    await hold();await capture('drag');
    await m.move(621,276);await capture('drag-focus');await m.up();await saved('photo-ok');
    await config({panel:'dock'});
    await board('dock',[5,4,3,1,2,0,6]);
    await hold();await capture('dock');
    await m.move(638,349);await capture('dock-focus');await m.up();await saved('dock-ok');
    await config({panel:'float',notes:true});
    await board('note',[3,1,5,6,0,2,4]);
    await m.click(361,172,{button:'right'});await capture('right');
    await m.move(457,225);await capture('right-focus');await m.click(457,225);await capture('empty');
    const text=lang==='en'?'Rose & blue':'海报配色，蓝天与粉色墙';
    let count=0;
    for(const c of text){await page.keyboard.insertText(c);await capture('text-'+(++count),24)}
    await m.click(617,252);await saved('note-ok');
    await config({notes:false,classify:false});
    await board('quick',[0,1,2,4,5,3,6]);
    await m.move(118,163);await m.down();await m.move(210,125);await capture('quick',36);await m.up();
    await saved('quick-ok');
    console.log(await worker.evaluate(async()=>(await chrome.downloads.search({})).map(d=>[d.state,d.fileSize,d.filename.split(/[\\/]/).slice(-2)])));
  }finally{
    server.close();
    await ctx?.close();
    if(path.dirname(scratch)===temp&&path.basename(scratch).startsWith('recording-'))await fs.rm(scratch,{recursive:true,force:true,maxRetries:4,retryDelay:200});
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
