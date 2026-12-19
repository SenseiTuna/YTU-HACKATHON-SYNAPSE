import { fetchBundle, readSpecimen } from './geometry.ts';

// Retain only validated, immutable study data. GPU buffers are disposed on view changes.
const maxBytes=4*1024*1024;
const recent=new Map<string,ArrayBuffer>();
export function rememberStudy(url:string,bytes:ArrayBuffer) {
  recent.delete(url);
  let total=bytes.byteLength;
  for (const data of recent.values()) total+=data.byteLength;
  for (const [key,data] of recent) {
    if (total<=maxBytes) break;
    total-=data.byteLength;
    recent.delete(key);
  }
  if (bytes.byteLength<=maxBytes) recent.set(url,bytes);
}
export function cachedStudy(url:string) {
  const data=recent.get(url);
  if (data) rememberStudy(url,data);
  return data;
}

export async function loadStudy(
  root:string, id:string, ids:string[], info:{size:number;quick:boolean}, signal:AbortSignal,
  show:(layers:ReturnType<typeof readSpecimen>,quality:'preview'|'ready')=>void, progress:(percent:number)=>void,
) {
  const url=root+'study/'+id+'.bin';
  const stored=cachedStudy(url);
  if (stored) {
    if(!signal.aborted) show(readSpecimen(stored,ids),'ready');
    return;
  }
  const quick=new AbortController();
  const cancel=()=>quick.abort();
  signal.addEventListener('abort',cancel,{once:true});
  if(info?.quick) {
    fetchBundle(root+'quick/'+id+'.bin',quick.signal).then(bytes=>{
      if(!quick.signal.aborted) show(readSpecimen(bytes,ids),'preview');
    }).catch(()=>{ /* The full specimen remains authoritative. */ });
  }
  let previous=0;
  try {
    const bytes=await fetchBundle(url,signal,n=>{
      const percent=Math.min(99,Math.floor(n*100/info.size));
      if (!signal.aborted && percent>previous) progress(previous=percent);
    });
    if(signal.aborted) return;
    const layers=readSpecimen(bytes,ids);
    show(layers,'ready');
    rememberStudy(url,bytes);
  } finally {
    cancel();
    signal.removeEventListener('abort',cancel);
  }
}
