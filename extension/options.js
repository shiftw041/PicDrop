import {getRoot,setRoot,removeRoot} from './dir.js';
import {icon} from './quick.js';

export function setupOptions({$,t,send,notice,failure,settings}){
  let previous;
  $('pathEdit').hidden=location.hash!=='#storage';
  $('settings').onclick=()=>{
    $('pathEdit').hidden=!$('pathEdit').hidden;
    if(!$('pathEdit').hidden)$('path').focus();
  };
  async function changeTarget(target){
    const old=settings().target;
    await send('target',{target});
    if(old.type==='directory'&&old.id!==target.id)await removeRoot(old.id).catch(()=>{});
    notice('已保存设置');
  }
  $('pick').onclick=async()=>{
    let id;
    try{
      const handle=await window.showDirectoryPicker({mode:'readwrite',id:'image-root'});
      if(await handle.queryPermission({mode:'readwrite'})!=='granted')throw Error('未获得写入权限');
      id=crypto.randomUUID();
      await setRoot(id,handle);
      await changeTarget({type:'directory',name:handle.name,id});
    }catch(err){
      if(id&&settings().target.id!==id)await removeRoot(id).catch(()=>{});
      failure(err);
    }
  };
  if(!window.showDirectoryPicker){$('pick').disabled=true;$('pick').textContent=t('此浏览器不支持选目录')}
  $('reauth').onclick=async()=>{
    try{
      const handle=await getRoot(settings().target.id);
      if(!handle)throw Error('请重新选择文件夹');
      if(await handle.requestPermission({mode:'readwrite'})!=='granted')throw Error('未获得写入权限');
      await checkPermission(settings().target);
    }catch(err){failure(err)}
  };
  $('downloads').onsubmit=async e=>{
    e.preventDefault();
    try{await changeTarget({type:'downloads',path:Shelf.subpath($('path').value)})}
    catch(err){failure(err)}
  };
  $('newFolder').onsubmit=async e=>{
    e.preventDefault();
    try{
      await send('add',{name:Shelf.folder($('folder').value)});
      $('folder').value='';
    }catch(err){failure(err)}
  };
  async function saveList(names){
    try{
      const result=await send('folders',{names:Shelf.folders(names)});
      notice(result.cleared?'已移除默认收藏夹，短拖快存已关闭':'已更新');
    }catch(err){failure(err)}
  }
  function listRow(name,index,all){
    const row=document.createElement('form');row.className='folderRow';
    const input=document.createElement('input');input.value=name;input.maxLength=32;input.required=true;
    input.autocomplete='off';input.setAttribute('aria-label',t('分类')+' '+(index+1));
    row.append(input);
    function button(glyph,label,fn){
      const btn=document.createElement('button');btn.innerHTML=icon(glyph);btn.className='ico';
      btn.title=t(label)+' '+name;
      btn.setAttribute('aria-label',btn.title);btn.type=fn?'button':'submit';if(fn)btn.onclick=fn;
      row.append(btn);return btn;
    }
    row.onsubmit=e=>{
      e.preventDefault();const names=all.slice();names[index]=input.value;saveList(names);
    };
    const save=button('check','保存');
    save.disabled=true;
    input.oninput=()=>save.disabled=input.value===name;
    button('up','上移',()=>{
      const names=all.slice();names.splice(index,1);names.splice(index-1,0,name);saveList(names);
    }).disabled=index===0;
    button('minus','移除',()=>saveList(all.filter(n=>n!==name)));
    return row;
  }
  async function checkPermission(target){
    $('state').textContent='';
    $('reauth').hidden=true;
    if(target.type!=='directory')return;
    const handle=await getRoot(target.id).catch(()=>null);
    const ok=handle&&await handle.queryPermission({mode:'readwrite'}).catch(()=>false)==='granted';
    if(settings().target.id!==target.id)return;
    $('state').textContent=t(ok?'已授权':'需要授权');
    $('state').classList.toggle('attention',!ok);
    $('reauth').hidden=!!ok;
    if(!ok)$('pathEdit').hidden=false;
  }
  return async()=>{
    const cfg=settings();
    $('folders').hidden=!cfg.classify;
    if(JSON.stringify(previous?.folders)!==JSON.stringify(cfg.folders)){
      $('amount').textContent=cfg.folders.length+' / '+Shelf.MAX_FOLDERS;
      $('list').replaceChildren(...cfg.folders.map(listRow));
      $('newFolder').hidden=cfg.folders.length>=Shelf.MAX_FOLDERS;
    }
    const changed=JSON.stringify(previous?.target)!==JSON.stringify(cfg.target);
    previous=cfg;
    if(changed){
      $('path').value=cfg.target.path??'picdrop';
      await checkPermission(cfg.target);
    }
  };
}
