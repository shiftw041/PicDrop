// Keep manager-only state in this closure. No page-level custom events or public commands.
let dismiss;
async function openPanel(){
  dismiss?.();
  const cfg=await Shelf.read();
  const t=text=>PicText.t(text,cfg.lang);
  const say=(zh,en)=>locale(zh,en,cfg.lang);
  const host=document.createElement('div');
  const root=host.attachShadow({mode:'closed'});
  function add(parent,tag,text){
    const node=document.createElement(tag);
    if(text!==undefined)node.textContent=text;
    parent.append(node);
    return node;
  }
  add(root,'style',[
    ':host{all:initial!important}*{box-sizing:border-box}',
    'dialog{color-scheme:light dark;position:fixed;width:min(370px,95vw);max-height:90vh;overflow:auto;margin:auto;border:0;padding:20px;border-radius:18px;background:Canvas;color:CanvasText;font:14px/1.5 system-ui;box-shadow:0 20px 65px #101e3f40}',
    'dialog::backdrop{background:#15204436}header,label,footer{display:flex;align-items:center;justify-content:space-between;gap:8px}',
    'header{font-size:17px;font-weight:bold;margin-bottom:10px}label{padding:6px 0}input,select,textarea,button{font:inherit;color:inherit;accent-color:#1568ff}',
    'button,input:not([type=checkbox]),select,textarea{border:1px solid #879bbe66;padding:5px 8px;border-radius:8px;background:Canvas;max-width:60%}',
    'select,button{cursor:pointer}button{border:0;color:#196fff}button.primary{background:#1568ff;color:white;padding:7px 17px}button:disabled{opacity:.55;cursor:wait}',
    'input[type=checkbox]{width:18px;height:18px}textarea{width:60%;resize:vertical}footer,section{border-top:1px solid #879bbe55;padding-top:12px;margin-top:12px}',
    'small{display:block;color:inherit;opacity:.78;margin-top:6px}small.error{color:#e35445;opacity:1}div{display:flex;align-items:center;gap:5px;overflow:auto}div button{padding:0;position:relative}canvas{display:block;border-radius:7px}'
  ].join('\n'));
  const dialog=add(root,'dialog');
  dialog.setAttribute('aria-label','PicDrop');
  const header=add(dialog,'header');
  add(header,'span','图兜 PicDrop');
  const quit=add(header,'button','×');
  quit.setAttribute('aria-label',t('关闭'));
  quit.onclick=()=>dialog.close();
  dialog.onclose=()=>host.remove();
  dismiss=()=>{dialog.close();host.remove()};
  const fields={};
  function field(key,label,type,initial,choices=[]){
    const row=add(dialog,'label');
    add(row,'span',label);
    const node=fields[key]=add(row,type==='select'||type==='textarea'?type:'input');
    if(type==='select')for(const [id,title] of choices)add(node,'option',t(title)).value=id;
    if(type==='checkbox'){node.type=type;node.checked=initial}
    else {node.value=initial;node.autocomplete='off'}
    return node;
  }
  for(const [key,label] of [['drag','拖动收图'],['quick','短拖快存'],['right','右键收图'],['classify','分类收藏'],['notes','保存时备注']]){
    field(key,t(label),'checkbox',cfg[key]);
  }
  field('panel',t('弹窗类型'),'select',cfg.panel,[['float','弹窗式'],['dock','吸底式'],['none','禁用']]);
  field('naming',t('图片命名'),'select',cfg.naming,[['original','原始文件名'],['auto','自动命名'],['date','日期时间']]);
  field('theme',t('界面设置'),'select',cfg.theme,[['system','跟随系统'],['light','浅色'],['dark','深色']]);
  field('lang',t('语言'),'select',cfg.lang,[['auto','跟随浏览器'],['zh','简体中文'],['en','English']]);
  const path=field('path',t('下载子目录'),'text',cfg.target.path);
  path.disabled=GM_info.downloadMode!=='browser';
  if(path.disabled)add(dialog,'small',say('当前下载模式以分类名作文件名前缀。使用浏览器 API 模式可指定下载子目录。','This mode prefixes names with the folder. Browser API mode supports subfolders.'));
  const names=field('folders',say('分类，每行一个','One folder per line'),'textarea',cfg.folders.join('\n'));
  names.rows=3;
  const pick=field('favorite',t('默认收藏夹'),'select','');
  const lines=()=>names.value.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
  const refresh=()=>{
    const value=pick.value;
    pick.replaceChildren();
    add(pick,'option',t('根目录')).value='';
    if(fields.classify.checked)for(const name of lines().slice(0,8))add(pick,'option',name).value=name;
    pick.value=lines().includes(value)&&fields.classify.checked?value:'';
    names.parentElement.style.display=pick.parentElement.style.display=fields.classify.checked?'flex':'none';
    fields.notes.disabled=fields.right.disabled=fields.quick.disabled=fields.panel.value==='none';
  };
  names.oninput=fields.classify.onchange=fields.panel.onchange=refresh;
  refresh();if(cfg.classify)pick.value=cfg.favorite;
  const section=add(dialog,'section');
  const title=add(section,'strong');
  const strip=add(section,'div');
  const note=add(section,'input');
  note.placeholder=t('统一备注（选填）');note.maxLength=500;
  const batch=add(section,'button',t('全部保存'));
  fields.notes.onchange=()=>{note.hidden=!fields.notes.checked||fields.notes.disabled};
  fields.panel.onchange=()=>{refresh();fields.notes.onchange()};
  fields.notes.onchange();
  function redraw(){
    section.hidden=!tray.length;
    title.textContent=t('图片暂存')+' · '+tray.length;
    strip.replaceChildren();
    batch.disabled=savingTray;
    for(const item of tray){
      const remove=add(strip,'button');
      remove.title=say('移除','Remove')+' · '+(item.stem||item.ext);
      remove.disabled=savingTray;
      remove.onclick=e=>{
        const i=tray.indexOf(item);
        if(e.isTrusted&&!savingTray&&i>=0){tray.splice(i,1);redraw()}
      };
      const canvas=add(remove,'canvas');canvas.width=canvas.height=46;
      createImageBitmap(new Blob([item.bytes]),{resizeWidth:46,resizeHeight:46}).then(img=>{
        canvas.getContext('2d').drawImage(img,0,0,46,46);img.close();
      }).catch(()=>{remove.textContent=item.ext});
    }
  }
  redraw();
  add(dialog,'small',say('轻拖松手快存，继续按住可选择位置。暂存仅限本页，刷新前请保存。','Drag and release to save. Hold to choose a folder. Save the tray before leaving or refreshing this page.'));
  const status=add(dialog,'small');
  status.setAttribute('role','status');
  const foot=add(dialog,'footer');
  add(foot,'span','Tampermonkey');
  const apply=add(foot,'button',t('应用'));apply.className='primary';
  function collect(){
    const result={...cfg,target:{type:'downloads',path:path.value},folders:lines()};
    for(const key of ['drag','quick','right','classify','notes'])result[key]=fields[key].checked;
    for(const key of ['theme','lang','panel','naming','favorite'])result[key]=fields[key].value;
    return saveSettings(result);
  }
  function issue(error){status.className='error';status.textContent=t(error.message)}
  apply.onclick=e=>{
    if(!e.isTrusted)return;
    try{collect();dialog.close()}catch(error){issue(error)}
  };
  batch.onclick=async e=>{
    if(!e.isTrusted||savingTray)return;
    let failedNote=false;
    try{
      const current=collect();
      const text=note.hidden?'':note.value.trim();
      savingTray=true;redraw();
      for(const item of [...tray]){
        const result=await writePicture(item,current,Shelf.favorite(current),text);
        failedNote||=result.noteFailed;
        tray.shift();
      }
      status.className='';
      status.textContent=t(failedNote?'暂存图片未能全部写入备注':'已保存');
    }catch(error){issue(error)}
    finally{savingTray=false;redraw()}
  };
  document.documentElement.append(host);
  dialog.showModal();
}
