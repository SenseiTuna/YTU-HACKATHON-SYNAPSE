import { restorePortableMesh } from './meshStreams.ts';

// One large, local layer per worker. Only the restored buffer travels back.
self.onmessage=async ({data}:MessageEvent<ArrayBuffer>)=>{
  try {
    const result=await restorePortableMesh(data);
    if(result===data)throw Error('Unsupported packed layer');
    self.postMessage(result,{transfer:[result]});
  } catch(error) {
    self.postMessage({error:error instanceof Error?error.message:'Invalid layer'});
  }
};
