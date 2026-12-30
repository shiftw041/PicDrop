// FileSystemDirectoryHandle is structured-cloned by IndexedDB. It never enters content scripts.
function openDB() {
  return new Promise((resolve,reject) => {
    const req = indexedDB.open('image-shelf', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('roots');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
}
async function transact(mode, op) {
  const db = await openDB();
  try {
    return await new Promise((resolve,reject) => {
      const tx = db.transaction('roots', mode);
      const request = op(tx.objectStore('roots'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error || Error('无法访问本地设置'));
    });
  } finally { db.close(); }
}
export const getRoot = id => transact('readonly', store => store.get(id));
export const setRoot = (id, handle) => transact('readwrite', store => store.put(handle, id));
export const removeRoot = id => transact('readwrite', store => store.delete(id));
export async function writeNew(root,category,proposed,blob){
  if (!root || await root.queryPermission({mode:'readwrite'})!=='granted'){
    throw Error('保存文件夹需要重新授权');
  }
  const dir=category?await root.getDirectoryHandle(category,{create:true}):root;
  const exists=async name=>{
    try{await dir.getFileHandle(name);return true}
    catch(err){if(err.name==='NotFoundError')return false;if(err.name==='TypeMismatchError')return true;throw err}
  };
  async function put(name,bytes){
    const file=await dir.getFileHandle(name,{create:true});
    const stream=await file.createWritable();
    try{await stream.write(bytes);await stream.close()}
    catch(err){try{await stream.abort()}catch{}throw err}
  }
  const save=async()=>{
    const i=proposed.lastIndexOf('.');
    for(let n=0;n<1000;n++){
      const name=n===0?proposed:proposed.slice(0,i)+' ('+n+')'+proposed.slice(i);
      if(await exists(name))continue;
      await put(name,blob);
      return {name};
    }
    throw Error('同名文件过多，请改用自动命名');
  };
  // Serialize the existence check and create across concurrent extension saves.
  return globalThis.navigator?.locks? navigator.locks.request('picdrop-write',save):save();
}
