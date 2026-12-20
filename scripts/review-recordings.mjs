// Run on a completed web or full offline build. Check real browser playback
// and seeking through the last group of frames, including alternative views.
import { chromium } from '@playwright/test';
import { readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { preview } from 'vite';

const outDir=process.argv[2]||'dist';
const files=readdirSync(outDir,{recursive:true})
  .filter(file=>/\.(?:mp4|webm)$/i.test(file))
  .map(file=>file.replaceAll('\\','/')).sort();
assert.ok(files.length,'Build the site or full offline bundle before checking recordings');
const server=await preview({configFile:false,build:{outDir},logLevel:'error',
  preview:{host:'127.0.0.1',port:0}});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
  const page=await browser.newPage();
  await page.goto(server.resolvedUrls.local[0]+'model-notices.txt');
  let seconds=0;
  const failures=[];
  for(const file of files){
    const duration=await page.evaluate(async file=>{
      const clip=document.createElement('video');
      clip.muted=true;
      clip.playsInline=true;
      document.body.append(clip);
      let timer;
      try{
        const end=new Promise((resolve,reject)=>{
          timer=setTimeout(()=>reject(Error('Playback timed out: '+file)),15000);
          clip.onerror=()=>reject(Error(file+': '+clip.error?.message));
          clip.onended=()=>resolve(clip.duration);
          clip.onplaying=()=>{
            clip.onplaying=null;
            if(!clip.videoWidth || !clip.videoHeight || !Number.isFinite(clip.duration)){
              reject(Error('Invalid video: '+file));
              return;
            }
            clip.currentTime=Math.max(0,clip.duration-.2);
          };
          clip.src='./'+file;
          clip.play().catch(reject);
        });
        return await end;
      }finally{
        clearTimeout(timer);
        clip.pause();
        clip.removeAttribute('src');
        clip.load();
        clip.remove();
      }
    },file).catch(error=>{
      failures.push(file);
      console.error(file, error.message.slice(0,170));
      return 0;
    });
    if(!duration)continue;
    assert.ok(duration>0,file);
    seconds+=duration;
  }
  assert.deepEqual(failures,[],'A recording did not finish playback');
  console.log('Verified playback, seek and end event for '+files.length+' recordings ('+seconds.toFixed(1)+' seconds total).');
}finally{
  await browser?.close();
  await server.close();
}
