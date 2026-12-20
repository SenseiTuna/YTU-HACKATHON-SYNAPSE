// A WebView may block module workers even when Worker exists. In that case
// let the caller use the same decoder on the main thread. Cancellation and
// malformed input must not cause another decode.
export function backgroundMesh(data:ArrayBuffer,signal:AbortSignal):Promise<ArrayBuffer | null> {
  return new Promise((resolve,reject)=>{
    const cancelled=()=>new DOMException('Aborted','AbortError');
    if(signal.aborted){reject(cancelled());return;}
    let worker:Worker;
    try {
      worker=new Worker(new URL('./mesh.worker.ts',import.meta.url),{type:'module',name:'vitruvian-geometry'});
    } catch {
      resolve(null);
      return;
    }
    function close(){
      clearTimeout(limit);
      signal.removeEventListener('abort',abort);
      worker.terminate();
    }
    function abort(){close();reject(cancelled());}
    function unavailable(){close();resolve(null);}
    const limit=setTimeout(unavailable,15000);
    worker.onerror=event=>{event.preventDefault();unavailable();};
    worker.onmessageerror=unavailable;
    worker.onmessage=({data:result})=>{
      close();
      if(result instanceof ArrayBuffer)resolve(result);
      else reject(Error(result?.error||'Invalid mesh response'));
    };
    signal.addEventListener('abort',abort,{once:true});
    // Keep the packed input until successful start-up, so a failed module
    // request can be handled without fetching the layer a second time.
    try {worker.postMessage(data);} catch {unavailable();}
  });
}
