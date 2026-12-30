const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const repo=path.resolve(__dirname,'..');
const extension=path.join(repo,'extension');
const fixture=path.join(extension,'icons','practice.png');
const work=path.join(repo,'.test-run');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=8500){
  const limit=Date.now()+ms;
  while(Date.now()<limit){
    const v=await fn();
    if(v)return v;
    await pause(70);
  }
  throw Error('等待预期结果超时');
}
test('MV3 local fixtures | gestures, classification and persistence', {timeout:210000},async t=>{
  await fs.mkdir(work,{recursive:true});
  const scratch=await fs.mkdtemp(path.join(work,'browser-'));
  const profile=path.join(scratch,'profile'),dest=path.join(scratch,'downloads');
  await fs.mkdir(path.join(profile,'Default'),{recursive:true});
  await fs.mkdir(dest);
  await fs.writeFile(path.join(profile,'Default','Preferences'),JSON.stringify({
    download:{default_directory:dest,prompt_for_download:false,directory_upgrade:true}
  }));
  const png=await fs.readFile(fixture);
  let badRequests=0,annotated;
  const cdn=http.createServer((req,res)=>{
    if(req.url==='/changed.png' && badRequests++>0){
      res.writeHead(200,{'content-type':'text/html','cache-control':'no-store'});
      res.end('<!doctype html>Login required');return;
    }
    res.writeHead(200,{'content-type':'image/png','cache-control':'no-store'});
    res.end(png);
  });
  await new Promise(r=>cdn.listen(0,'127.0.0.1',r));
  t.after(()=>cdn.close());
  const media='http://127.0.0.1:'+cdn.address().port;
  const server=http.createServer((req,res)=>{
    if(req.url==='/sample.png'){
      res.writeHead(200,{'content-type':'image/png','content-length':png.length});res.end(png);
    }else if(req.url==='/with-xmp.png'&&annotated){
      res.writeHead(200,{'content-type':'image/png'});res.end(annotated);
    }else if(req.url==='/empty'){
      res.writeHead(404);res.end('missing');
    }else{
      res.writeHead(200,{'content-type':'text/html; charset=utf-8'});
      res.end('<!doctype html><style>body{margin:30px;background:#f5f6f0;font:18px system-ui;color:#184d43}img{display:block;width:740px;border-radius:14px}a{display:inline-block}h1{font-size:26px}input{font:inherit}</style><h1>图片收藏 · 本地验证</h1><a href="#selected"><img src="/sample.png" alt="测试图片"></a><p id="events"></p><input value="文本框不拦截"><script>window.addEventListener("contextmenu",e=>{e.preventDefault();document.querySelector("#events").textContent+="native "})</script>');
    }
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  t.after(()=>server.close());
  const url='http://127.0.0.1:'+server.address().port;
  const ctx=await chromium.launchPersistentContext(profile,{
    channel:process.env.PICDROP_BROWSER||'chromium',headless:true,downloadsPath:dest,viewport:{width:1120,height:720},
    args:['--lang=zh-CN','--disable-gpu','--disable-extensions-except='+extension,'--load-extension='+extension,'--no-first-run','--disable-background-networking']
  });
  t.after(async()=>{
    await ctx.close();
    if(path.dirname(scratch)===work&&path.basename(scratch).startsWith('browser-')){
      await fs.rm(scratch,{recursive:true,force:true,maxRetries:4,retryDelay:200});
    }
  });
  const errors=[];
  // Keep Chromium's real subfolder behavior instead of Playwright's UUID download names.
  const testBrowser=await ctx.browser().newBrowserCDPSession();
  await testBrowser.send('Browser.setDownloadBehavior',{behavior:'default'});
  ctx.on('weberror',e=>errors.push(e.error().message));
  const sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:7000});
  const base=sw.url().replace(/worker\.js$/,'');
  const snap=async(p,name)=>p.screenshot({timeout:12000,path:path.join(work,name+'.png'),
    ...(['menu','drag','simple','note','dark-menu'].includes(name)?{clip:{x:22,y:72,width:756,height:312}}:{fullPage:true})});
  const intro=await until(()=>ctx.pages().find(p=>p.url()===base+'welcome.html'));
  await intro.waitForSelector('#dest:not(:empty)',{timeout:4000});
  const storage=()=>sw.evaluate(()=>chrome.storage.local.get(null));
  const sharp=require('sharp');
  const creator='<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" dc:creator="Old Author"/></rdf:RDF></x:xmpmeta>';
  for(const ext of ['jpg','webp','png']){
    let original=await sharp(fixture).withXmp(creator).toFormat(ext==='jpg'?'jpeg':ext).toBuffer();
    if(ext==='png'){
      const data=Buffer.from('iTXtXML:com.adobe.xmp\0\0\0\0\0'+creator);
      const len=Buffer.alloc(4),crc=Buffer.alloc(4);
      len.writeUInt32BE(data.length-4);crc.writeUInt32BE(require('node:zlib').crc32(data));
      original=Buffer.concat([png.subarray(0,33),len,data,crc,png.subarray(33)]);
    }
    const frame=await intro.evaluate(async({base64,ext})=>{
      const {embedComment}=await import('./metadata.js');
      const old=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
      const result=embedComment(old,ext,'灵感与海湾');
      if(!result||embedComment(result,ext,'替换')!==null)return null;
      return [...result];
    },{base64:original.toString('base64'),ext});
    assert.ok(frame,'merge XMP '+ext);
    const updated=Buffer.from(frame);
    const meta=await sharp(updated).metadata();
    assert.ok(meta.xmp.includes(Buffer.from('灵感与海湾')));
    assert.ok(meta.xmp.includes(Buffer.from('Old Author')));
    assert.deepEqual(await sharp(updated).raw().toBuffer(),await sharp(original).raw().toBuffer());
  }
  const defaults=await intro.evaluate(()=>Shelf.read());
  assert.equal(defaults.lang,'auto');
  assert.equal(defaults.theme,'system');
  assert.equal(defaults.classify,false);
  assert.equal(defaults.target.path,'picdrop');
  const browserLang=await intro.evaluate(()=>PicText.language('auto'));
  if(browserLang!=='zh')await sw.evaluate(()=>chrome.storage.local.set({lang:'zh'}));
  await intro.setViewportSize({width:420,height:482});
  await intro.getByText('练习模式').waitFor();
  await snap(intro,'welcome');
  const options=await ctx.newPage();await options.goto(base+'options.html#storage');
  options.setDefaultTimeout(3750);
  await options.getByText('下载 / picdrop',{exact:true}).waitFor();
  assert.equal(await options.locator('#folders').isVisible(),false);
  const pop=await ctx.newPage();pop.setDefaultTimeout(3500);
  await pop.goto(base+'popup.html');
  const fit=async name=>{
    await pop.setViewportSize({width:360,height:140});
    await pop.setViewportSize({width:360,height:await pop.evaluate(()=>document.body.offsetHeight)});
    const dims=await pop.evaluate(()=>[document.documentElement.scrollWidth,document.body.offsetHeight]);
    assert.equal(dims[0],360);assert.ok(dims[1]<=600);
    await snap(pop,name);
  };
  const toggle=async (name,state)=>{
    await pop.locator('#'+name).setChecked(state);
    await until(async()=>(await storage())[name]===state);
    await pause(100);
  };
  const choice=async(name,value)=>{
    await pop.locator('[data-key="'+name+'"][data-id="'+value+'"]').click();
    await until(async()=>(await storage())[name]===value);
    await pause(130);
  };
  const language=async value=>{
    await pop.locator('#lang').selectOption(value);
    await until(async()=>(await storage()).lang===value);
    await pause(100);
  };
  await pop.waitForSelector('#preferences');await fit('toolbar');
  assert.equal(await pop.locator('#favoriteRow').isVisible(),false);
  await pop.locator('#preferences').click();
  await fit('preferences');
  await pop.emulateMedia({colorScheme:'dark'});
  assert.equal(await pop.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),'dark');
  await pop.emulateMedia({colorScheme:'light'});
  assert.equal(await pop.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),'light');
  await choice('theme','dark');
  await language('en');
  await pop.getByRole('heading',{name:'Appearance'}).waitFor();
  await fit('dark');
  await language('zh');
  await choice('theme','system');
  await toggle('classify',true);
  await options.waitForSelector('.folderRow');
  await snap(options,'options');
  await pop.locator('#back').click();await toggle('quick',false);
  const page=await ctx.newPage();
  await page.goto(url+'/');await page.waitForSelector('img');await pause(170);
  page.setDefaultTimeout(3500);
  const m=page.mouse, key=page.keyboard;
  const downloads=()=>sw.evaluate(()=>chrome.downloads.search({}));
  async function right(x=240,y=193){await m.click(x,y,{button:'right'});await pause(160)}
  async function startDrag(x=240,y=193){
    await m.move(x,y);await m.down();await m.move(x+6,y+1);await pause(35);
  }
  await m.click(240,193);
  await until(()=>page.url().endsWith('#selected'));
  await page.goto(url+'/');await pause(160);
  await page.addStyleTag({content:'#events,input{display:none}a:focus:not(:focus-visible){outline:none}'});
  await key.down('Shift');await right();await key.up('Shift');
  assert.equal(await page.locator('#events').textContent(),'native ');
  await right();await snap(page,'menu');await key.press('Escape');
  assert.equal(await page.locator('#events').textContent(),'native ');
  await startDrag();await m.move(335,250,{steps:5});await pause(170);await snap(page,'drag');
  await key.press('Escape');await m.up();await pause(100);
  assert.equal((await downloads()).length,0);
  assert.ok(!page.url().includes('#selected'));
  await right();await key.press('1');await until(async()=>(await downloads())[0]?.state==='complete');
  await snap(page,'saved');
  const seen=await downloads();
  assert.equal(seen[0]?.state,'complete');
  assert.equal(seen[0].fileSize,png.length);
  assert.deepEqual(await fs.readFile(seen[0].filename),png);
  assert.equal(path.dirname(seen[0].filename),path.join(dest,'picdrop','灵感'));
  const countDownloads=async(n)=>{
    const items=await until(async()=>{
      const a=await downloads();
      return a.length>=n&&a.every(i=>i.state==='complete')&&a;
    });
    assert.equal(items.length,n);
    return items;
  };
  await startDrag();
  await m.move(477,307,{steps:4});await m.up();
  const afterDrag=await countDownloads(2);
  const dragged=afterDrag.find(d=>d.filename.includes('摄影'));
  assert.equal(path.dirname(dragged.filename),path.join(dest,'picdrop','摄影'));
  assert.deepEqual(await fs.readFile(dragged.filename),png);
  assert.ok(!page.url().includes('#selected'));

  await options.locator('#path').fill('精选/旅行');
  await options.locator('#downloads button').click();
  await until(async()=>(await storage()).target?.path==='精选/旅行');
  await pause(120);
  await right();
  await m.click(383,193);
  const root=await countDownloads(3);
  assert.ok(root.some(it=>path.dirname(it.filename)===path.join(dest,'精选','旅行')));

  // Immediate creation from the picker's footer.
  await right();await m.click(307,342);
  await key.insertText('自定义');await key.press('Enter');await pause(420);await snap(page,'added');
  await until(async()=>(await storage()).folders.includes('自定义'));
  const instant=await countDownloads(4);
  assert.ok(instant.some(it=>path.dirname(it.filename)===path.join(dest,'精选','旅行','自定义')));
  // Exercise path validation and verify all older files survive category edits.
  await options.locator('#path').fill('../elsewhere');await options.locator('#downloads button').click();
  assert.equal((await storage()).target.path,'精选/旅行');
  await options.getByRole('button',{name:'移除 自定义',exact:true}).click();
  await until(async()=>(await storage()).folders.length===4);
  assert.equal((await fs.readdir(path.join(dest,'精选','旅行','自定义'))).length,1);

  await pop.locator('#right').click();
  await until(async()=>(await storage()).right===false);
  await pause(100);await right();
  assert.equal(await page.locator('#events').textContent(),'native native ');
  await pop.locator('#right').click();
  await until(async()=>(await storage()).right===true);
  // Replace only the system picker: a real, persistent browser-private directory exercises
  // the same FileSystemDirectoryHandle, IndexedDB and write/close pipeline without user files.
  await options.evaluate(()=>{
    window.showDirectoryPicker=async()=>(await navigator.storage.getDirectory()).getDirectoryHandle('本地画集',{create:true});
  });
  await options.locator('#pick').click();
  await until(async()=>(await storage()).target.type==='directory');
  await options.reload();
  await options.getByText('已授权',{exact:true}).waitFor({timeout:3500});
  await options.close();
  await right(660,196);
  await key.press('2');
  await pause(500);
  await snap(page,'custom');
  const inspect=await ctx.newPage();await inspect.goto(base+'options.html#storage');
  const savedCustom=()=>inspect.evaluate(async()=>{
    const parent=await navigator.storage.getDirectory();
    try{
      const category=await (await parent.getDirectoryHandle('本地画集')).getDirectoryHandle('设计');
      for await(const h of category.values()){
        const f=await h.getFile();if(!f.size)continue;
        return {name:f.name,bytes:[...new Uint8Array(await f.arrayBuffer())]};
      }
    }catch{}
  });
  const copy=await until(savedCustom);
  assert.match(copy.name,/\.png$/);
  assert.deepEqual(Buffer.from(copy.bytes),png);
  assert.equal((await downloads()).length,4);
  await pop.locator('#preferences').click();await toggle('notes',true);
  await right(660,196);await key.press('2');await key.insertText('海景');
  await key.press('Shift+Enter');await key.insertText('灵感图');await key.press('Enter');
  const paired=await until(async()=>inspect.evaluate(async()=>{
    try{
      const root=await (await navigator.storage.getDirectory()).getDirectoryHandle('本地画集');
      const category=await root.getDirectoryHandle('设计');
      const img=await (await category.getFileHandle('sample (1).png')).getFile();
      const names=[];for await(const name of category.keys())names.push(name);
      if(img.size)return {embedded:(await img.text()).includes('海景\n灵感图'),count:names.length};
    }catch{}
  }));
  assert.deepEqual(paired,{embedded:true,count:2});
  assert.equal((await downloads()).length,4);
  await toggle('notes',false);await pop.locator('#back').click();
  await inspect.evaluate(async()=>{
    const {removeRoot}=await import('./dir.js');
    await removeRoot((await chrome.storage.local.get('target')).target.id);
  });
  await right();await key.press('2');await pause(380);await snap(page,'denied');
  assert.equal((await downloads()).length,4);
  await inspect.locator('#path').fill('');
  await inspect.locator('#downloads button').click();
  await until(async()=>(await storage()).target.type==='downloads');
  await page.evaluate(async()=>{
    const img=document.querySelector('img');
    img.src=URL.createObjectURL(await (await fetch('/sample.png')).blob());
    await img.decode();
  });
  await right();await key.press('Enter');
  await countDownloads(5);
  assert.equal((await fs.readdir(dest)).filter(n=>n.endsWith('.png')).length,1);

  const loadImage=src=>page.evaluate(async s=>{
    const image=document.querySelector('img');
    image.src=s;await image.decode();
  },src);
  await loadImage(media+'/other.png');
  await right();await key.press('3');
  const external=(await countDownloads(6)).find(i=>path.dirname(i.filename)===path.join(dest,'壁纸'));
  assert.deepEqual(await fs.readFile(external.filename),png);
  await loadImage(media+'/changed.png');
  await right();await key.press('Enter');await until(()=>badRequests>=2);
  await pause(500);assert.equal((await downloads()).length,6);
  await loadImage('/sample.png');
  await startDrag();await m.move(840,510);await m.up();await pause(180);
  assert.equal((await downloads()).length,6);
  assert.ok(!page.url().includes('#selected'));

  await intro.bringToFront();
  const practice=await intro.locator('.sample img').boundingBox();
  await intro.mouse.click(practice.x+65,practice.y+64,{button:'right'});
  await intro.keyboard.press('2');
  await pause(210);await snap(intro,'practice');
  assert.match(await intro.locator('#guide').textContent(),/练习成功/);
  assert.equal((await downloads()).length,6);
  await page.bringToFront();
  await pop.locator('#quick').check();
  await pop.locator('#favorite').selectOption({label:'摄影'});
  await until(async()=>{
    const prefs=await storage();
    return prefs.favorite==='摄影'&&prefs.quick;
  });
  await pause(100);
  await fit('quick-settings');
  await m.move(240,193);await m.down();await pause(450);
  // A long stationary hold doesn't start the timer. A quick flick after it still works.
  await m.move(310,195);await m.up();
  const fast=await countDownloads(7);
  assert.equal(fast.filter(it=>path.dirname(it.filename)===path.join(dest,'摄影')).length,1);
  assert.ok(!page.url().includes('#selected'));
  await startDrag();await m.move(250,199);await m.up();
  await startDrag();await m.move(306,193);await m.move(247,195);await m.up();
  await startDrag();await m.move(335,193);await pause(55);await key.press('Escape');await m.up();
  await pause(410);assert.equal((await downloads()).length,7);
  // The floating chooser must be anchored at the *new* pointer position, not the press.
  await startDrag(160,193);await m.move(397,193);await pause(480);
  await m.move(584,249,{steps:4});await m.up();
  const sorted=await countDownloads(8);
  assert.equal(sorted.filter(it=>path.dirname(it.filename)===path.join(dest,'设计')).length,1);
  await startDrag();await m.move(372,193);await pause(420);
  await m.move(86,256);await m.up();await pause(150);
  assert.equal((await downloads()).length,8);
  await right();await key.press('1');await countDownloads(9);
  await inspect.getByRole('button',{name:'移除 摄影',exact:true}).click();
  await until(async()=>(await storage()).quick===false);
  assert.equal((await storage()).favorite,'');
  assert.equal((await fs.readdir(path.join(dest,'摄影'))).length,1);
  assert.equal((await fs.readdir(path.join(dest,'picdrop','摄影'))).length,1);

  // Go back to the fresh-install experience, keeping the existing folder list for later.
  await inspect.locator('#path').fill('picdrop');
  await inspect.locator('#downloads button').click();
  await until(async()=>(await storage()).target.path==='picdrop');
  await toggle('quick',true);
  await pop.locator('#preferences').click();
  await toggle('classify',false);
  await right();await snap(page,'simple');await key.press('2');await key.press('Escape');
  assert.equal((await downloads()).length,9);
  await startDrag();await m.move(309,193);await m.up();await countDownloads(10);
  const first=path.join(dest,'picdrop','sample.png');
  assert.deepEqual(await fs.readFile(first),png);

  // With notes enabled quick drop stays one gesture, manual choices open a note.
  await toggle('notes',true);await fit('with-notes');
  await right();await key.press('Enter');await key.insertText('取消这条');await key.press('Escape');
  await pause(180);assert.equal((await downloads()).length,10);
  await right();await key.press('Enter');await key.insertText('蓝色海岸');await pause(140);
  await snap(page,'note');await key.press('Enter');
  const noted=await countDownloads(11);
  assert.equal(noted.some(i=>i.filename.endsWith('.txt')),false);
  const embedded=noted.find(i=>path.dirname(i.filename)===path.dirname(first)&&i.filename!==first);
  annotated=await fs.readFile(embedded.filename);
  assert.ok(annotated.includes(Buffer.from('蓝色海岸')));
  assert.deepEqual(await fs.readFile(first),png);
  await pause(180);await m.move(240,193);await m.down();await m.move(338,193);await m.up();
  const direct=await countDownloads(12);
  assert.equal(direct.some(i=>i.filename.endsWith('.txt')),false);
  // A competing XMP comment keeps the original bytes. Never download a text file.
  await loadImage('/with-xmp.png');await right();await key.press('Enter');
  await key.insertText('第二条备注');await key.press('Enter');
  const fallback=await countDownloads(13);
  assert.equal(fallback.some(i=>i.filename.endsWith('.txt')),false);
  assert.deepEqual(await fs.readFile(fallback.find(i=>i.filename.endsWith('with-xmp.png')).filename),annotated);
  await loadImage('/sample.png');
  await toggle('classify',true);
  await choice('theme','dark');
  await right();await snap(page,'dark-menu');await key.press('Escape');
  await choice('theme','light');
  await choice('panel','dock');
  await toggle('notes',false);
  await right();
  await page.screenshot({path:path.join(work,'dock.png'),clip:{x:174,y:535,width:772,height:185}});
  await m.click(407,635);await countDownloads(14);
  await startDrag();await m.move(375,193);await pause(450);
  await m.move(526,638);await m.up();await countDownloads(15);

  // Disabling the picker leaves native context menus intact and does not start a timer.
  await choice('panel','none');await fit('disabled');
  await language('en');await fit('disabled-en');await language('zh');
  assert.equal(await pop.locator('#notes').isDisabled(),true);
  const native=await page.locator('#events').textContent();
  await right();assert.equal(await page.locator('#events').textContent(),native+'native ');
  const naming=async value=>{
    await pop.locator('#naming').selectOption(value);
    await until(async()=>(await storage()).naming===value);await pause(100);
  };
  await naming('date');
  await startDrag();await m.move(550,361);await pause(530);await m.up();
  const dates=await countDownloads(16);
  assert.ok(dates.some(i=>/^\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d\.png$/.test(path.basename(i.filename))));
  await naming('auto');await fit('auto-name');
  await startDrag();await m.move(325,193);await m.up();
  const auto=await countDownloads(17);
  assert.ok(auto.some(i=>path.dirname(i.filename)===path.dirname(first)&&/^PicDrop_\d{14}_001\.png$/.test(path.basename(i.filename))));
  await choice('panel','float');await pop.locator('#back').click();
  // Both a right-click and a held drag can queue an image without downloading it.
  await right();await m.click(508,143);
  await pop.locator('#strip img').first().waitFor();
  await startDrag();await m.move(355,193);await pause(480);
  await m.move(625,144);await m.up();
  await until(async()=>await pop.locator('#strip img').count()===2);
  await right();await m.click(508,143);
  await until(async()=>await pop.locator('#strip img').count()===3);
  await pop.locator('#strip button').last().click();
  await until(async()=>await pop.locator('#strip img').count()===2);
  assert.equal((await downloads()).length,17);
  await pop.reload();
  await pop.locator('#trayCategory').selectOption('设计');
  await fit('staged');
  await pop.locator('#saveTray').click();
  const batch=await countDownloads(19);
  await pop.locator('#tray').waitFor({state:'hidden'});
  const names=batch.filter(it=>!auto.some(old=>old.id===it.id)&&path.dirname(it.filename)===path.join(dest,'picdrop','设计')).map(it=>path.basename(it.filename)).sort();
  assert.equal(names.length,2);
  assert.match(names[0],/^Design_\d{14}_001\.png$/);
  assert.match(names[1],/^Design_\d{14}_002\.png$/);
  const serials=await pop.evaluate(async()=>{
    const {nextIndex}=await import('./library.js');
    const number=(day,write)=>nextIndex({type:'downloads',path:'batch'},'A',day,write);
    const values=await Promise.all(Array.from({length:5},()=>number('20260201',true)));
    return [values.sort(),await number('20260201',false),await number('20260201',false),await number('20260202',true)];
  });
  assert.deepEqual(serials,[[1,2,3,4,5],6,6,1]);
  await pop.locator('#favorite').selectOption('设计');
  await until(async()=>(await storage()).favorite==='设计');
  await pop.locator('#status').waitFor({state:'hidden',timeout:5500});
  await fit('favorite');
  await pop.locator('#preferences').click();
  await pop.waitForFunction(()=>document.getElementById('example').textContent.startsWith('Design_'));
  assert.match(await pop.locator('#example').textContent(),/^Design_\d{14}_003\.jpg$/);
  await fit('naming');
  await pop.locator('#back').click();
  await toggle('drag',false);
  assert.equal(await pop.locator('#quick').isDisabled(),true);
  await startDrag();await m.move(510,234);await m.up();await pause(180);
  assert.equal((await downloads()).length,19);
  const toSettings=ctx.waitForEvent('page',{timeout:4000});
  await pop.locator('#settings').click();
  const linked=await toSettings;
  await linked.waitForSelector('#pathEdit',{timeout:3000});
  assert.equal(linked.url(),base+'options.html#storage');
  assert.deepEqual(errors,[]);
});
