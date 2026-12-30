import './i18n.js';
import './shared.js';
import {removeItem} from './library.js';

const ownURL = page => chrome.runtime.getURL(page);
const loads = new Set();
let opening, closing, updates=Promise.resolve();
function trustedPage(sender, page) {
  return sender.url?.split('#')[0] === ownURL(page) && sender.id===chrome.runtime.id;
}
function web(sender) {
  return sender.tab && sender.frameId===0 && /^https?:\/\//.test(sender.url || '');
}
async function help() {
  await chrome.windows.create({url:ownURL('welcome.html'),type:'popup',width:440,height:530,focused:true});
}
chrome.runtime.onInstalled.addListener(({reason})=>{
  if (reason==='install') help().catch(()=>chrome.tabs.create({url:ownURL('welcome.html')}));
});

async function ensureOffscreen() {
  if (closing) await closing;
  if (!opening) {
    opening = (async()=>{
      const contexts = await chrome.runtime.getContexts({
        contextTypes:['OFFSCREEN_DOCUMENT'],documentUrls:[ownURL('offscreen.html')]
      });
      if (!contexts.length) {
        await chrome.offscreen.createDocument({
          url:'offscreen.html',reasons:['BLOBS'],
          justification:'验证用户选中的图片格式，将原文件交给下载管理器或已授权文件夹。'
        });
      }
    })().finally(()=>{opening=undefined});
  }
  await opening;
}
const offscreen = msg => chrome.runtime.sendMessage({...msg,to:'offscreen'});
function finishDownload(id) {
  return new Promise(resolve=>{
    let done=false;
    function complete(value) {
      if (done) return;
      done=true;
      clearTimeout(deadline);
      chrome.downloads.onChanged.removeListener(onChange);
      resolve(value);
    }
    function check(state) {
      if (state==='complete') complete({ok:true});
      if (state==='interrupted') complete({ok:false,error:'下载中断或已取消，请查看下载列表'});
    }
    function onChange(change) {
      if (change.id===id && change.state) check(change.state.current);
    }
    const deadline=setTimeout(()=>complete({ok:true,pending:true}),25000);
    chrome.downloads.onChanged.addListener(onChange);
    chrome.downloads.search({id}).then(([item])=>check(item?.state)).catch(()=>{});
  });
}

async function save(task,sender) {
  if (!Shelf.sourceAllowed(task.url)) throw Error('不支持这个图片地址或文件过大');
  const cfg=await Shelf.read();
  if (!['right','drag'].includes(task.gesture) || !cfg[task.gesture]) throw Error('此操作已关闭');
  if (task.quick && (!(cfg.quick||cfg.panel==='none') || task.category!==Shelf.favorite(cfg))) throw Error('默认收藏夹已改变，请重新选择');
  if (cfg.panel==='none' && (task.gesture!=='drag' || !task.quick)) throw Error('此操作已关闭');
  const note=cfg.notes&&cfg.panel!=='none'&&!task.quick&&typeof task.note==='string'?task.note.slice(0,500).trim():'';
  const path=Shelf.route(cfg,task.category,task.target);
  const token = sender.tab.id + ':' + task.category + ':' + task.url;
  if (loads.has(token)) throw Error('这张图片正在保存');
  if (loads.size>=5) throw Error('还有多张图片正在保存，请稍后重试');
  loads.add(token);
  try {
    const stage=task.kind==='stage';
    if(stage&&(task.quick||cfg.panel==='none'))throw Error('此操作已关闭');
    const result=await deliver({url:task.url,stage,target:cfg.target,category:task.category,note,naming:cfg.naming},path);
    if(stage)await refreshTray();
    return result;
  }finally{loads.delete(token)}
}

async function deliver(input,path){
  await ensureOffscreen();
  const result=await offscreen({kind:'prepare',...input});
  if(!result?.ok)throw Error(result?.error||'未读到图片');
  if(input.stage||input.target.type==='directory')return result;
  let revoke=result.objectUrl;
  try{
    const filename=path?path+'/'+result.name:result.name;
    let id;
    try{
      id=await chrome.downloads.download({url:revoke,filename,conflictAction:'uniquify',saveAs:false});
    }catch{throw Error('未能启动下载，请检查浏览器下载设置')}
    const status=await finishDownload(id);
    if(status.pending)revoke=undefined;
    return {...status,noteFailed:result.noteFailed};
  }finally{
    if(revoke)offscreen({kind:'release',objectUrl:revoke}).catch(()=>{});
  }
}

let savingTray=false;
const refreshTray=()=>chrome.storage.session.set({trayVersion:crypto.randomUUID(),savingTray});
async function trayAction(msg){
  if(savingTray)throw Error('正在保存暂存图片');
  if(msg.kind==='removeItem'){
    await removeItem(msg.id);
    await refreshTray();
    return {ok:true};
  }
  if(!Array.isArray(msg.ids)||!msg.ids.length||msg.ids.length>12||!msg.ids.every(Number.isSafeInteger))throw Error('操作未完成');
  savingTray=true;
  try{
    await refreshTray();
    const cfg=await Shelf.read();
    const path=Shelf.route(cfg,msg.category,msg.target);
    const note=cfg.notes&&cfg.panel!=='none'&&typeof msg.note==='string'?msg.note.slice(0,500).trim():'';
    let noteFailed=false;
    for(const id of new Set(msg.ids)){
      const result=await deliver({id,target:cfg.target,category:msg.category,naming:cfg.naming,note},path);
      if(!result.ok)throw Error(result.error);
      if(result.pending)return {ok:true,pending:true,noteFailed:noteFailed||result.noteFailed};
      noteFailed||=result.noteFailed;
      // Keep a queued original until the browser confirms that the file was written.
      await removeItem(id);
    }
    return {ok:true,noteFailed};
  }finally{
    savingTray=false;
    await refreshTray();
  }
}
function edit(msg,sender) {
  const operation=updates.then(async()=>{
    const cfg=await Shelf.read();
    let cleared=false;
    if (msg.kind==='add') {
      cfg.folders=Shelf.folders([...cfg.folders,msg.name]);
    } else {
      if (!['popup.html','options.html'].some(n=>trustedPage(sender,n))) throw Error('来源无效');
      if (msg.kind==='toggle' && ['drag','right','quick','classify','notes'].includes(msg.key)) cfg[msg.key]=!!msg.value;
      else if (msg.kind==='pref' && ['theme','panel','lang','naming'].includes(msg.key)) cfg[msg.key]=msg.value;
      else if (msg.kind==='favorite') {
        if(msg.name!=='' && !cfg.folders.includes(msg.name))throw Error('找不到此分类');
        cfg.favorite=msg.name;
      }
      else if (msg.kind==='folders') {
        const names=Shelf.folders(msg.names);
        if (cfg.favorite && !names.includes(cfg.favorite)) {
          if (names.length===cfg.folders.length) cfg.favorite=names[cfg.folders.indexOf(cfg.favorite)];
          else {cfg.favorite='';cleared=cfg.quick;cfg.quick=false}
        }
        cfg.folders=names;
      }
      else if (msg.kind==='target' && trustedPage(sender,'options.html')) cfg.target=msg.target;
      else throw Error('设置无效');
    }
    const clean=Shelf.settings(cfg);
    await chrome.storage.local.set(clean);
    return {ok:true,cfg:clean,cleared};
  });
  updates=operation.catch(()=>{});
  return operation;
}

chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
  if (sender.id!==chrome.runtime.id || !msg || msg.to==='offscreen') return;
  if (msg.kind==='idle' && trustedPage(sender,'offscreen.html')) {
    if (!loads.size && !savingTray && !opening && !closing) {
      closing=chrome.offscreen.closeDocument().catch(()=>{}).finally(()=>{closing=undefined});
    }
    respond(true);
    return;
  }
  const isPage=web(sender);
  if (!isPage && !['welcome.html','popup.html','options.html'].some(p=>trustedPage(sender,p))) return;
  let result;
  switch (msg.kind) {
    case 'save': case 'stage': if (isPage) result=save(msg,sender); break;
    case 'saveTray': case 'removeItem':
      if(trustedPage(sender,'popup.html')||trustedPage(sender,'options.html'))result=trayAction(msg);
      break;
    case 'settings': result=chrome.runtime.openOptionsPage().then(()=>({ok:true})); break;
    case 'help': if (!isPage) result=help().then(()=>({ok:true})); break;
    case 'pref': case 'add': case 'toggle': case 'folders': case 'favorite': case 'target': result=edit(msg,sender);break;
  }
  if (!result) return;
  result.then(respond).catch(err=>respond({ok:false,error:err.message || '操作未完成'}));
  return true;
});
