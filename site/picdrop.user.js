// ==UserScript==
// @name         图兜 PicDrop
// @name:en      PicDrop
// @namespace    https://github.com/shiftw041/PicDrop
// @version      0.3.0
// @author       shiftw041
// @description  轻拖网页图片存到本地，继续按住可选择分类。支持右键收图、当前页面暂存、自动命名和图片备注。
// @description:en Drag to save web images locally. Hold to organize, stage multiple images on this page, rename files or embed notes.
// @license      MIT
// @homepageURL  https://shiftw041.github.io/PicDrop/
// @supportURL   https://github.com/shiftw041/PicDrop/issues
// @icon         https://shiftw041.github.io/PicDrop/media/logo.png
// @match        https://*/*
// @match        http://*/*
// @noframes
// @run-at       document-idle
// @sandbox      DOM
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_download
// @grant        GM_xmlhttpRequest
// @grant        GM_info
// @connect      *
// ==/UserScript==

/*
MIT License

Copyright (c) 2026 shiftw041

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

(function picDrop() {
"use strict";
if (window.top !== window.self) return;

const chrome = createAdapter();
const shared = {navigator};

(() => {
  const en={
    '偏好设置':'Preferences','使用教程':'Quick tour','返回':'Back','拖动收图':'Drag to save',
    '短拖快存':'Quick drop','右键收图':'Right-click to save','默认收藏夹':'Default folder',
    '界面设置':'Appearance','收藏设置':'Saving','弹窗类型':'Picker style','语言':'Language',
    '浅色':'Light','深色':'Dark','跟随系统':'System','跟随浏览器':'Browser default',
    '弹窗式':'Floating','吸底式':'Bottom','禁用':'Off','分类收藏':'Use folders','保存时备注':'Add a note',
    '图片命名':'File name','原始文件名':'Original','自动命名':'Automatic','日期时间':'Date and time',
    '存储路径':'Save location','文件夹':'Folders','管理':'Manage','管理分类':'Edit folders',
    '下载':'Downloads','根目录':'Root folder','选择文件夹':'Choose folder','重新授权':'Allow access',
    '更改':'Change','应用':'Apply','下载子目录':'Downloads subfolder','添加':'Add','分类':'Folder',
    '新分类':'New folder','移除':'Remove','保存':'Save','取消':'Cancel','上移':'Move up',
    '添加备注':'Add a note','写入图片':'In image','备注（选填）':'Note (optional)',
    '暂存':'Hold','本页暂存，从油猴菜单批量保存':'Hold on this page for batch saving','已暂存，在油猴菜单打开图兜':'Held on this page. Open PicDrop in the userscript menu',
    '暂存已满，请先保存或移除图片':'Tray full. Save or remove pictures first.','暂存图片已移除':'Picture already removed',
    '正在保存暂存图片':'Saving the tray','图片暂存':'Tray','全部保存':'Save all','统一备注（选填）':'Note for all (optional)',
    '暂存位置':'Destination','暂存图片未能全部写入备注':'Some notes could not be embedded',
    '选择分类':'Choose a folder','需要授权':'Access needed','已授权':'Access granted',
    '新分类名称':'Folder name','创建并保存':'Create & save','松手保存到':'Drop to save',
    '保存到':'Save to','松手保存':'Release to save','再拖远一点':'Drag a little farther',
    '继续按住可选分类':'Hold for options','按 Esc 取消':'Esc to cancel',
    '已保存':'Saved','下载中':'Saving','打开设置':'Settings','请在浏览器下载列表查看进度':'Check Downloads for progress',
    '图片已保存，备注未保存':'Image saved without the note','图片下载待确认，未写入备注':'Download pending. Note not saved.',
    '页面已换图，请重新选择':'Image changed. Please select it again.',
    '操作未完成':'Could not finish','扩展已更新，请刷新页面':'Reload the page to update PicDrop',
    '按住 Shift 可使用浏览器右键菜单':'Shift + right-click uses the browser menu',
    '拖动 24 像素后松手，继续按住可选分类':'Drag 24 px and release, or hold for the picker',
    '关闭弹窗后，拖动直存，右键使用原菜单':'With the picker off, drag to save. Right-click uses the browser menu.',
    '短拖快存跳过备注':'Quick drop skips notes',
    '备注随图片分享，快存跳过':'Notes travel with the image. Quick saves skip notes.',
    '练习模式':'Practice','拖进图兜，松手即存':'Drag, release, saved.','试着拖动这张图，也可以点右键。':'Drag this picture or right-click it.',
    '试着在图片上点右键。':'Right-click the picture to practice.','收图手势已关闭':'Saving gestures are off',
    '按住鼠标左键拖动，继续按住可选位置或暂存。':'Drag with the left mouse button. Hold to pick a folder or use the tray.',
    '可在偏好设置中开启分类和备注':'Enable folders and notes in Preferences',
    '拖到目标位置松手，Esc 取消。':'Drop on a destination. Esc cancels.',
    '拖动图片后松手即可保存。':'Drag the picture and release to save.',
    '练习成功':'Practice complete','练习不会保存文件':'No files are saved in practice',
    '开始使用':'Get started','已打开的网页需刷新一次':'Refresh previously opened pages once',
    '设置':'Settings','添加分类':'Add folder','切换为浏览器下载目录':'Use Downloads',
    '请填写分类名':'Enter a folder name','每个文件夹名需为 1 到 32 个字符':'Use 1–32 characters per folder',
    '请换一个可用的文件夹名，不能含路径、特殊符号或以点开头或结尾':'Invalid folder name. Avoid paths, reserved symbols and leading or trailing dots.',
    '分类最多 8 个':'Up to 8 folders','已有同名分类':'That folder already exists',
    '下载子目录无效':'Invalid path','子目录最多 4 层':'Up to 4 subfolders',
    '请在设置中重新选目录':'Select the folder again in Settings',
    '没有读到可保存的图片，已取消':'No supported image found',
    '保存位置刚刚改变，请重新选图':'Destination changed. Select the image again.',
    '分类刚刚改变，请重新选择':'Folders changed. Select again.',
    '不支持这个图片地址或文件过大':'Unsupported URL or image too large',
    '此操作已关闭':'This action is disabled','默认收藏夹已改变，请重新选择':'Default folder changed. Select again.',
    '这张图片正在保存':'Already saving this image','还有多张图片正在保存，请稍后重试':'Too many pending saves. Try again shortly.',
    '下载中断或已取消，请查看下载列表':'Download interrupted. Check Downloads.',
    '未能启动下载，请检查浏览器下载设置':'Download failed. Check browser settings.',
    '未读到图片':'Image unavailable','保存文件夹需要重新授权':'Folder access expired',
    '同名文件过多，请改用自动命名':'Too many duplicates. Use automatic names.',
    '不支持这个图片地址':'Unsupported image URL','图片服务器未提供文件，未保存':'Image server refused the request',
    '图片超过 24 MiB，未保存':'Image exceeds 24 MiB','读取超时，未保存':'Image request timed out',
    '无法读取网页图片，未保存':'Image unavailable','写入失败，请检查文件夹权限和剩余空间':'Check folder access and free space',
    '临时图片已经失效':'Image link expired','图片超过 24 MiB':'Image exceeds 24 MiB',
    '临时图片读取失败':'Could not read temporary image','设置无效':'Invalid setting','找不到此分类':'Folder not found',
    '已更新':'Updated','已移除默认收藏夹，短拖快存已关闭':'Default folder removed. Quick drop is off.',
    '此浏览器不支持选目录':'Directory picker unavailable','请重新选择文件夹':'Select the folder again',
    '未获得写入权限':'Write access denied','仅影响今后的保存':'Existing files stay in place',
    '保留原文件名，重名自动编号':'Duplicate names are numbered',
    '按住 Shift 可用原菜单，Esc 取消':'Shift + right-click for the original menu. Esc cancels.',
    '文件夹名称':'Folder name','选择存储位置':'Choose destination','已保存设置':'Settings saved',
    '启用分类':'Enable folders','无分类':'No folders','选择下载目录之外的位置':'Choose a location outside Downloads',
    '快捷保存到':'Quick save to','更改目录':'Change location','管理存储路径':'Manage save location'
  };
  function language(setting='auto'){
    const app=shared.chrome?.i18n?.getUILanguage?.()||shared.navigator?.language||'zh';
    return setting==='auto' ? (/^zh/i.test(app)?'zh':'en') : setting;
  }
  const t=(text,lang='auto')=>language(lang)==='en'?(en[text]||text):text;
  shared.PicText={language,t};
})();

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
    const base=shared.PicText?.t('下载',lang)||'下载';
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
    if(!saved.folders && shared.PicText?.language(merged.lang)==='en'){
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
  shared.Shelf = {MAX_BYTES,MAX_FOLDERS,defaults,read,settings,folder,folders,subpath,rootLabel,
    sourceAllowed,fileType,originalStem,route,favorite,QUICK_DISTANCE,PICKER_DELAY,ready};
})();

const {Shelf, PicText} = shared;

// Add an XMP exif:UserComment without decoding the compressed image. If a file
// already has a competing comment, leave it intact and report the skipped note.
const utf8=new TextEncoder();
const view=b=>new DataView(b.buffer,b.byteOffset,b.byteLength);
const starts=(b,i,s)=>i+s.length<=b.length&&[...s].every((c,k)=>b[i+k]===c.charCodeAt(0));
function join(...parts){
  const result=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));
  let i=0;
  for(const part of parts){result.set(part,i);i+=part.length}
  return result;
}
function packet(text){
  const safe=text.replace(/\r\n?/g,'\n').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  return utf8.encode('<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">'
    +'<rdf:Description rdf:about="" xmlns:exif="http://ns.adobe.com/exif/1.0/">'
    +'<exif:UserComment><rdf:Alt><rdf:li xml:lang="x-default">'+safe+'</rdf:li></rdf:Alt></exif:UserComment>'
    +'</rdf:Description></rdf:RDF></x:xmpmeta>');
}

// Read only the primary TIFF directory and its Exif subdirectory. Never
// rewrite offsets, orientation, thumbnails, color profiles or existing text.
function clearExif(bytes){
  const data=starts(bytes,0,'Exif\0\0')?bytes.subarray(6):bytes;
  const le=starts(data,0,'II');
  if(!le&&!starts(data,0,'MM'))return false;
  const d=view(data);
  const u16=i=>d.getUint16(i,le),u32=i=>d.getUint32(i,le);
  if(u16(2)!==42)return false;
  function inspect(at,primary){
    if(at<8)return false;
    const count=u16(at);
    if(at+2+12*count+4>data.length)return false;
    for(let i=0;i<count;i++){
      const entry=at+2+i*12,tag=u16(entry);
      if([40092,37510,700].includes(tag))return false;
      if(tag===0x8769&&(!primary||!inspect(u32(entry+8),false)))return false;
    }
    return true;
  }
  return inspect(u32(4),true);
}

// Extend a conventional, writable UTF-8 packet without serializing unrelated
// fields. Preserve creator, rights, source and all original XML verbatim.
function mergeXmp(original,addition){
  if(!globalThis.DOMParser||original.length>1024*1024)return null;
  const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
  const text=decoder.decode(original);
  if(/<!DOCTYPE|<!ENTITY|HasExtendedXMP|UserComment|XPComment|<\?xpacket[^?]*end\s*=\s*["']r|<\?xml[^?]*encoding\s*=\s*["'](?!utf-8)/i.test(text))return null;
  const xml=new DOMParser().parseFromString(text,'application/xml');
  const roots=xml.getElementsByTagNameNS('http://www.w3.org/1999/02/22-rdf-syntax-ns#','RDF');
  if(xml.querySelector('parsererror')||roots.length!==1||roots[0].nodeName!=='rdf:RDF')return null;
  const closing='</rdf:RDF>',offset=text.indexOf(closing);
  if(offset<0||offset!==text.lastIndexOf(closing))return null;
  const added=decoder.decode(addition);
  const block=added.slice(added.indexOf('<rdf:Description'),added.indexOf(closing));
  const merged=text.slice(0,offset)+block+text.slice(offset);
  const check=new DOMParser().parseFromString(merged,'application/xml');
  if(check.querySelector('parsererror')||check.getElementsByTagNameNS('http://ns.adobe.com/exif/1.0/','UserComment').length!==1)return null;
  return utf8.encode(merged);
}

function jpeg(b,xmp){
  if(!starts(b,0,'\xff\xd8')||!starts(b,b.length-2,'\xff\xd9'))return null;
  let at=2,insert=2,resume=0;
  const token='http://ns.adobe.com/xap/1.0/\0';
  const d=view(b);
  while(at+4<=b.length){
    if(b[at++]!==255)return null;
    while(b[at]===255)at++;
    const marker=b[at++],len=d.getUint16(at),end=at+len;
    if(len<2||end>b.length)return null;
    if(marker===0xda){
      const name=utf8.encode(token);
      if(2+name.length+xmp.length>65535)return null;
      const head=new Uint8Array([255,225,0,0]);
      view(head).setUint16(2,2+name.length+xmp.length);
      return join(b.subarray(0,insert),head,name,xmp,b.subarray(resume||insert));
    }
    if(marker===0xe1){
      const section=b.subarray(at+2,end);
      if(starts(section,0,token)){
        if(resume)return null;
        xmp=mergeXmp(section.subarray(token.length),xmp);
        if(!xmp)return null;
        insert=at-2;resume=end;
      }else if(!starts(section,0,'Exif\0\0')||!clearExif(section))return null;
    }
    if(marker===0xeb||(marker===0xe2&&starts(b,at+2,'MPF\0')))return null;
    if(!resume&&(marker===0xe0||marker===0xe1))insert=end;
    at=end;
  }
  return null;
}

// PNG CRC covers the type and data of the new iTXt chunk only.
function crc32(bytes){
  let crc=0xffffffff;
  for(const byte of bytes){
    crc^=byte;
    for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  return (crc^0xffffffff)>>>0;
}
function png(b,xmp){
  const d=view(b);
  if(!starts(b,0,'\x89PNG\r\n\x1a\n')||d.getUint32(8)!==13||!starts(b,12,'IHDR'))return null;
  let pixels=false,insert=33,resume=0;
  const token='XML:com.adobe.xmp\0\0\0\0\0';
  for(let at=8;at+12<=b.length;){
    const size=d.getUint32(at),start=at+8,end=start+size;
    if(end+4>b.length)return null;
    const type=String.fromCharCode(...b.subarray(at+4,start));
    if(type==='caBX')return null;
    if(type==='eXIf'&&!clearExif(b.subarray(start,end)))return null;
    if(['iTXt','tEXt','zTXt'].includes(type)){
      if(starts(b,start,'Comment\0'))return null;
      if(starts(b,start,'XML:com.adobe.xmp\0')){
        if(resume||type!=='iTXt'||!starts(b,start,token)||crc32(b.subarray(at+4,end))!==d.getUint32(end))return null;
        xmp=mergeXmp(b.subarray(start+token.length,end),xmp);
        if(!xmp)return null;
        insert=at;resume=end+4;
      }
    }
    if(type==='IDAT')pixels=true;
    if(type==='IEND'&&pixels&&size===0&&end+4===b.length){
      const chunk=join(utf8.encode('iTXt'+token),xmp);
      const length=new Uint8Array(4),crc=new Uint8Array(4);
      view(length).setUint32(0,chunk.length-4);
      view(crc).setUint32(0,crc32(chunk));
      return join(b.subarray(0,insert),length,chunk,crc,b.subarray(resume||insert));
    }
    at=end+4;
  }
  return null;
}

// For a simple WebP, derive the VP8X canvas from the existing VP8 or VP8L
// frame. Extended files keep their ICC, alpha, animation and EXIF chunks.
function webp(b,xmp){
  const d=view(b);
  if(!starts(b,0,'RIFF')||!starts(b,8,'WEBP')||d.getUint32(4,true)!==b.length-8)return null;
  const extended=starts(b,12,'VP8X');
  let at=12,pixels=false,insert=b.length,resume=b.length;
  while(at+8<=b.length){
    const size=d.getUint32(at+4,true),end=at+8+size;
    if(end>b.length)return null;
    const type=String.fromCharCode(...b.subarray(at,at+4));
    if(type==='C2PA')return null;
    if(type==='XMP '){
      if(!extended||!(b[20]&4)||insert!==b.length)return null;
      xmp=mergeXmp(b.subarray(at+8,end),xmp);
      if(!xmp)return null;
      insert=at;resume=end+(size&1);
    }
    if(type==='VP8X'&&(at!==12||size!==10))return null;
    if(type==='EXIF'&&!clearExif(b.subarray(at+8,end)))return null;
    if(['VP8 ','VP8L','ANMF'].includes(type))pixels=true;
    at=end+(size&1);
    if(!extended&&at!==b.length)return null;
  }
  if(!pixels||at!==b.length||(extended&&(b[20]&4)&&insert===b.length))return null;
  const extra=new Uint8Array(extended?0:18);
  if(!extended){
    let w,h,alpha=false;
    if(starts(b,12,'VP8 ')&&starts(b,23,'\x9d\x01\x2a')){
      w=d.getUint16(26,true)&0x3fff;h=d.getUint16(28,true)&0x3fff;
    }else if(starts(b,12,'VP8L')&&b[20]===0x2f){
      const bits=d.getUint32(21,true);
      if(bits>>>29)return null;
      w=(bits&0x3fff)+1;h=((bits>>>14)&0x3fff)+1;alpha=!!(bits&0x10000000);
    }
    if(!w||!h)return null;
    extra.set(utf8.encode('VP8X'));
    extra[4]=10;extra[8]=alpha?16:0;
    view(extra).setUint16(12,w-1,true);view(extra).setUint16(15,h-1,true);
  }
  const header=new Uint8Array(8);
  header.set(utf8.encode('XMP '));view(header).setUint32(4,xmp.length,true);
  const out=join(b.subarray(0,12),extra,b.subarray(12,insert),header,xmp,new Uint8Array(xmp.length&1),b.subarray(resume));
  out[20]|=4;
  view(out).setUint32(4,out.length-8,true);
  return out;
}

function embedComment(bytes,ext,note){
  if(!note||note.length>500||/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff\ud800-\udfff]/u.test(note))return null;
  try{
    const handler={jpg:jpeg,png,webp}[ext];
    return handler?handler(bytes,packet(note)):null;
  }catch{
    // Out-of-bounds reads on malformed input must never cause a partial write.
    return null;
  }
}

/* tiny-pinyin 1.3.2, dictionary only (ES module export)
https://github.com/creeperyang/pinyin
MIT License

Copyright (c) 2017 Creeper

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
/**
 * Source: <https://android.googlesource.com/platform/packages/providers/ContactsProvider/+/0c49720fb3d58e346739c2ccd56ed2b739249e07/src/com/android/providers/contacts/HanziToPinyin.java>
 * Updated by creeper
 */
'use strict'

const UNIHANS = [
  '\u963f', '\u54ce', '\u5b89', '\u80ae', '\u51f9', '\u516b',
  '\u6300', '\u6273', '\u90a6', '\u52f9', '\u9642', '\u5954',
  '\u4f3b', '\u5c44', '\u8fb9', '\u706c', '\u618b', '\u6c43',
  '\u51ab', '\u7676', '\u5cec', '\u5693', '\u5072', '\u53c2',
  '\u4ed3', '\u64a1', '\u518a', '\u5d7e', '\u66fd',
  '\u53c9', '\u8286', '\u8fbf', '\u4f25', '\u6284',
  '\u8f66', '\u62bb', '\u9637', '\u5403',
  '\u5145', '\u62bd', '\u51fa', '\u6b3b', '\u63e3', '\u5ddb',
  '\u5205', '\u5439', '\u65fe', '\u9034', '\u5472', '\u5306',
  '\u51d1', '\u7c97', '\u6c46', '\u5d14', '\u90a8', '\u6413',
  '\u5491', '\u5446', '\u4e39', '\u5f53', '\u5200', '\u561a',
  '\u6265', '\u706f', '\u6c10', '\u7538', '\u5201',
  '\u7239', '\u4e01', '\u4e1f', '\u4e1c', '\u543a', '\u53be',
  '\u8011', '\u5796', '\u5428', '\u591a', '\u59b8', '\u8bf6',
  '\u5940', '\u97a5', '\u513f', '\u53d1', '\u5e06', '\u531a',
  '\u98de', '\u5206', '\u4e30', '\u8985', '\u4ecf', '\u7d11',
  '\u592b', '\u65ee', '\u4f85', '\u7518', '\u5188', '\u768b',
  '\u6208', '\u7ed9', '\u6839', '\u522f', '\u5de5', '\u52fe',
  '\u4f30', '\u74dc', '\u4e56', '\u5173', '\u5149', '\u5f52',
  '\u4e28', '\u5459', '\u54c8', '\u548d', '\u4f44', '\u592f',
  '\u8320', '\u8bc3', '\u9ed2', '\u62eb', '\u4ea8', '\u5677',
  '\u53ff', '\u9f41', '\u4e4e', '\u82b1', '\u6000', '\u6b22',
  '\u5ddf', '\u7070', '\u660f', '\u5419', '\u4e0c', '\u52a0',
  '\u620b', '\u6c5f', '\u827d', '\u9636', '\u5dfe', '\u5755',
  '\u5182', '\u4e29', '\u51e5', '\u59e2', '\u5658', '\u519b',
  '\u5494', '\u5f00', '\u520a', '\u5ffc', '\u5c3b', '\u533c',
  '\u808e', '\u52a5', '\u7a7a', '\u62a0', '\u625d', '\u5938',
  '\u84af', '\u5bbd', '\u5321', '\u4e8f', '\u5764', '\u6269',
  '\u5783', '\u6765', '\u5170', '\u5577', '\u635e', '\u808b',
  '\u52d2', '\u5d1a', '\u54e9', '\u4fe9', '\u5941', '\u826f',
  '\u64a9', '\u6bdf', '\u62ce', '\u4f36', '\u6e9c', '\u56d6',
  '\u9f99', '\u779c', '\u565c', '\u9a74', '\u5a08', '\u63a0', '\u62a1',
  '\u7f57', '\u5463', '\u5988', '\u57cb', '\u5ada', '\u7264',
  '\u732b', '\u4e48', '\u5445', '\u95e8', '\u753f', '\u54aa',
  '\u5b80', '\u55b5', '\u4e5c', '\u6c11', '\u540d', '\u8c2c',
  '\u6478', '\u54de', '\u6bea', '\u55ef', '\u62cf', '\u8149',
  '\u56e1', '\u56d4', '\u5b6c', '\u7592', '\u5a1e', '\u6041',
  '\u80fd', '\u59ae', '\u62c8', '\u5a18', '\u9e1f', '\u634f',
  '\u56dc', '\u5b81', '\u599e', '\u519c', '\u7fba', '\u5974', '\u5973',
  '\u597b', '\u759f', '\u9ec1', '\u632a', '\u5594', '\u8bb4',
  '\u5991', '\u62cd', '\u7705', '\u4e53', '\u629b', '\u5478',
  '\u55b7', '\u5309', '\u4e15', '\u56e8', '\u527d', '\u6c15',
  '\u59d8', '\u4e52', '\u948b', '\u5256', '\u4ec6', '\u4e03',
  '\u6390', '\u5343', '\u545b', '\u6084', '\u767f', '\u4eb2',
  '\u9751', '\u536d', '\u4e18', '\u533a', '\u5cd1', '\u7f3a',
  '\u590b', '\u5465', '\u7a63', '\u5a06', '\u60f9', '\u4eba',
  '\u6254', '\u65e5', '\u8338', '\u53b9', '\u909a', '\u633c',
  '\u5827', '\u5a51', '\u77a4', '\u637c', '\u4ee8', '\u6be2',
  '\u4e09', '\u6852', '\u63bb', '\u95aa', '\u68ee', '\u50e7',
  '\u6740', '\u7b5b', '\u5c71', '\u4f24', '\u5f30', '\u5962',
  '\u7533', '\u5347', '\u5c38', '\u53ce',
  '\u4e66', '\u5237', '\u8870', '\u95e9', '\u53cc', '\u813d',
  '\u542e', '\u8bf4', '\u53b6', '\u5fea', '\u635c', '\u82cf',
  '\u72fb', '\u590a', '\u5b59', '\u5506', '\u4ed6', '\u56fc',
  '\u574d', '\u6c64', '\u5932', '\u5fd1', '\u71a5', '\u5254',
  '\u5929', '\u65eb', '\u5e16', '\u5385', '\u56f2', '\u5077',
  '\u51f8', '\u6e4d', '\u63a8', '\u541e', '\u4e47', '\u7a75',
  '\u6b6a', '\u5f2f', '\u5c23', '\u5371', '\u6637', '\u7fc1',
  '\u631d', '\u4e4c', '\u5915', '\u8672', '\u4ed9', '\u4e61',
  '\u7071', '\u4e9b', '\u5fc3', '\u661f', '\u51f6', '\u4f11',
  '\u5401', '\u5405', '\u524a', '\u5743', '\u4e2b', '\u6079',
  '\u592e', '\u5e7a', '\u503b', '\u4e00', '\u56d9', '\u5e94',
  '\u54df', '\u4f63', '\u4f18', '\u625c', '\u56e6', '\u66f0',
  '\u6655', '\u5e00', '\u707d', '\u5142',
  '\u5328', '\u50ae', '\u5219', '\u8d3c', '\u600e', '\u5897',
  '\u624e', '\u635a', '\u6cbe', '\u5f20', '\u4f4b', '\u8707', '\u8d1e', '\u4e89', '\u4e4b',
  '\u4e2d', '\u5dde', '\u6731', '\u6293', '\u62fd',
  '\u4e13', '\u5986', '\u96b9', '\u5b92', '\u5353', '\u4e72',
  '\u5b97', '\u90b9', '\u79df', '\u94bb', '\u539c', '\u5c0a',
  '\u6628', '\u5159'
]

// convert ascii array to Pinyin
const PINYINS = [
  'A', 'AI', 'AN', 'ANG', 'AO', 'BA',
  'BAI', 'BAN', 'BANG', 'BAO', 'BEI', 'BEN',
  'BENG', 'BI', 'BIAN', 'BIAO', 'BIE', 'BIN',
  'BING', 'BO', 'BU', 'CA', 'CAI', 'CAN',
  'CANG', 'CAO', 'CE', 'CEN', 'CENG',
  'CHA', 'CHAI', 'CHAN', 'CHANG', 'CHAO',
  'CHE', 'CHEN', 'CHENG', 'CHI',
  'CHONG', 'CHOU', 'CHU', 'CHUA', 'CHUAI', 'CHUAN',
  'CHUANG', 'CHUI', 'CHUN', 'CHUO', 'CI', 'CONG',
  'COU', 'CU', 'CUAN', 'CUI', 'CUN', 'CUO',
  'DA', 'DAI', 'DAN', 'DANG', 'DAO', 'DE',
  'DEN', 'DENG', 'DI', 'DIAN', 'DIAO',
  'DIE', 'DING', 'DIU', 'DONG', 'DOU', 'DU',
  'DUAN', 'DUI', 'DUN', 'DUO', 'E', 'EI',
  'EN', 'ENG', 'ER', 'FA', 'FAN', 'FANG',
  'FEI', 'FEN', 'FENG', 'FIAO', 'FO', 'FOU',
  'FU', 'GA', 'GAI', 'GAN', 'GANG', 'GAO',
  'GE', 'GEI', 'GEN', 'GENG', 'GONG', 'GOU',
  'GU', 'GUA', 'GUAI', 'GUAN', 'GUANG', 'GUI',
  'GUN', 'GUO', 'HA', 'HAI', 'HAN', 'HANG',
  'HAO', 'HE', 'HEI', 'HEN', 'HENG', 'HM',
  'HONG', 'HOU', 'HU', 'HUA', 'HUAI', 'HUAN',
  'HUANG', 'HUI', 'HUN', 'HUO', 'JI', 'JIA',
  'JIAN', 'JIANG', 'JIAO', 'JIE', 'JIN', 'JING',
  'JIONG', 'JIU', 'JU', 'JUAN', 'JUE', 'JUN',
  'KA', 'KAI', 'KAN', 'KANG', 'KAO', 'KE',
  'KEN', 'KENG', 'KONG', 'KOU', 'KU', 'KUA',
  'KUAI', 'KUAN', 'KUANG', 'KUI', 'KUN', 'KUO',
  'LA', 'LAI', 'LAN', 'LANG', 'LAO', 'LE',
  'LEI', 'LENG', 'LI', 'LIA', 'LIAN', 'LIANG',
  'LIAO', 'LIE', 'LIN', 'LING', 'LIU', 'LO',
  'LONG', 'LOU', 'LU', 'LV', 'LUAN', 'LVE', 'LUN',
  'LUO', 'M', 'MA', 'MAI', 'MAN', 'MANG',
  'MAO', 'ME', 'MEI', 'MEN', 'MENG', 'MI',
  'MIAN', 'MIAO', 'MIE', 'MIN', 'MING', 'MIU',
  'MO', 'MOU', 'MU', 'N', 'NA', 'NAI',
  'NAN', 'NANG', 'NAO', 'NE', 'NEI', 'NEN',
  'NENG', 'NI', 'NIAN', 'NIANG', 'NIAO', 'NIE',
  'NIN', 'NING', 'NIU', 'NONG', 'NOU', 'NU', 'NV',
  'NUAN', 'NVE', 'NUN', 'NUO', 'O', 'OU',
  'PA', 'PAI', 'PAN', 'PANG', 'PAO', 'PEI',
  'PEN', 'PENG', 'PI', 'PIAN', 'PIAO', 'PIE',
  'PIN', 'PING', 'PO', 'POU', 'PU', 'QI',
  'QIA', 'QIAN', 'QIANG', 'QIAO', 'QIE', 'QIN',
  'QING', 'QIONG', 'QIU', 'QU', 'QUAN', 'QUE',
  'QUN', 'RAN', 'RANG', 'RAO', 'RE', 'REN',
  'RENG', 'RI', 'RONG', 'ROU', 'RU', 'RUA',
  'RUAN', 'RUI', 'RUN', 'RUO', 'SA', 'SAI',
  'SAN', 'SANG', 'SAO', 'SE', 'SEN', 'SENG',
  'SHA', 'SHAI', 'SHAN', 'SHANG', 'SHAO', 'SHE',
  'SHEN', 'SHENG', 'SHI', 'SHOU',
  'SHU', 'SHUA', 'SHUAI', 'SHUAN', 'SHUANG', 'SHUI',
  'SHUN', 'SHUO', 'SI', 'SONG', 'SOU', 'SU',
  'SUAN', 'SUI', 'SUN', 'SUO', 'TA', 'TAI',
  'TAN', 'TANG', 'TAO', 'TE', 'TENG', 'TI',
  'TIAN', 'TIAO', 'TIE', 'TING', 'TONG', 'TOU',
  'TU', 'TUAN', 'TUI', 'TUN', 'TUO', 'WA',
  'WAI', 'WAN', 'WANG', 'WEI', 'WEN', 'WENG',
  'WO', 'WU', 'XI', 'XIA', 'XIAN', 'XIANG',
  'XIAO', 'XIE', 'XIN', 'XING', 'XIONG', 'XIU',
  'XU', 'XUAN', 'XUE', 'XUN', 'YA', 'YAN',
  'YANG', 'YAO', 'YE', 'YI', 'YIN', 'YING',
  'YO', 'YONG', 'YOU', 'YU', 'YUAN', 'YUE',
  'YUN', 'ZA', 'ZAI', 'ZAN',
  'ZANG', 'ZAO', 'ZE', 'ZEI', 'ZEN', 'ZENG',
  'ZHA', 'ZHAI', 'ZHAN', 'ZHANG',
  'ZHAO', 'ZHE', 'ZHEN', 'ZHENG', 'ZHI', 'ZHONG', 'ZHOU', 'ZHU', 'ZHUA', 'ZHUAI',
  'ZHUAN', 'ZHUANG', 'ZHUI', 'ZHUN', 'ZHUO', 'ZI',
  'ZONG', 'ZOU', 'ZU', 'ZUAN', 'ZUI', 'ZUN',
  'ZUO', ''
]

// Separate from UNIHANS & PINYINS.
// So PINYINS are completely of alphabetical order, and no duplicate pinyin.
const EXCEPTIONS = {
  '\u66fe': 'ZENG', // CENG 曾
  '\u6c88': 'SHEN', // CHEN 沈
  '\u55f2': 'DIA', // DIE 嗲
  '\u78a1': 'ZHOU', // DU 碡
  '\u8052': 'GUO', // GUA 聒
  '\u7094': 'QUE', // GUI 炔
  '\u86b5': 'KE', // HE 蚵
  '\u7809': 'HUA', // HUO 砉
  '\u5b24': 'MO', // MA 嬤
  '\u5b37': 'MO', // MA 嬷
  '\u8e52': 'PAN', // MAN 蹒
  '\u8e4a': 'XI', // QI 蹊
  '\u4e2c': 'PAN', // QIANG 丬
  '\u9730': 'XIAN', // SAN 霰
  '\u8398': 'XIN', // SHEN 莘
  '\u8c49': 'CHI', // SHI 豉
  '\u9967': 'XING', // TANG 饧
  '\u7b60': 'JUN', // YUN 筠
  '\u957f': 'CHANG', // ZHANG 长
  '\u5e27': 'ZHEN', // ZHENG 帧
  '\u5cd9': 'SHI', // ZHI 峙
  '\u90cd': 'NA',
  '\u828e': 'XIONG',
  '\u8c01': 'SHUI'
}



// Translate common folder names locally. For personal names or uncommon
// terms, use romanization instead of sending folder names to a translation API.
const words={
  下载:'Downloads',图兜:'PicDrop',灵感:'Inspiration',创意:'Creative',设计:'Design',壁纸:'Wallpapers',摄影:'Photography',
  收藏夹:'Favorites',收藏:'Favorites',相册:'Album',相片:'Photos',照片:'Photos',图片:'Pictures',素材:'Assets',
  头像:'Avatars',插画:'Illustration',插图:'Illustration',绘画:'Painting',绘图:'Drawing',艺术:'Art',海报:'Poster',
  平面:'Graphic',排版:'Layout',配色:'Colors',色彩:'Color',字体:'Type',字形:'Glyphs',图形:'Graphics',
  图标:'Icons',界面:'UI',网页:'Web',网站:'Web',产品:'Product',品牌:'Brand',包装:'Packaging',建筑:'Architecture',
  参考:'Reference',资料:'Resources',精选:'Picks',自定义:'Custom',临时:'Temp',默认:'Default',新建文件夹:'NewFolder',
  城市:'City',旅行:'Travel',旅游:'Travel',风景:'Landscape',风光:'Scenery',自然:'Nature',人像:'Portraits',人物:'People',
  植物:'Plants',动物:'Animals',宠物:'Pets',海边:'Coast',海岸:'Coast',海洋:'Ocean',大海:'Sea',天空:'Sky',日落:'Sunset',
  美食:'Food',咖啡:'Coffee',生活:'Life',日常:'Daily',穿搭:'Outfits',时尚:'Fashion',家居:'Home',室内:'Interior',
  工作:'Work',学习:'Study',项目:'Projects',笔记:'Notes',截图:'Screenshots',手绘:'Sketches',绘本:'Books',
  表情包:'Stickers',动漫:'Anime',游戏:'Games',电影:'Movies',音乐:'Music',汽车:'Cars',运动:'Sports',
  小红书:'XHS',微博:'Weibo',抖音:'Douyin',手机:'Phone',电脑:'Desktop',桌面:'Desktop',背景:'Backgrounds'
};
const tokens=Object.keys(words).sort((a,b)=>b.length-a.length);
const collator=new Intl.Collator('zh-Hans-CN-u-co-pinyin');
function spell(c){
  let lo=0,hi=UNIHANS.length;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(collator.compare(UNIHANS[mid],c)<=0)lo=mid+1;
    else hi=mid;
  }
  const syllable=EXCEPTIONS[c]||PINYINS[lo-1]||'';
  return syllable.slice(0,1)+syllable.slice(1).toLowerCase();
}
function folderPrefix(target,category=''){
  const name=category||(target.type==='directory'?target.name:target.path.split('/').at(-1))||'Downloads';
  if(name.toLowerCase()==='picdrop')return 'PicDrop';
  const text=name.normalize('NFKD').replace(/\p{M}/gu,'');
  let prefix='';
  for(let i=0;i<text.length;){
    const word=tokens.find(k=>text.startsWith(k,i));
    if(word){prefix+=words[word];i+=word.length;continue}
    const c=text[i++];
    if(/[\u4e00-\u9fff]/u.test(c))prefix+=spell(c);
    else if(/[a-z0-9]/i.test(c))prefix+=c;
    else if(prefix&&!prefix.endsWith('-'))prefix+='-';
  }
  return prefix.replace(/[^a-z0-9-]/gi,'').slice(0,48).replace(/-+$/,'')||'PicDrop';
}
function timestamp(date){
  const pad=n=>String(n).padStart(2,'0');
  return date.getFullYear()+[date.getMonth()+1,date.getDate(),date.getHours(),date.getMinutes(),date.getSeconds()].map(pad).join('');
}
function formatName(ext,mode,stem,prefix,time,index){
  if(mode==='original'&&stem)return stem+'.'+ext;
  if(mode==='date')return time.replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/,'$1-$2-$3_$4-$5-$6')+'.'+ext;
  return prefix+'_'+time+'_'+String(index).padStart(3,'0')+'.'+ext;
}
async function imageName({target,category,naming},ext,stem,reserve=true){
  const time=timestamp(new Date());
  const serial=naming==='auto'||(naming==='original'&&!stem);
  const index=serial?await nextIndex(target,category,time.slice(0,8),reserve):1;
  return formatName(ext,naming,stem,folderPrefix(target,category),time,index);
}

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

})();
