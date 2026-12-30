import {imageName} from './naming.js';
import {listItems} from './library.js';
import {controls} from './quick.js';
import {setupOptions} from './options.js';

const $=id=>document.getElementById(id);
const full=document.body.dataset.page==='options';
const switches=['drag','quick','right','notes','classify'];
let cfg, timer, revision=0, inPrefs=false, renderOptions;
const t=key=>PicText.t(key,cfg?.lang);

function notice(message,err=false){
  clearTimeout(timer);
  $('status').textContent=t(message);
  $('status').className=err?'problem':'';
  $('status').hidden=false;
  timer=setTimeout(()=>$('status').hidden=true,err?4700:1600);
}
function failure(err){
  if(err.name==='AbortError')return;
  notice(err.name==='Error'?err.message:'操作未完成',true);
}
async function send(kind,data={}){
  const res=await chrome.runtime.sendMessage({kind,...data});
  if(!res?.ok)throw Error(res?.error||'设置无效');
  return res;
}
function page(show){
  inPrefs=show;
  $('prefTop').hidden=$('prefs').hidden=!show;
  $('homeTop').hidden=$('home').hidden=show;
}
function openOptions(section){
  chrome.tabs.create({url:chrome.runtime.getURL('options.html#'+section)}).catch(failure);
}
function bind(){
  $('app').innerHTML=controls(t,full);
  const change=(kind,data)=>send(kind,data).catch(err=>{failure(err);render().catch(failure)});
  for(const key of switches)$(key).onchange=e=>change('toggle',{key,value:e.target.checked});
  for(const key of ['lang','naming'])$(key).onchange=e=>change('pref',{key,value:e.target.value});
  document.querySelectorAll('.choice').forEach(btn=>{
    btn.onclick=()=>change('pref',{key:btn.dataset.key,value:btn.dataset.id});
  });
  $('favorite').onchange=e=>change('favorite',{name:e.target.value});
  $('help').onclick=()=>send('help').catch(failure);
  if(full){
    renderOptions=setupOptions({$,t,send,notice,failure,settings:()=>cfg});
  }else{
    $('preferences').onclick=()=>page(true);
    $('back').onclick=()=>page(false);
    $('settings').onclick=$('location').onclick=()=>openOptions('storage');
    $('manage').onclick=()=>openOptions('folders');
    page(inPrefs);
  }
}
async function render(){
  const rev=++revision;
  const next=await Shelf.read();
  if(rev!==revision)return;
  const rebuild=!cfg || cfg.lang!==next.lang;
  cfg=next;
  const html=document.documentElement;
  html.lang=PicText.language(cfg.lang);
  html.dataset.theme=cfg.theme;
  document.title='图兜 PicDrop'+(full?' · '+t('偏好设置'):'');
  if(rebuild)bind();
  const off=cfg.panel==='none';
  for(const key of switches)$(key).checked=cfg[key];
  $('quick').checked=cfg.quick||off;
  $('quick').disabled=!cfg.drag||off;
  $('right').disabled=$('notes').disabled=off;
  if(off)$('right').checked=$('notes').checked=false;
  $('quickRow').title=t(off?'关闭弹窗后，拖动直存，右键使用原菜单':'拖动 24 像素后松手，继续按住可选分类');
  $('rightRow').title=t('按住 Shift 可使用浏览器右键菜单');
  $('favoriteRow').hidden=!cfg.classify||!cfg.drag||(!cfg.quick&&!off);
  $('favorite').replaceChildren(new Option(t('根目录'),''),...cfg.folders.map(name=>new Option(name,name)));
  $('favorite').value=cfg.favorite;
  $('dest').textContent=Shelf.rootLabel(cfg.target,cfg.lang);
  if(!full){
    $('where').textContent=$('dest').textContent;
    $('manage').hidden=!cfg.classify;
  }
  for(const key of ['lang','naming'])$(key).value=cfg[key];
  for(const btn of document.querySelectorAll('.choice')){
    btn.setAttribute('aria-pressed',String(cfg[btn.dataset.key]===btn.dataset.id));
  }
  $('noneHint').hidden=!off;
  $('noteHint').hidden=!cfg.notes||off;
  $('example').textContent=await imageName({...cfg,category:Shelf.favorite(cfg)},'jpg','coast',false);
  if(rev!==revision)return;
  document.body.removeAttribute('data-loading');
  await renderTray();
  if(full)await renderOptions();
}
let previewUrls=[],trayRevision=0;
async function renderTray(){
  const id=++trayRevision;
  const [items,{savingTray}]=await Promise.all([listItems(),chrome.storage.session.get('savingTray')]);
  if(id!==trayRevision||!cfg)return;
  const select=$('trayCategory'),previous=select.value;
  previewUrls.forEach(url=>URL.revokeObjectURL(url));previewUrls=[];
  $('strip').replaceChildren();
  const empty=!items.length;
  $('tray').hidden=empty;
  if(empty){$('batchNote').value='';return}
  $('trayCount').textContent=items.length+' / 12';
  const choice=select.options.length?previous:Shelf.favorite(cfg);
  select.replaceChildren(new Option(Shelf.rootLabel(cfg.target,cfg.lang),''),...(cfg.classify?cfg.folders.map(f=>new Option(f,f)):[]));
  select.value=cfg.classify&&cfg.folders.includes(choice)?choice:'';
  select.disabled=!!savingTray;
  $('batchNote').hidden=!cfg.notes||cfg.panel==='none';
  $('batchNote').disabled=!!savingTray;
  for(const item of items){
    const tile=document.createElement('div'),photo=document.createElement('img'),remove=document.createElement('button');
    photo.src=URL.createObjectURL(item.blob);previewUrls.push(photo.src);
    photo.alt=photo.title=item.stem||'PicDrop';
    remove.type='button';remove.textContent='×';remove.disabled=!!savingTray;
    remove.title=t('移除')+' '+photo.title;
    remove.setAttribute('aria-label',remove.title);
    remove.onclick=()=>send('removeItem',{id:item.id}).then(renderTray).catch(failure);
    tile.append(photo,remove);$('strip').append(tile);
  }
  $('saveTray').disabled=!!savingTray;
  $('saveTray').textContent=t(savingTray?'下载中':'全部保存');
  $('saveTray').onclick=async()=>{
    $('saveTray').disabled=true;
    try{
      const result=await send('saveTray',{ids:items.map(x=>x.id),category:select.value,target:cfg.target,
        note:$('batchNote').hidden?'':$('batchNote').value});
      if(result.noteFailed)notice('暂存图片未能全部写入备注',true);
      else notice(result.pending?'请在浏览器下载列表查看进度':'已保存');
    }catch(err){failure(err)}
    finally{render().catch(failure)}
  };
}
chrome.storage.onChanged.addListener((changes,area)=>{
  if(area==='local')render().catch(failure);
  if(area==='session'&&changes.trayVersion&&cfg)renderTray().catch(failure);
});
render().catch(failure);
