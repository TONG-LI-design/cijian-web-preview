let db;
export async function openDB(){
 db=await new Promise((resolve,reject)=>{const r=indexedDB.open('cijian-trial-v1',2);r.onupgradeneeded=()=>{for(const name of ['records','books','activities','settings','feedback','artworks'])if(!r.result.objectStoreNames.contains(name))r.result.createObjectStore(name,{keyPath:'id'});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 await Promise.all((await all('records')).filter(r=>r.deletedAt&&Date.now()-r.deletedAt>30*86400000).map(r=>remove('records',r.id)));
}
function request(store,mode,action){return new Promise((resolve,reject)=>{if(!db)return reject(Error('本机存储未就绪，请刷新后再试'));const t=db.transaction(store,mode);let result;const r=action(t.objectStore(store));r.onsuccess=()=>result=r.result;t.oncomplete=()=>resolve(result);t.onerror=()=>reject(t.error||Error('保存失败，请检查浏览器存储空间'));t.onabort=()=>reject(t.error||Error('保存已中止'));});}
export const all=name=>request(name,'readonly',s=>s.getAll());
export const put=(name,value)=>request(name,'readwrite',s=>s.put(value));
export const remove=(name,key)=>request(name,'readwrite',s=>s.delete(key));
export const clearAll=()=>Promise.all(['records','books','activities','settings','feedback','artworks'].map(name=>request(name,'readwrite',s=>s.clear())));
