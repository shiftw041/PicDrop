// Only extension pages access this database. A queued item contains image
// bytes and a sanitized basename. Source URLs and query strings are not kept.
const LIMIT=12, CAPACITY=64*1024*1024;
function database(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('picdrop-local',1);
    req.onupgradeneeded=()=>{
      req.result.createObjectStore('tray',{keyPath:'id',autoIncrement:true});
      req.result.createObjectStore('numbers');
    };
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
async function run(store,write,op){
  const db=await database();
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction(store,write?'readwrite':'readonly');
      let value;
      tx.oncomplete=()=>resolve(value);
      tx.onabort=()=>reject(tx.error||Error('操作未完成'));
      op(tx.objectStore(store),v=>{value=v},err=>{reject(err);tx.abort()});
    });
  }finally{db.close()}
}
export const listItems=()=>run('tray',false,(s,set)=>{s.getAll().onsuccess=e=>set(e.target.result)});
export const getItem=id=>run('tray',false,(s,set)=>{s.get(id).onsuccess=e=>set(e.target.result)});
export const removeItem=id=>run('tray',true,s=>s.delete(id));
export function queueItem(blob,ext,stem){
  return run('tray',true,(s,set,fail)=>{
    s.getAll().onsuccess=e=>{
      const entries=e.target.result;
      if(entries.length>=LIMIT||entries.reduce((sum,x)=>sum+x.blob.size,blob.size)>CAPACITY){
        fail(Error('暂存已满，请先保存或移除图片'));return;
      }
      s.add({blob,ext,stem});
      set(entries.length+1);
    };
  });
}
// A single IDB transaction reserves the next number, including across tabs.
// A preview reads the number without consuming it.
export function nextIndex(target,category,day,reserve){
  const key=JSON.stringify([target.type,target.id||target.path,category]);
  return run('numbers',reserve,(s,set)=>{
    s.get(key).onsuccess=e=>{
      const old=e.target.result;
      const index=old?.day===day?old.index+1:1;
      if(reserve)s.put({day,index},key);
      set(index);
    };
  });
}
