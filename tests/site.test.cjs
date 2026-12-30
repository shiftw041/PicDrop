const test=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path'),fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const sharp=require('sharp');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'.test-run');
const media=path.join(root,'site','media');
const pageURL=pathToFileURL(path.join(root,'site','index.html')).href;
test('介绍页 | 纵向教程、聚焦与播放、安装包、商店预留、窄屏和减少动态效果', {timeout:130000},async t=>{
  await fs.mkdir(dir,{recursive:true});
  const browser=await chromium.launch({channel:'chromium',headless:true,args:['--disable-gpu']});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1440,height:990},locale:'zh-CN'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED'))errors.push(r.url())});
  page.setDefaultTimeout(12000);
  const shot=async (name,fullPage=false)=>page.screenshot({path:path.join(dir,name+'.png'),fullPage,timeout:20000});
  await page.goto(pageURL);
  const modes=['quick','drag','dock','note'];
  const frames=[1.65,3.1,3.1,5.5];
  assert.deepEqual(await page.locator('.movie').evaluateAll(nodes=>nodes.map(n=>n.dataset.mode)),modes);
  assert.deepEqual(await page.locator('.scene h2').allTextContents(),['短拖快存','拖动分类','底部吸附','图片备注']);
  assert.deepEqual(await page.locator('.scene p').allTextContents(),[
    '开启「短拖快存」，轻拖图片后松手，直接存入默认收藏夹',
    '开启「分类收藏」，拖动后按住不放，移到目标文件夹完成分类',
    '选择「吸底式」，收图面板贴在网页底部',
    '开启「保存时备注」，可将备注写入图片保存'
  ]);
  assert.equal(await page.locator('[data-shot="preferences"] span').textContent(),'保留原名或自动命名');
  assert.equal(await page.locator('.movie :is(input,button,a,video[controls]),.playback,footer small').count(),0);
  assert.deepEqual(await page.locator('a[download]').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),['picdrop.zip','picdrop.zip']);
  const positions=await page.locator('.scene').evaluateAll(ns=>ns.map(n=>n.getBoundingClientRect().top));
  assert.ok(positions.slice(1).every((y,i)=>y>positions[i]+225));
  await page.addStyleTag({content:':root{scroll-behavior:auto!important}'});
  await page.waitForFunction(()=>!document.querySelector('video').paused);
  await page.locator('#install').evaluate(n=>n.scrollIntoView());
  await page.waitForFunction(()=>document.querySelector('video').paused);
  for(const [i,mode] of modes.entries()){
    const movie=page.locator('.movie').nth(i);
    await movie.evaluate(node=>node.scrollIntoView({block:'center'}));
    await page.waitForFunction(i=>{
      const v=document.querySelectorAll('video')[i];return v.currentTime>.14&&!v.paused&&v.videoWidth>0;
    },i);
    await movie.locator('video').evaluate((video,time)=>{
      video.pause();
      video.currentTime=time;
    },frames[i]);
    await page.waitForFunction(i=>{const v=document.querySelectorAll('video')[i];return v.paused&&!v.seeking},i);
    const time=await movie.locator('video').evaluate(v=>v.currentTime);
    assert.ok(Math.abs(time-frames[i])<.08);
    const pixels=await sharp(await movie.locator('.viewport').screenshot()).resize(460,216).removeAlpha().raw().toBuffer();
    let blue=0;
    for(let pos=0;pos<pixels.length;pos+=3){
      if(pixels[pos]<55&&pixels[pos+1]>75&&pixels[pos+2]>190&&pixels[pos+2]-pixels[pos+1]>80)blue++;
    }
    assert.ok(blue>270,'Missing selected target in '+mode+' '+blue);
    const webp=await fs.readFile(path.join(media,mode+'.webp'));
    assert.ok(webp.includes(Buffer.from('ANIM'))&&webp.includes(Buffer.from('ANMF')));
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.waitForFunction(()=>[...document.querySelectorAll('.viewport img')].every(img=>!img.hidden&&img.naturalWidth>0));
  await shot('site-desktop',true);await shot('site-hero');
  await page.locator('[data-shot="dark"]').click();
  assert.equal(await page.locator('#shot').getAttribute('src'),'media/dark.png');
  const script=page.locator('[data-release="userscript"]');
  assert.match(await script.getAttribute('href'),/^https:\/\/(shiftw041\.github\.io\/PicDrop\/picdrop\.user\.js|greasyfork\.org\/)/);
  assert.equal(await script.getAttribute('aria-disabled'),null);
  const edge=page.locator('[data-release="edge"]');
  if(await edge.getAttribute('href'))assert.match(await edge.getAttribute('href'),/^https:\/\/microsoftedge\.microsoft\.com\//);
  else assert.equal(await edge.getAttribute('aria-disabled'),'true');
  assert.equal(await page.locator('.addresses button').count(),2);
  await page.locator('#credits').click();
  assert.equal(await page.locator('dialog a').count(),8);
  await page.keyboard.press('Escape');
  const event=page.waitForEvent('download');await page.locator('.channel[download]').click();
  const download=await event;
  const archive=await fs.readFile(path.join(root,'dist',download.suggestedFilename()));
  assert.deepEqual(await fs.readFile(await download.path()),archive);
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  // A reload after downloading can restore the scroll position at the install section.
  await page.goto('about:blank');
  await page.goto(pageURL);
  await page.bringToFront();
  await page.waitForFunction(()=>[...document.querySelectorAll('.viewport img')].every(img=>!img.hidden&&img.naturalWidth>0));
  await shot('site-mobile',true);await shot('site-mobile-hero');
  await page.locator('.movie').first().evaluate(el=>el.scrollIntoView({behavior:'instant',block:'center'}));
  assert.equal(await page.locator('video').first().evaluate(v=>v.getBoundingClientRect().bottom<=innerHeight),true);
  assert.equal(await page.locator('video').evaluateAll(nodes=>nodes.every(v=>v.paused)),true);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForFunction(()=>!document.querySelector('video').paused);
  for(const width of [320,375,430,768,1024,1366]){
    await page.setViewportSize({width,height:800});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,'overflow at '+width);
  }
  assert.deepEqual(errors,[]);
});

test('介绍页 | 通过 HTTP 访问时无播放按钮，下载无版本号的扩展包', {timeout:40000},async t=>{
  const http=require('node:http');
  const server=http.createServer(async(req,res)=>{
    const resource=req.url.slice(1);
    if(!/^(?:index\.html|picdrop\.zip|style\.css|page\.js|releases\.js|media\/[\w-]+\.(?:png|webp|mp4))$/.test(resource)){
      res.writeHead(404);res.end();return;
    }
    const types={zip:'application/zip',html:'text/html',css:'text/css',js:'text/javascript',png:'image/png',webp:'image/webp',mp4:'video/mp4'};
    try{
      const bytes=await fs.readFile(path.join(root,'site',resource));
      res.writeHead(200,{'Content-Type':types[resource.split('.').at(-1)],'Content-Length':bytes.length});
      res.end(bytes);
    }catch{res.writeHead(404);res.end()}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const browser=await chromium.launch({channel:'chromium',headless:true,args:['--disable-gpu']});
  t.after(()=>browser.close());
  const page=await browser.newPage({reducedMotion:'reduce'});
  await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');
  assert.equal(await page.locator('.movie :is(a,button,input,video[controls])').count(),0);
  const event=page.waitForEvent('download');
  await page.locator('.toplink[download]').click();
  const download=await event;
  assert.equal(download.suggestedFilename(),'picdrop.zip');
  assert.deepEqual(await fs.readFile(await download.path()),await fs.readFile(path.join(root,'dist','picdrop.zip')));
});
