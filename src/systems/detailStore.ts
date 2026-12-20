// Store only compressed, public atlas layers. No account or telemetry data.
// Use one read/write transaction for eviction and insertion, even across tabs.
declare const __ANATOMY_LAYERS__:Record<string,{size:number;sha:string}>;
declare const __ANATOMY_REMOTE__:string;
export const layerManifest=__ANATOMY_LAYERS__;
export const remoteAnatomy=__ANATOMY_REMOTE__;
export const detailBudget=16*1024*1024;
type Entry={path:string;sha:string;size:number;at:number};
const files='data',meta='meta';
let dbPromise:Promise<IDBDatabase>|undefined;

function database() {
  return dbPromise??=new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('vitruvian-anatomy',1);
    req.onupgradeneeded=()=>{
      req.result.createObjectStore(files);
      req.result.createObjectStore(meta,{keyPath:'path'});
    };
    req.onsuccess=()=>{
      const db=req.result;
      db.onversionchange=()=>{db.close();dbPromise=undefined;};
      resolve(db);
    };
    req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(Error('Layer store blocked'));
  });
}

async function transaction<T>(work:(tx:IDBTransaction,done:(result:T)=>void)=>void) {
  const db=await database();
  return new Promise<T>((resolve,reject)=>{
    const tx=db.transaction([meta,files],'readwrite');
    let value:T;
    tx.oncomplete=()=>resolve(value);
    tx.onabort=()=>reject(tx.error);
    work(tx,result=>{value=result;});
  });
}
export async function detailSize() {
  return transaction<number>((tx,done)=>{
    const req=tx.objectStore(meta).getAll();
    req.onsuccess=()=>done(req.result.reduce((sum:number,row:Entry)=>sum+row.size,0));
  }).catch(()=>0);
}
export function clearDetails() {
  return transaction<void>((tx,done)=>{
    tx.objectStore(meta).clear();tx.objectStore(files).clear();done();
  });
}
function find(path:string,sha:string) {
  return transaction<ArrayBuffer|undefined>((tx,done)=>{
    const records=tx.objectStore(meta);
    const req=records.get(path);
    req.onsuccess=()=>{
      if (req.result?.sha!==sha) return done(undefined);
      const data=tx.objectStore(files).get(path);
      data.onsuccess=()=>{
        records.put({...req.result,at:Date.now()});
        done(data.result);
      };
    };
  });
}
function keep(path:string,sha:string,data:ArrayBuffer) {
  return transaction<void>((tx,done)=>{
    const records=tx.objectStore(meta), blobs=tx.objectStore(files);
    const req=records.getAll();
    req.onsuccess=()=>{
      let used=data.byteLength;
      for (const row of (req.result as Entry[]).sort((a,b)=>b.at-a.at)) {
        if (row.path===path) continue;
        if (row.sha===layerManifest[row.path]?.sha && row.size+used<=detailBudget) used+=row.size;
        else { records.delete(row.path);blobs.delete(row.path); }
      }
      blobs.put(data,path);
      records.put({path,sha,size:data.byteLength,at:Date.now()});
      done();
    };
  });
}
async function valid(data:ArrayBuffer,info:{size:number;sha:string}){
  if(data.byteLength!==info.size || !globalThis.crypto?.subtle)return false;
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',data));
  return Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')===info.sha;
}
export async function remoteDetail(path:string,signal:AbortSignal) {
  const info=layerManifest[path];
  if(!remoteAnatomy || !info)throw Error('Unknown atlas layer');
  const cached=await find(path,info.sha).catch(()=>undefined);
  signal.throwIfAborted();
  if(cached && await valid(cached,info))return new Response(cached);
  const url=new URL(path,remoteAnatomy);
  url.searchParams.set('v',info.sha.slice(0,16));
  const response=await fetch(url,{signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('Missing atlas layer');
  const data=await response.arrayBuffer();
  signal.throwIfAborted();
  if(!await valid(data,info))throw Error('Atlas version mismatch');
  if(data.byteLength<=detailBudget)await keep(path,info.sha,data).catch(()=>{ /* Private mode or low storage. */ });
  return new Response(data);
}
