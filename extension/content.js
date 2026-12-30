(() => {
  'use strict';
  const tutorial=location.protocol==='chrome-extension:' && location.pathname==='/welcome.html';
  const palette=['#d4914c','#8974c4','#4b8db5','#d47879','#4d9b83','#8d9154','#c276a0','#629399'];
  let cfg, anchor, shadow, card, toast, current, drag, frame=0, suppress=null, timer, sequence=0;
  const el=(type,cls,text)=>{
    const node=document.createElement(type);
    if(cls)node.className=cls;
    if(text!==undefined)node.textContent=text;
    return node;
  };
  const t=key=>PicText.t(key,cfg?.lang);
  const label=target=>Shelf.rootLabel(target,cfg.lang);
  const prefersDark=matchMedia('(prefers-color-scheme:dark)');
  function updateTheme(){
    if(anchor)anchor.toggleAttribute('data-dark',cfg?.theme==='dark'||(cfg?.theme==='system'&&prefersDark.matches));
  }
  prefersDark.addEventListener('change',updateTheme);
  const css=`
    :host{all:initial!important;position:fixed!important;left:0!important;top:0!important;width:0!important;
      height:0!important;z-index:2147483647!important;pointer-events:none!important;direction:ltr!important;
      display:block!important;color-scheme:light!important;
      --paper:#fff;--ink:#1b2333;--muted:#67748b;--tile:#f2f5f9;--blue:#1769ed;--tint:#eaf2ff;--border:#23335922}
    :host([data-dark]){color-scheme:dark!important;--paper:#20242d;--ink:#ebeff8;--muted:#a2aec2;
      --tile:#2c323e;--blue:#83b4ff;--tint:#233958;--border:#ffffff20}
    *{box-sizing:border-box;font:14px/1.4 "Segoe UI",system-ui,"Microsoft YaHei UI",sans-serif;letter-spacing:normal;color:var(--ink)}
    button{border:0;padding:0;margin:0;cursor:pointer;display:flex;align-items:center;text-align:left;background:none}
    .card,.toast{position:fixed;margin:0;inset:auto;border:1px solid var(--border);
      border-radius:16px;background:var(--paper);box-shadow:0 12px 42px #0e1a3726,0 2px 7px #17213b0f;
      pointer-events:auto;user-select:none;animation:enter .12s ease-out;z-index:2147483647}
    .card{padding:11px;width:min(298px,calc(100vw - 16px));max-height:calc(100vh - 16px);overflow:auto}
    @keyframes enter{from{opacity:.35}to{opacity:1}}
    .bar,.foot,.line,.title,.buttons{display:flex;align-items:center;gap:9px}
    .bar{margin:0 3px 10px;justify-content:space-between}
    .title{font-size:14px;font-weight:600;white-space:nowrap}
    canvas,.preview{border-radius:7px;width:30px;height:30px;background:var(--tile);display:block;object-fit:cover;flex:none}
    .dim,.key,.hint{font-size:12px;color:var(--muted);white-space:nowrap}
    .target{padding:9px 10px;gap:9px;border-radius:10px;min-width:0;min-height:46px;background:var(--tile);
      border:1px solid transparent;width:100%;transition:background .075s}
    .label,.destination{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;font-weight:550;font-size:13px}
    .root{background:var(--tint);color:var(--blue);min-height:49px}
    .root .label{color:var(--blue)}
    .grid{margin-top:7px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
    .grid:empty{display:none}
    .folder{flex:none;position:relative;display:block;width:19px;height:14px;border-radius:3px;
      background:var(--tone,#3784ff);margin-top:3px}
    .folder:before{content:"";position:absolute;left:0;top:-3px;width:10px;height:6px;
      border-radius:3px 4px 0 0;background:inherit}
    .folder:after{content:"";position:absolute;inset:2px 0 0;border-radius:2px;background:#ffffff28}
    .pick .target:hover,.target.active,.pick .target:focus-visible{background:#1769ed;outline:none;color:white}
    .target:is(.active,:hover,:focus-visible) :is(.label,.key){color:inherit}
    .pick .target:hover .folder,.active .folder,.pick .target:focus-visible .folder{background:#fff}
    .card .bar .stash{min-height:30px;width:auto;justify-content:center;padding:4px 12px;border-radius:8px;color:var(--blue);background:var(--tint);font-size:12px;font-weight:600}
    .card .bar .stash:is(:hover,.active,:focus-visible){color:white;background:#1769ed}
    .foot{padding:9px 4px 0;justify-content:space-between;min-height:29px}
    .link{font-size:12px;color:var(--blue);padding:2px 0;font-weight:550}
    .link:hover,.link:focus-visible{text-decoration:underline}
    .line{padding:8px 0 0}
    input,textarea{background:var(--tile);border:1px solid var(--border);flex:1;min-width:0;outline-color:var(--blue);
      border-radius:8px;padding:8px;user-select:text}
    textarea{resize:none;width:100%;display:block;font-size:13px}
    .buttons{justify-content:flex-end;margin-top:11px;gap:14px}
    .buttons small{margin-right:auto;font-size:11px;color:var(--muted)}
    .buttons .link{color:var(--muted)}
    .ok{color:white;background:#1769ed;border-radius:8px;padding:8px 12px;font-size:13px}
    .ok:disabled{opacity:.5}.issue{color:#e35e48;font-size:12px;padding-top:4px}
    .toast{bottom:32px;left:50%;transform:translateX(-50%);background:#24324a;color:white;animation:none;
      padding:11px 15px;max-width:min(90vw,480px);display:flex;gap:14px;align-items:center;
      overflow-wrap:anywhere;width:max-content;border-radius:12px;pointer-events:none;font-size:13px}
    .toast.err{background:#963444;pointer-events:auto}.toast .link{color:#fff;white-space:nowrap;text-decoration:underline}
    .ghost{position:fixed;left:0;top:0;pointer-events:none;width:46px;height:46px;
      border-radius:10px;border:2px solid white;box-shadow:0 4px 18px #132d3250;will-change:transform}
    .fast{position:fixed;left:0;top:0;display:flex;gap:9px;align-items:center;pointer-events:none;
      width:min(212px,calc(100vw - 12px));overflow:hidden;padding:10px;border-radius:13px;
      will-change:transform;background:#24324a;box-shadow:0 6px 22px #142e2a42}
    .fast.ready{background:#155ed2}
    .fast strong,.fast small{display:block;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
    .fast div{min-width:0}.fast strong{color:#fff;font-size:13px;font-weight:600}.fast small{color:#dceaff;font-size:11px}
    .fast:after{content:"";position:absolute;bottom:0;left:0;right:0;height:3px;background:#8ccaff;
      transform-origin:left;animation:progress ${Shelf.PICKER_DELAY}ms linear}
    @keyframes progress{from{transform:scaleX(0)}to{transform:scaleX(1)}}
    .moving,.moving *{cursor:grabbing}
    @media(min-width:600px){
      .dock.wide{width:min(740px,calc(100vw - 28px))}
      .dock.wide .strip{display:grid;grid-template-columns:1.2fr 4fr;gap:7px}
      .dock.wide .grid{margin:0;grid-template-columns:repeat(4,minmax(0,1fr))}
      .dock.wide .target{min-height:48px;padding:8px}
    }
    @media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
  `;
  function mount(){
    if(anchor?.isConnected)return;
    anchor=document.createElement('div');
    shadow=anchor.attachShadow({mode:'closed'});
    shadow.append(el('style','',css));
    updateTheme();document.documentElement.append(anchor);
  }
  async function send(msg){
    try {
      const answer=await chrome.runtime.sendMessage(msg);
      if(!answer?.ok)throw Error(answer?.error||'操作未完成');
      return answer;
    }catch(e){
      if(!chrome.runtime?.id||/context invalidated|Receiving end/i.test(e.message))throw Error('扩展已更新，请刷新页面');
      throw e;
    }
  }
  function notify(text,err=false,ms=2400){
    mount();clearTimeout(timer);toast?.remove();
    toast=el('div','toast'+(err?' err':''),text);
    toast.setAttribute('role','status');
    if(err&&!tutorial){
      const btn=el('button','link',t('打开设置'));
      btn.onclick=()=>send({kind:'settings'}).catch(()=>{});
      toast.append(btn);
    }
    shadow.append(toast);
    timer=setTimeout(()=>toast?.remove(),ms);
  }
  function inside(e){return anchor && e.composedPath().includes(anchor)}
  function imageAt(e){
    const target=e.composedPath()[0];
    if(!(target instanceof Element)||inside(e)||target.closest('textarea,input,select,[role=textbox],[contenteditable=true],video')||target.isContentEditable)return;
    const candidate=img=>{
      if(!(img instanceof HTMLImageElement)||!img.complete||!img.naturalWidth)return;
      if(img.closest('[contenteditable=true]'))return;
      const box=img.getBoundingClientRect();
      const minSide=img.closest('button,[role=button]')?72:32;
      if(Math.min(box.width,box.height)<minSide)return;
      const url=img.currentSrc||img.src;
      if(!tutorial&&!/^(https?:|data:image\/|blob:)/i.test(url))return;
      return {img,url,width:img.naturalWidth,height:img.naturalHeight};
    };
    if(target instanceof HTMLImageElement)return candidate(target);
    // Allow an overlaid wrapper within the same image container, but never reach through a dialog.
    const stack=document.elementsFromPoint(e.clientX,e.clientY);
    for(const next of stack.slice(1,5)){
      if(!(next instanceof HTMLImageElement))continue;
      const common=next.parentElement;
      if(common && !['BODY','HTML'].includes(common.tagName) && (common.contains(target) || target.contains(next))){
        return candidate(next);
      }
    }
  }
  function preview(item){
    const c=el('canvas','preview');
    c.width=c.height=80;
    const side=Math.min(item.width,item.height);
    try{c.getContext('2d').drawImage(item.img,(item.width-side)/2,(item.height-side)/2,side,side,0,0,80,80)}catch{}
    return c;
  }
  function valid(item){
    return item.img.isConnected && (item.img.currentSrc||item.img.src)===item.url;
  }
  async function source(item){
    if(!item.url.startsWith('blob:'))return item.url;
    const response=await fetch(item.url);
    if(!response.ok)throw Error('临时图片已经失效');
    const file=await response.blob();
    if(file.size>Shelf.MAX_BYTES)throw Error('图片超过 24 MiB');
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('临时图片读取失败'));
      reader.readAsDataURL(file);
    });
  }
  function editNote(selected,category){
    close();mount();
    const editing=current={...selected,slots:[],ghost:null};
    card=el('form','card edit');
    card.setAttribute('aria-label',t('添加备注'));
    const bar=el('div','bar'),dest=el('strong','destination',category||label(selected.target));
    bar.append(preview(selected.item),dest);
    const note=el('textarea');
    note.rows=3;note.maxLength=500;note.placeholder=t('备注（选填）');
    note.setAttribute('aria-label',note.placeholder);
    const actions=el('div','buttons'),back=el('button','link',t('取消')),submit=el('button','ok',t('保存'));
    back.type='button';back.onclick=()=>close();
    actions.append(el('small','',t('写入图片')),back,submit);
    card.append(bar,note,actions);shadow.append(card);
    const save=()=>choose(editing,category,note.value);
    card.onsubmit=e=>{e.preventDefault();e.stopPropagation();if(e.isTrusted)save()};
    editing.confirm=save;
    position(selected.x,selected.y);note.focus({preventScroll:true});
  }
  async function choose(selected,category,note){
    if(current!==selected)return;
    if(!valid(selected.item)){close();notify(t('页面已换图，请重新选择'),true);return}
    const stage=category===null;
    if(!stage&&note===undefined&&cfg.notes&&!selected.quick&&cfg.panel!=='none'){
      editNote(selected,category);return;
    }
    close();
    const dest=stage?t('暂存'):category||label(selected.target);
    if(tutorial){
      const guide=document.getElementById('guide');
      guide.textContent=t('练习成功')+' · '+dest;
      guide.style.color='var(--accent)';return;
    }
    const id=++sequence;
    const delayed=setTimeout(()=>{if(id===sequence)notify(t('下载中')+' · '+dest+'…',false,30000)},260);
    try{
      const res=await send({kind:stage?'stage':'save',url:await source(selected.item),gesture:selected.gesture,
        category:category||'',target:selected.target,quick:!!selected.quick,note});
      if(id!==sequence)return;
      if(stage)notify(t('已暂存，点击工具栏图标查看')+' · '+res.count,false,2400);
      else if(res.noteFailed)notify(t(res.pending?'图片下载待确认，未写入备注':'图片已保存，备注未保存'),true,5000);
      else notify(res.pending?t('请在浏览器下载列表查看进度'):t('已保存')+' · '+dest,false,1600);
    }catch(e){if(id===sequence)notify(t(e.message),true,5000)}
    finally{clearTimeout(delayed)}
  }
  function close(){
    cancelAnimationFrame(frame);frame=0;
    const g=drag;drag=null;
    if(g?.timer)clearTimeout(g.timer);
    // Escape may dismiss the picker while the user is still holding a linked image.
    // Block the matching click even if the button is released much later.
    if(g?.started)suppress={id:g.id};
    if(g?.item.img.hasPointerCapture(g.id))g.item.img.releasePointerCapture(g.id);
    current?.ghost?.remove();
    card?.remove();card=current=null;
  }
  function position(x,y){
    const {width,height}=card.getBoundingClientRect();
    const vw=document.documentElement.clientWidth,vh=document.documentElement.clientHeight;
    if(cfg.panel==='dock'){
      card.style.left=Math.max(8,(vw-width)/2)+'px';
      card.style.top=Math.max(8,vh-height-14)+'px';return;
    }
    const left=x+width+20<=vw?x+14:x-width-14;
    card.style.left=Math.max(8,Math.min(vw-width-8,left))+'px';
    card.style.top=Math.max(8,Math.min(vh-height-8,y-76))+'px';
  }
  function addRow(selected,foot){
    if(current!==selected||card.querySelector('input'))return;
    foot.remove();
    const form=el('form','line'),input=el('input'),submit=el('button','ok',t(cfg.notes?'添加分类':'创建并保存'));
    input.maxLength=32;input.placeholder=t('新分类名称');input.autocomplete='off';
    const issue=el('div','issue');
    form.append(input,submit);card.append(form,issue);
    form.addEventListener('submit',async e=>{
      e.preventDefault();e.stopPropagation();
      if(!e.isTrusted||submit.disabled)return;
      try{
        const name=Shelf.folder(input.value);
        Shelf.folders([...cfg.folders,name]);submit.disabled=true;
        await send({kind:'add',name});
        if(selected===current)choose(selected,name);
      }catch(err){submit.disabled=false;issue.textContent=t(err.message);position(selected.x,selected.y)}
    });
    position(selected.x,selected.y);input.focus({preventScroll:true});
  }
  function show(item,x,y,gesture){
    mount();
    const moving=gesture==='drag';
    const selected=current={gesture,item,x,y,target:cfg.target,slots:[]};
    card=el('div','card '+(moving?'moving':'pick'));
    if(cfg.panel==='dock')card.classList.add('dock');
    if(cfg.classify&&cfg.folders.length)card.classList.add('wide');
    card.setAttribute('role','group');card.setAttribute('aria-label','PicDrop · '+t('选择存储位置'));
    const bar=el('div','bar'),title=el('div','title');
    title.append(preview(item),el('b','title',t(moving?'松手保存到':'保存到')));
    title.title=item.width+' × '+item.height;
    const stash=el('button','target stash',t('暂存'));
    stash.title=t('暂存后从工具栏批量保存');
    stash.onclick=e=>{if(!moving&&e.isTrusted)choose(selected,null)};
    bar.append(title,stash);
    card.append(bar);
    const grid=el('div','grid');
    function button(category,i){
      const root=i===0;
      const btn=el('button','target'+(root?' root':''));
      const icon=el('i','folder');
      if(!root)icon.style.setProperty('--tone',palette[i-1]);
      const name=root?label(cfg.target):category;
      btn.title=name;
      btn.append(icon,el('span','label',name));
      if(!moving)btn.append(el('span','key',root?'↵':String(i)));
      btn.addEventListener('click',e=>{
        if(!moving&&e.isTrusted)choose(selected,category);
      });
      selected.slots.push({btn,category});return btn;
    }
    const strip=el('div','strip');strip.append(button('',0));card.append(strip);
    if(cfg.classify){
      cfg.folders.forEach((name,i)=>grid.append(button(name,i+1)));
      strip.append(grid);
      const foot=el('div','foot');
      if(moving){
        foot.append(el('span','hint',t('按 Esc 取消')));
      }else{
        if(!tutorial && cfg.folders.length<Shelf.MAX_FOLDERS){
          const add=el('button','link','＋ '+t('新分类'));
          add.onclick=e=>{if(e.isTrusted)addRow(selected,foot)};
          foot.append(add);
        }else foot.append(el('span','hint',t('按 Esc 取消')));
        const settings=el('button','link',t('设置'));
        settings.onclick=e=>{if(e.isTrusted){close();send({kind:'settings'}).catch(err=>notify(t(err.message),true))}};
        foot.append(settings);
      }
      card.append(foot);
    }
    shadow.append(card);
    position(x,y);
    if(moving){
      selected.slots.push({btn:stash,category:null});
      selected.slots.forEach(slot=>slot.box=slot.btn.getBoundingClientRect());
      const ghost=selected.ghost=preview(item);ghost.className='ghost';shadow.append(ghost);
    }
  }
  function hit(x,y){
    return current?.slots.find(({box:b})=>b && x>=b.left&&x<b.right&&y>=b.top&&y<b.bottom);
  }
  function ready(x,y){
    return Shelf.ready(x,y,drag.startX,drag.startY,drag.w,drag.h);
  }
  function quickStart(g){
    g.w=document.documentElement.clientWidth;g.h=document.documentElement.clientHeight;
    const selected=current={item:g.item,target:cfg.target,gesture:'drag',quick:true,
      folder:Shelf.favorite(cfg),slots:[]};
    if(cfg.panel==='none')return;
    const ghost=selected.ghost=el('div','fast'),info=el('div');
    selected.action=el('strong');
    info.append(selected.action,el('small','',t(cfg.classify?'继续按住可选分类':'按 Esc 取消')));
    ghost.append(preview(g.item),info);
    mount();shadow.append(ghost);
    // Start the short window on movement. A stationary press never starts a save.
    g.timer=setTimeout(()=>{
      if(drag!==g||current!==selected)return;
      if(!valid(g.item)){close();return}
      ghost.remove();
      show(g.item,g.x,g.y,'drag');
      paint();
    },Shelf.PICKER_DELAY);
  }
  function paint(){
    frame=0;
    if(!drag?.started||!current?.ghost)return;
    const {x,y}=drag;
    if(current.quick){
      const ok=ready(x,y);
      if(current.armed!==ok){
        current.armed=ok;
        current.ghost.classList.toggle('ready',ok);
        current.action.textContent=ok?t('松手保存')+' · '+(current.folder||label(current.target)):t('再拖远一点');
      }
      const left=Math.max(6,x+224<drag.w?x+14:x-216);
      const top=Math.max(6,y>78?y-70:Math.min(drag.h-70,y+15));
      current.ghost.style.transform='translate3d('+left+'px,'+top+'px,0)';
      return;
    }
    const active=hit(x,y);
    if(current.active!==active){
      current.active?.btn.classList.remove('active');
      active?.btn.classList.add('active');
      current.active=active;
    }
    current.ghost.style.opacity=active?'0':'1';
    current.ghost.style.transform='translate3d('+Math.max(0,x-56)+'px,'+Math.max(0,y-58)+'px,0) rotate(-6deg)';
  }
  function activate(){
    if(!drag||drag.started)return;
    if(!valid(drag.item)){close();return}
    drag.started=true;
    try{drag.item.img.setPointerCapture(drag.id)}catch{}
    if(cfg.quick||cfg.panel==='none')quickStart(drag);
    else show(drag.item,drag.startX,drag.startY,'drag');
    paint();
  }
  function modified(e){return e.shiftKey||e.ctrlKey||e.altKey||e.metaKey}
  function swallow(e){if(e.cancelable)e.preventDefault();e.stopImmediatePropagation()}
  function cancelOnChange(){if(current||drag)close()}
  const on=(type,fn)=>window.addEventListener(type,fn,true);

  on('pointerdown',e=>{
    if(!e.isTrusted||!e.isPrimary)return;
    suppress=null;
    if(inside(e))return;
    cancelOnChange();
    if(!chrome.runtime?.id||!cfg?.drag||e.pointerType!=='mouse'||e.button!==0||modified(e)||window.getSelection()?.isCollapsed===false)return;
    const item=imageAt(e);if(!item)return;
    drag={item,id:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY};
  });
  on('pointermove',e=>{
    if(!e.isTrusted||!drag||e.pointerId!==drag.id)return;
    if(!(e.buttons&1)){close();return}
    drag.x=e.clientX;drag.y=e.clientY;
    if(!drag.started){
      if(Math.hypot(drag.x-drag.startX,drag.y-drag.startY)<4)return;
      activate();
    }
    if(!drag?.started)return;
    swallow(e);
    if(!frame)frame=requestAnimationFrame(paint);
  });
  on('dragstart',e=>{
    if(e.isTrusted&&drag){swallow(e);activate()}
  });
  on('mousemove',e=>{if(e.isTrusted&&drag?.started)swallow(e)});
  on('pointerup',e=>{
    if(!e.isTrusted||!drag||e.pointerId!==drag.id)return;
    if(!drag.started){close();return}
    swallow(e);
    if(current?.quick){
      if(e.button===0&&ready(e.clientX,e.clientY))choose(current,current.folder);
      else close();
      return;
    }
    const slot=hit(e.clientX,e.clientY);
    if(slot&&e.button===0)choose(current,slot.category);else close();
  });
  on('click',e=>{
    if(e.isTrusted&&suppress&&e.detail>0&&
      (e.pointerId==null||e.pointerId===suppress.id))swallow(e);
    suppress=null;
  });
  on('contextmenu',e=>{
    if(!e.isTrusted||!chrome.runtime?.id||!cfg?.right||cfg.panel==='none'||modified(e)||e.button!==2||inside(e))return;
    const item=imageAt(e);
    if(!item)return;
    swallow(e);cancelOnChange();
    show(item,e.clientX,e.clientY,'right');
  });
  on('keydown',e=>{
    if(!current||!e.isTrusted)return;
    if(e.isComposing){if(inside(e))e.stopPropagation();return}
    if(e.key==='Escape'){swallow(e);close();return}
    // At window level a closed shadow root retargets events to the host.
    if(inside(e)&&shadow.activeElement?.matches('input,textarea')){
      e.stopPropagation();
      if(current.confirm&&e.key==='Enter'&&!modified(e)&&!e.repeat){swallow(e);current.confirm()}
      return;
    }
    if(drag||modified(e)||e.repeat||e.target?.isContentEditable||e.target?.matches('input,textarea,select'))return;
    if(e.key==='Enter'&&inside(e))return;
    const i=e.key==='Enter'?0:/^[1-8]$/.test(e.key)?Number(e.key):-1;
    const slot=current.slots[i];
    if(slot){swallow(e);choose(current,slot.category)}
  });
  for(const type of ['pointercancel','lostpointercapture']){
    on(type,e=>{if(drag&&drag.id===e.pointerId)close()});
  }
  for(const type of ['resize','pagehide','blur'])on(type,e=>{if(e.target===window)cancelOnChange()});
  on('scroll',e=>{if(!inside(e))cancelOnChange()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelOnChange()});
  const load=()=>Shelf.read().then(s=>{cfg=s;updateTheme()}).catch(()=>{cfg=null;close()});
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==='local'){
      if(drag||!card?.querySelector('input,textarea'))cancelOnChange();
      load();
    }
  });
  load();
})();
