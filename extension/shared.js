// Common code for the isolated content world and the extension's own pages.
(() => {
  'use strict';
  const MAX_FOLDERS = 8;
  const MAX_BYTES = 24 * 1024 * 1024;
  const defaults = {
    drag:true, right:true, quick:true, favorite:'',
    theme:'system', lang:'auto', panel:'float', classify:false, notes:false, naming:'original',
    folders: ['灵感','设计','壁纸','摄影'],
    target: {type:'downloads', path:'picdrop'}
  };
  function folder(value) {
    if (typeof value !== 'string') throw Error('请填写分类名');
    const name = value.trim().normalize('NFC');
    if (!name || name.length > 32) throw Error('每个文件夹名需为 1 到 32 个字符');
    if (/[\x00-\x1f\x7f<>:"/\\|?*\u202a-\u202e\u2066-\u2069]/u.test(name)
        || /^\./.test(name) || /\.$/.test(name)
        || /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(\s*\.|$)/i.test(name)) {
      throw Error('请换一个可用的文件夹名，不能含路径、特殊符号或以点开头或结尾');
    }
    return name;
  }
  function folders(values) {
    if (!Array.isArray(values) || values.length > MAX_FOLDERS) throw Error('分类最多 8 个');
    const names = values.map(folder);
    if (new Set(names.map(s => s.toLowerCase())).size !== names.length) throw Error('已有同名分类');
    return names;
  }
  function subpath(s) {
    if (typeof s !== 'string') throw Error('下载子目录无效');
    if (!s.trim()) return '';
    const parts = s.replace(/\\/g, '/').split('/');
    if (parts.length > 4) throw Error('子目录最多 4 层');
    return parts.map(folder).join('/');
  }
  function rootLabel(t, lang='auto') {
    if(t.type==='directory')return t.name;
    const base=globalThis.PicText?.t('下载',lang)||'下载';
    return t.path ? base + ' / ' + t.path : base;
  }
  function settings(raw) {
    const t = raw.target;
    if (t.type !== 'downloads' && !(t.type === 'directory' && t.id && t.name)) throw Error('请在设置中重新选目录');
    const names=folders(raw.folders);
    const known=raw.favorite==='' || names.includes(raw.favorite);
    const choice=(k,values)=>values.includes(raw[k])?raw[k]:defaults[k];
    return {
      target:t.type==='downloads'?{type:t.type,path:subpath(t.path)}:{type:'directory',id:t.id,name:t.name},
      drag:raw.drag===true,right:raw.right===true,folders:names,
      quick:known&&raw.quick===true,favorite:known?raw.favorite:'',
      theme:choice('theme',['light','dark','system']),lang:choice('lang',['zh','en','auto']),
      panel:choice('panel',['float','dock','none']),classify:raw.classify===true,
      notes:raw.notes===true,naming:choice('naming',['auto','original','date'])
    };
  }
  async function read(){
    // A stored target from 0.1 is a user choice. Only new installs get the new default.
    const saved=await chrome.storage.local.get(Object.keys(defaults));
    const merged={...defaults,...saved};
    if(saved.classify===undefined && saved.folders)merged.classify=true;
    if(!saved.folders && globalThis.PicText?.language(merged.lang)==='en'){
      merged.folders=['Ideas','Design','Wallpapers','Photography'];
    }
    return settings(merged);
  }
  const favorite=cfg=>cfg.classify ? cfg.favorite : '';
  function sourceAllowed(s) {
    if (typeof s !== 'string') return false;
    if (/^data:image\/(png|jpg|jpeg|gif|webp|avif|bmp);base64,/i.test(s)) {
      return s.length <= Math.ceil(MAX_BYTES / 3) * 4 + 48;
    }
    if (s.length > 32768) return false;
    try {
      const url = new URL(s);
      return /^https?:$/.test(url.protocol) && !url.username && !url.password;
    } catch { return false; }
  }
  function fileType(b) {
    const starts = (...bytes) => bytes.every((v, i) => b[i] === v);
    const str = (i,n) => String.fromCharCode(...b.subarray(i, i+n));
    if (starts(0xff,0xd8,0xff)) return 'jpg';
    if (starts(137,80,78,71,13,10,26,10)) return 'png';
    if (str(0,4) === 'RIFF' && str(8,4) === 'WEBP') return 'webp';
    if (/^GIF8[79]a$/.test(str(0,6))) return 'gif';
    if (str(4,4) === 'ftyp' && /^(avif|avis)$/.test(str(8,4))) return 'avif';
    if (str(0,2) === 'BM' && b.length > 26) return 'bmp';
    throw Error('没有读到可保存的图片，已取消');
  }
  function originalStem(url){
    try{
      const u=new URL(url);
      if(!/^https?:$/.test(u.protocol))return '';
      let stem=decodeURIComponent(u.pathname.split('/').at(-1));
      stem=stem.normalize('NFC').replace(/\.(?:png|jpe?g|gif|bmp|webp|avif|heic|tiff?)(?:[!@~].*)?$/i,'')
        .replace(/[\x00-\x1f\x7f<>:"/\\|?*\u202a-\u202e\u2066-\u2069]/gu,'_')
        .replace(/^[ .]+|[. ]+$/g,'');
      stem=Array.from(stem).slice(0,56).join('').replace(/[. ]+$/,'');
      if(!stem || /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(\s*\.|$)/i.test(stem))return '';
      return stem;
    }catch{return ''}
  }
  function route(cfg, category, expected) {
    if (!expected || ['type','path','id'].some(k=>cfg.target[k]!==expected[k])) throw Error('保存位置刚刚改变，请重新选图');
    if (category !== '' && (!cfg.classify || !cfg.folders.includes(category))) throw Error('分类刚刚改变，请重新选择');
    return [cfg.target.path || '', category].filter(Boolean).join('/');
  }
  const QUICK_DISTANCE=24, PICKER_DELAY=350;
  function ready(x,y,startX,startY,width,height) {
    return x>=0 && y>=0 && x<width && y<height && Math.hypot(x-startX,y-startY)>=QUICK_DISTANCE;
  }
  globalThis.Shelf = {MAX_BYTES,MAX_FOLDERS,defaults,read,settings,folder,folders,subpath,rootLabel,
    sourceAllowed,fileType,originalStem,route,favorite,QUICK_DISTANCE,PICKER_DELAY,ready};
})();
