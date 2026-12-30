import {getRoot, writeNew} from './dir.js';
import {queueItem,getItem} from './library.js';
import {imageName} from './naming.js';
import {embedComment} from './metadata.js';

const leases = new Map();
let operations = 0, idle;
function release(url) {
  if (!leases.has(url)) return;
  clearTimeout(leases.get(url));
  URL.revokeObjectURL(url);
  leases.delete(url);
  scheduleClose();
}
function scheduleClose() {
  clearTimeout(idle);
  if (!leases.size && !operations) {
    idle=setTimeout(()=>chrome.runtime.sendMessage({kind:'idle'}).catch(()=>{}),45000);
  }
}
async function readImage(url) {
  if (!Shelf.sourceAllowed(url)) throw Error('不支持这个图片地址');
  const ctrl = new AbortController();
  const timer = setTimeout(()=>ctrl.abort(), 22000);
  try {
    const response = await fetch(url, {credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal});
    if (!response.ok || !response.body) throw Error('图片服务器未提供文件，未保存');
    const size = Number(response.headers.get('content-length'));
    if (size > Shelf.MAX_BYTES) {ctrl.abort(); throw Error('图片超过 24 MiB，未保存');}
    const reader = response.body.getReader(), chunks = [];
    let total = 0;
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > Shelf.MAX_BYTES) {ctrl.abort(); throw Error('图片超过 24 MiB，未保存');}
      chunks.push(value);
    }
    const blob = new Blob(chunks);
    const head = new Uint8Array(await blob.slice(0,64).arrayBuffer());
    const ext = Shelf.fileType(head);
    const typed = blob.slice(0,blob.size,'image/'+(ext==='jpg'?'jpeg':ext));
    return {blob:typed,ext};
  } catch (err) {
    if (err.name==='AbortError') throw Error('读取超时，未保存');
    if (err instanceof TypeError) throw Error('无法读取网页图片，未保存');
    throw err;
  } finally { clearTimeout(timer); }
}

async function prepare(task) {
  const item=task.id?await getItem(task.id):await readImage(task.url);
  if(!item)throw Error('暂存图片已移除');
  const {blob,ext}=item;
  const stem=task.id?item.stem:Shelf.originalStem(task.url);
  if(task.stage)return {ok:true,count:await queueItem(blob,ext,stem)};
  let image=blob;
  if(task.note&&['jpg','png','webp'].includes(ext)){
    const annotated=embedComment(new Uint8Array(await blob.arrayBuffer()),ext,task.note);
    if(annotated)image=new Blob([annotated],{type:blob.type});
  }
  const noteFailed=!!task.note&&image===blob;
  const name=await imageName(task,ext,stem);
  if (task.target.type === 'directory') {
    try {
      const root = await getRoot(task.target.id);
      return {ok:true,noteFailed,...await writeNew(root,task.category,name,image)};
    } catch (err) {
      if (err.name === 'Error') throw err;
      throw Error('写入失败，请检查文件夹权限和剩余空间');
    }
  }
  function lease(file){
    const url=URL.createObjectURL(file);
    leases.set(url,setTimeout(()=>release(url),180000));
    return url;
  }
  return {ok:true,objectUrl:lease(image),name,noteFailed};
}

chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
  if (sender.id!==chrome.runtime.id || sender.tab || msg?.to!=='offscreen') return;
  if (msg.kind==='release') {release(msg.objectUrl);respond(true);return}
  if (msg.kind!=='prepare') return;
  operations++;
  clearTimeout(idle);
  prepare(msg).catch(err=>({ok:false,error:err.message})).then(respond)
    .finally(()=>{operations--;scheduleClose()});
  return true;
});
