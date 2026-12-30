const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../extension/shared.js');
const {folder,folders,subpath,sourceAllowed,fileType,settings,route,defaults,originalStem}=Shelf;
const {formatName,timestamp,folderPrefix}=require('../extension/naming.js');

test('禁止目录穿越、绝对路径、保留名及歧义文件名',()=>{
  for(const value of ['../x','C:/private','/tmp','\\\\share','CON','LPT2.jpg','prn','a/b','a\\b','.git','..','ab.',' x. ',':','?','\x00','\u202e.exe']){
    assert.throws(()=>folder(value),Error,value);
  }
  for(const path of ['../x','C:/private','/tmp','\\\\share','a//c','a/../b','a/b/c/d/e']){
    assert.throws(()=>subpath(path));
  }
  assert.equal(subpath('照片\\风景'),'照片/风景');
  assert.equal(subpath(''),'');
  assert.throws(()=>folders(['Tip',' tip ']));
  assert.throws(()=>folders(Array.from({length:9},(_,i)=>String(i))));
  assert.equal(folders(['  灵感  '])[0],'灵感');
});
test('普通网页和受支持的内嵌图片可以保存，拒绝非图片、本地路径和带凭据的地址',()=>{
  for(const x of ['javascript:void 0','file:///C:/demo.png','https://user:pass@host/test','data:text/html;base64,QQ==','data:image/svg+xml;base64,QQ==','blob:1',null]){
    assert.equal(sourceAllowed(x),false);
  }
  for(const x of ['https://example.org/img?q=1','http://example.org','data:image/webp;base64,QQ=='])assert.ok(sourceAllowed(x));
});
test('按字节识别格式，不接受伪装成图片的服务错误',()=>{
  assert.equal(fileType(Buffer.from([255,216,255,225])),'jpg');
  assert.equal(fileType(Buffer.from([137,80,78,71,13,10,26,10])),'png');
  assert.equal(fileType(Buffer.from('RIFFxxxxWEBP')),'webp');
  assert.equal(fileType(Buffer.from('GIF89a')),'gif');
  assert.equal(fileType(Buffer.from('0000ftypavif')),'avif');
  for(const x of ['<html>login','<svg></svg>','','MZ...'])assert.throws(()=>fileType(Buffer.from(x)));
});
test('保存时仅接受已配置的根目录和分类，避免误写到刚切换的目录',()=>{
  const base=settings(defaults);
  assert.equal(route(base,'',base.target),'picdrop');
  assert.equal(base.quick,true);
  assert.equal(base.classify,false);
  assert.equal(base.notes,false);
  assert.equal(Shelf.favorite({...base,favorite:'设计'}),'');
  assert.throws(()=>route(base,'设计',base.target));
  const cfg=settings({...defaults,classify:true});
  assert.equal(route(cfg,'设计',{path:'picdrop',type:'downloads'}),'picdrop/设计');
  assert.throws(()=>route(cfg,'../outside',cfg.target));
  assert.throws(()=>route(cfg,'unknown',cfg.target));
  assert.throws(()=>route(cfg,'灵感',{type:'downloads',path:'改变'}));
  const custom=settings({...defaults,target:{type:'directory',id:'000',name:'Files'}});
  assert.throws(()=>route(custom,'',{type:'directory',id:'xyz',name:'Files'}));
  assert.equal(route(custom,'',custom.target),'');
});
test('指定目录拒绝写权限、重名和半途失败时不报告成功',async()=>{
  const {writeNew}=await import('../extension/dir.js');
  const root={queryPermission:async()=>'denied'};
  await assert.rejects(writeNew(root,'','demo.png',{}),/授权/);
  root.queryPermission=async()=>'granted';
  root.getFileHandle=async()=>({});
  await assert.rejects(writeNew(root,'','demo.png',{}),/同名/);
  let aborted=false;
  root.getFileHandle=async(name,opts)=>{
    if(!opts?.create)throw Object.assign(Error(),{name:'NotFoundError'});
    return {createWritable:async()=>({write:async()=>{throw Error('IO')},abort:async()=>{aborted=true}})};
  };
  await assert.rejects(writeNew(root,'','demo.png',{}),/IO/);assert.ok(aborted);

});
test('短拖按松手距离和窗口范围判定，失效分类不参与快存',()=>{
  assert.equal(Shelf.ready(123,120,100,120,800,640),false);
  assert.equal(Shelf.ready(124,120,100,120,800,640),true);
  assert.equal(Shelf.ready(80,100,100,120,800,640),true);
  assert.equal(Shelf.ready(800,90,100,120,800,640),false);
  assert.equal(Shelf.ready(-5,90,100,120,800,640),false);
  assert.equal(Shelf.settings({...defaults,quick:true,favorite:'已移除'}).quick,false);
});
test('原始文件名清除参数、转换后缀和保留名，实际格式决定扩展名',()=>{
  const time=timestamp(new Date(2026,0,5,9,7,43));
  assert.equal(time,'20260105090743');
  const from=url=>formatName('png','original',originalStem(url),'PicDrop',time,1);
  assert.equal(from('https://example.org/%E6%B5%B7%20sea.jpg!w480?token=abc#123'),'海 sea.png');
  assert.equal(from('https://example.org/..%2fA%3FB.png'),'_A_B.png');
  assert.equal(from('data:image/png;base64,QQ=='),'PicDrop_20260105090743_001.png');
  assert.equal(from('https://example.org/CON.webp'),'PicDrop_20260105090743_001.png');
  assert.equal(formatName('jpg','date','','',time),'2026-01-05_09-07-43.jpg');
});
test('按实际目录名、时间和序号命名，常用词译为英文，其他汉字使用拼音',()=>{
  const name=(path,category)=>folderPrefix({type:'downloads',path},category);
  assert.equal(name('picdrop','摄影'),'Photography');
  assert.equal(name('picdrop/旅行',''),'Travel');
  assert.equal(name('picdrop/素材','鹿鸣谷'),'LuMingGu');
  assert.equal(name('',''),'Downloads');
  assert.equal(name('','🎨'),'PicDrop');
  assert.equal(name('','UI 设计'),'UI-Design');
  assert.equal(folderPrefix({type:'directory',name:'海报设计'}),'PosterDesign');
  assert.equal(formatName('webp','auto','ignored','Photos','20260201093005',32),'Photos_20260201093005_032.webp');
  assert.equal(formatName('png','auto','','Test','20260201093005',1008),'Test_20260201093005_1008.png');
});
test('自定义目录重名时自动编号，只写图片',async()=>{
  const {writeNew}=await import('../extension/dir.js');
  const files=new Map([['photo.png','first'],['photo (1).png.txt','keep']]);
  const root={
    queryPermission:async()=>'granted',
    async getFileHandle(name,opts){
      if(!files.has(name)&&!opts?.create)throw Object.assign(Error(),{name:'NotFoundError'});
      return {createWritable:async()=>({write:async data=>files.set(name,data),close:async()=>{}})};
    }
  };
  const result=await writeNew(root,'','photo.png','image');
  assert.equal(result.name,'photo (1).png');
  assert.equal(files.size,3);
  assert.equal(files.get('photo (1).png.txt'),'keep');
  assert.equal(files.get('photo.png'),'first');
});
test('升级保留用户的目录、分类和默认收藏夹',async()=>{
  const target={type:'downloads',path:'旧目录'};
  globalThis.chrome={storage:{local:{get:async()=>({target,folders:['蓝色'],favorite:'蓝色',quick:true})}}};
  try{
    const cfg=await Shelf.read();assert.deepEqual(cfg.target,target);
    assert.equal(cfg.classify,true);assert.equal(Shelf.favorite(cfg),'蓝色');
  }finally{delete globalThis.chrome}
});
