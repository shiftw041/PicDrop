// The script manager owns settings. No settings or image data are stored on the visited origin.
const prefKey='picdrop.preferences';
const tray=[];
const changes=new Set();
const inFlight=new Set();
let savingTray=false;
function createAdapter(){
  return {
    runtime:{id:'picdrop-userscript',sendMessage:handle},
    storage:{
      local:{get:async()=>GM_getValue(prefKey,{})},
      onChanged:{addListener:fn=>changes.add(fn)}
    }
  };
}
function changed(){for(const fn of changes)fn({},'local')}
function saveSettings(raw){
  const cfg=Shelf.settings(raw);
  GM_setValue(prefKey,cfg);
  changed();
  return cfg;
}
if(typeof GM_addValueChangeListener==='function'){
  GM_addValueChangeListener(prefKey,(_key,_before,_after,remote)=>{if(remote)changed()});
}
function locale(zh,en,lang){return PicText.language(lang)==='en'?en:zh}
GM_registerMenuCommand(locale('图兜 · 偏好设置与暂存','PicDrop · Preferences & tray'),openPanel);

// Reserve a local sequence number. The manager still uniquifies colliding files.
function nextIndex(target,folder,day,reserve){
  const key='picdrop.serial.'+JSON.stringify([target.path,folder]);
  const last=GM_getValue(key,null);
  const index=last?.day===day?last.index+1:1;
  if(reserve)GM_setValue(key,{day,index});
  return index;
}
function readRemote(url){
  return new Promise((resolve,reject)=>{
    const failed=()=>reject(Error('图片服务器未提供文件，未保存'));
    let request;
    request=GM_xmlhttpRequest({
      method:'GET',url,responseType:'arraybuffer',anonymous:true,timeout:22000,
      onprogress:e=>{
        if(e.loaded>Shelf.MAX_BYTES || e.total>Shelf.MAX_BYTES){
          reject(Error('图片超过 24 MiB，未保存'));request?.abort();
        }
      },
      onload:res=>{
        if(res.status<200 || res.status>=300 || !res.response)return failed();
        if(res.finalUrl && !Shelf.sourceAllowed(res.finalUrl))return failed();
        resolve(new Uint8Array(res.response));
      },
      onerror:failed,onabort:failed,ontimeout:()=>reject(Error('读取超时，未保存'))
    });
  });
}
async function picture(url){
  if(!Shelf.sourceAllowed(url))throw Error('不支持这个图片地址或文件过大');
  const bytes=url.startsWith('data:')?
    Uint8Array.from(atob(url.slice(url.indexOf(',')+1)),c=>c.charCodeAt(0)):await readRemote(url);
  if(bytes.length>Shelf.MAX_BYTES)throw Error('图片超过 24 MiB，未保存');
  const ext=Shelf.fileType(bytes);
  return {bytes,ext,stem:Shelf.originalStem(url)};
}
function download(blob,name,lang){
  const issue=locale('下载失败，请检查油猴的下载权限和模式','Check userscript download permissions and mode',lang);
  if(typeof GM_download!=='function'||GM_info.downloadMode==='disabled')throw Error(issue);
  return new Promise((resolve,reject)=>{
    const failed=()=>reject(Error(issue));
    const job=GM_download({url:blob,name,conflictAction:'uniquify',saveAs:false,
      onload:()=>resolve(),onerror:failed,ontimeout:failed});
    job?.catch?.(failed);
  });
}
async function writePicture(item,cfg,category,note){
  const {bytes,ext,stem}=item;
  const path=Shelf.route(cfg,category,cfg.target);
  const tagged=note?embedComment(bytes,ext,note):null;
  const blob=new Blob([tagged||bytes],{type:'image/'+(ext==='jpg'?'jpeg':ext)});
  const name=await imageName({...cfg,category},ext,stem);
  // Only the browser download API understands subdirectories.
  const filename=GM_info.downloadMode==='browser'?[path,name].filter(Boolean).join('/'):
    (category?folderPrefix(cfg.target,category)+'_':'')+name;
  await download(blob,filename,cfg.lang);
  return {ok:true,noteFailed:!!note&&!tagged};
}
async function handle(msg){
  if(msg.kind==='settings'){await openPanel();return {ok:true}}
  const cfg=await Shelf.read();
  if(msg.kind==='add'){
    saveSettings({...cfg,folders:[...cfg.folders,msg.name]});
    return {ok:true};
  }
  if(!['save','stage'].includes(msg.kind)||!['right','drag'].includes(msg.gesture)||!cfg[msg.gesture])
    throw Error('此操作已关闭');
  Shelf.route(cfg,msg.category,msg.target);
  if(msg.quick&&msg.category!==Shelf.favorite(cfg))throw Error('默认收藏夹已改变，请重新选择');
  if(inFlight.has(msg.url))throw Error('这张图片正在保存');
  if(inFlight.size>=5)throw Error('还有多张图片正在保存，请稍后重试');
  inFlight.add(msg.url);
  try{
    const item=await picture(msg.url);
    if(msg.kind==='stage'){
      if(tray.length>=12 || tray.reduce((n,t)=>n+t.bytes.length,item.bytes.length)>64*1024*1024)
        throw Error('暂存已满，请先保存或移除图片');
      tray.push(item);
      return {ok:true,count:tray.length};
    }
    const note=cfg.notes&&!msg.quick&&cfg.panel!=='none'?msg.note?.slice(0,500).trim():'';
    return await writePicture(item,cfg,msg.category,note);
  }finally{inFlight.delete(msg.url)}
}
