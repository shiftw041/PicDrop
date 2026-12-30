const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');

test('Userscript | trusted gestures, GM adapter, tray, embedded note and origin isolation', {timeout:45000},async t=>{
  const browser=await chromium.launch({channel:process.env.PICDROP_BROWSER||'chromium',headless:true,args:['--disable-gpu']});
  t.after(()=>browser.close());
  const page=await browser.newPage({locale:'zh-CN'});
  page.setDefaultTimeout(5500);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const source=await fs.readFile(path.join(root,'site/picdrop.user.js'),'utf8');
  const icon=await fs.readFile(path.join(root,'extension/icons/practice.png'));
  await page.route('https://example.test/**',route=>route.fulfill({contentType:'text/html;charset=utf-8',body:'<img width="490" src="https://images.test/forest.png"><input id="a">'}));
  await page.route('https://images.test/**',route=>route.fulfill({contentType:'image/png',body:icon}));
  await page.goto('https://example.test/');
  await page.evaluate(png=>{
    // Expose test-only shadow trees and a manager double on this isolated fixture.
    const attach=Element.prototype.attachShadow;
    Element.prototype.attachShadow=function(){return attach.call(this,{mode:'open'})};
    window.files=[];window.data={};window.GM_info={downloadMode:'browser'};
    window.GM_getValue=(k,d)=>data[k]??d;
    window.GM_setValue=(k,v)=>{data[k]=structuredClone(v)};
    window.GM_registerMenuCommand=(_title,fn)=>{window.panel=fn};
    window.GM_xmlhttpRequest=opt=>{
      if(!opt.anonymous||opt.url!=='https://images.test/forest.png')throw Error('unexpected image request');
      opt.onload({status:200,response:Uint8Array.from(window.bad?[42,42]:png).buffer});
    };
    window.GM_download=async opt=>{
      if(!(opt.url instanceof Blob))throw Error('expected Blob');
      if(window.failDownload){opt.onerror({error:'not_permitted'});return}
      files.push({name:opt.name,bytes:[...new Uint8Array(await opt.url.arrayBuffer())]});
      opt.onload();
    };
  },[...icon]);
  await page.addScriptTag({content:source});
  assert.deepEqual(errors,[]);
  assert.equal(await page.evaluate(()=>typeof window.Shelf),'undefined');
  async function drag(){
    await page.mouse.move(96,98);await page.mouse.down();
    await page.mouse.move(153,104,{steps:3});await page.mouse.up();
  }
  await drag();
  await page.waitForFunction(()=>files.length===1);
  const first=await page.evaluate(()=>files[0]);
  assert.equal(first.name,'picdrop/forest.png');
  assert.deepEqual(Buffer.from(first.bytes),icon);
  await page.evaluate(()=>panel());
  const dialog=page.locator('dialog');
  await dialog.getByRole('checkbox',{name:'分类收藏'}).check();
  await dialog.getByRole('checkbox',{name:'保存时备注'}).check();
  await dialog.getByRole('combobox',{name:'默认收藏夹'}).selectOption('设计');
  await dialog.getByRole('combobox',{name:'图片命名'}).selectOption('auto');
  await dialog.getByRole('button',{name:'应用'}).click();
  await dialog.waitFor({state:'detached'});
  await page.mouse.click(95,90,{button:'right'});
  await page.locator('.stash').click();
  await page.locator('.toast').filter({hasText:'已暂存'}).waitFor();
  await page.evaluate(()=>panel());
  await dialog.getByPlaceholder('统一备注（选填）').fill('海岸配色');
  await page.evaluate(()=>window.failDownload=true);
  await dialog.getByText('全部保存').click();
  await dialog.getByRole('status').filter({hasText:'下载失败'}).waitFor();
  assert.equal(await dialog.locator('canvas').count(),1);
  await page.evaluate(()=>window.failDownload=false);
  await dialog.getByText('全部保存').click();
  await page.waitForFunction(()=>files.length===2);
  const second=await page.evaluate(()=>files[1]);
  assert.match(second.name,/^picdrop\/设计\/Design_\d{14}_002\.png$/);
  assert.ok(Buffer.from(second.bytes).includes(Buffer.from('海岸配色')));
  assert.equal(await dialog.locator('canvas').count(),0);
  await dialog.getByText('×').click();
  await page.evaluate(()=>window.bad=true);
  await drag();
  await page.locator('.toast.err').waitFor();
  assert.equal(await page.evaluate(()=>files.length),2);
  assert.deepEqual(errors,[]);
});
