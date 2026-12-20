// node scripts/measure-anatomy.mjs [dist | https://host/subpath/] [--body] [--json]
// Each route uses a new context, followed by a fresh navigation with browser caches
// intact but a new JS heap. Resource Timing reports completed requests up to the
// measurement. transferSize includes Chrome's header estimate and is zero on cache
// hits and on cross-origin resources without Timing-Allow-Origin.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const {positionals,values} = parseArgs({allowPositionals:true,options:{
  body:{type:'boolean'},json:{type:'boolean'},native:{type:'boolean'},help:{type:'boolean'},
  routes:{type:'string'},runs:{type:'string',default:'1'},
  latency:{type:'string',default:'120'},rate:{type:'string',default:'400000'},
}});
const routes={
  eye:'#anatomi?study=eye-female',
  coronary:'#anatomi?study=coronary-male',
  pelvis:'#atlas?sistem=female-reproductive',
  body:'#anatomi',
};
if(values.help) {
  console.log('node scripts/measure-anatomy.mjs [dist | https://host/subpath/] [--routes eye,coronary,pelvis] [--body] [--runs 1] [--native | --latency 120 --rate 400000] [--json]');
  console.log('Times in ms, rate in bytes/s. --body adds the default body view. --native disables throttling. --json includes individual requests.');
  console.log('first = earliest visible preview or model. boot = preview image. webgl = first model frame. ready = final draw for the chosen quality. full excludes reduced overviews.');
  process.exit(0);
}
const ids=new Set((values.routes??'eye,coronary,pelvis').split(','));
if(values.body)ids.add('body');
for(const id of ids)if(!Object.hasOwn(routes,id))throw Error('Unknown route: '+id);
const runs=Number(values.runs),rate=Number(values.rate),latency=Number(values.latency);
if(![runs,rate,latency].every(Number.isSafeInteger) || runs<1 || rate<1 || latency<0)throw Error('Invalid runs, rate or latency');
const target=positionals[0]??'dist';
const remote=/^https?:\/\//i.test(target);
if(!remote && !existsSync(join(target,'index.html')))throw Error('Missing build: '+target);
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
  ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync);

// Run before page scripts. The relief pass draws a 6-index screen quad even
// on an empty canvas. Count only real mesh submissions in a visible stage.
// A frame boundary after draw approximates presentation without GPU readback.
function observeFrames(){
  if(window!==top)return;
  const timings=window.anatomyTiming={};
  const visible=element=>{
    if(!element?.isConnected||!element.width||!element.height)return false;
    const rect=element.getBoundingClientRect();
    return rect.width>0 && rect.height>0 && rect.bottom>0 && rect.top<innerHeight &&
      rect.right>0 && rect.left<innerWidth && element.checkVisibility({opacityProperty:true,visibilityProperty:true});
  };
  if(PerformanceObserver.supportedEntryTypes.includes('element')){
    new PerformanceObserver(list=>{
      const image=list.getEntries().find(e=>e.identifier==='anatomy-preview' && e.renderTime>0 &&
        e.intersectionRect.width>0 && e.intersectionRect.height>0);
      if(image)timings.poster=Math.round(image.renderTime);
    }).observe({type:'element',buffered:true});
  }
  // Fallback for a canvas boot screen or a browser lacking Element Timing.
  const observer=new MutationObserver(()=>{
    const preview=document.querySelector('#anatomy-boot[data-drawn] :is(img,canvas)');
    if(!preview || (preview instanceof HTMLImageElement && !preview.naturalWidth))return;
    observer.disconnect();
    requestAnimationFrame(()=>{
      if(visible(preview))requestAnimationFrame(()=>{timings.boot=Math.round(performance.now());});
    });
  });
  observer.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-drawn']});
  const gl=WebGL2RenderingContext.prototype,draw=gl.drawElements;
  let scheduled=false;
  gl.drawElements=function(mode,count,type,offset){
    draw.call(this,mode,count,type,offset);
    if(scheduled || count<=6 || mode!==this.TRIANGLES)return;
    const canvas=this.canvas,stage=canvas.closest?.('.an-stage');
    if(!stage)return;
    const quality=stage.closest('.an-work')?.dataset.quality;
    // Legacy full-body builds signal completion by removing the loading notice.
    const ready=quality ? ['ready','full','overview'].includes(quality) : !stage.querySelector('.an-notice');
    if((!ready && timings.webgl) || !visible(canvas))return;
    scheduled=true;
    requestAnimationFrame(()=>{
      scheduled=false;
      if(!visible(canvas))return;
      const time=Math.round(performance.now());
      timings.webgl??=time;
      if(ready){
        timings.quality=quality==='overview'?'overview':'full';
        timings.ready=time;
        observer.disconnect();
        gl.drawElements=draw;
      }
    });
  };
}

async function measure(browser,root,id,run){
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
    deviceScaleFactor:1,locale:'tr-TR',reducedMotion:'reduce'});
  try{
    const page=await context.newPage();
    await page.addInitScript(observeFrames);
    const cdp=await context.newCDPSession(page);
    await cdp.send('Network.enable');
    if(!values.native)await cdp.send('Network.emulateNetworkConditions',{offline:false,latency,
      downloadThroughput:rate,uploadThroughput:100000});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname);});
    const url=new URL(root);
    url.hash=routes[id];
    const results=[];
    for(const visit of ['cold','repeat']){
      await page.goto(url.href,{waitUntil:'commit',timeout:60000});
      await page.waitForFunction(()=>window.anatomyTiming?.ready ||
        document.querySelector('.an-notice[role="alert"]'),null,{polling:100,timeout:id==='body'?240000:120000});
      const {timings,files}=await page.evaluate(()=>{
        const files=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
          .filter(e=>/^https?:/.test(e.name)).map(e=>({
            path:new URL(e.name).pathname,start:Math.round(e.startTime),end:Math.round(e.responseEnd),
            bytes:e.transferSize,encoded:e.encodedBodySize,source:e.initiatorType,
          }));
        return {timings:window.anatomyTiming,files};
      });
      if(!timings.ready || errors.length)throw Error(id+' '+visit+': '+(errors.join(', ')||'model unavailable'));
      const {webgl,ready,quality}=timings;
      const boot=timings.poster??timings.boot??null;
      const sum=pattern=>files.reduce((bytes,f)=>bytes+(pattern.test(f.path)?f.bytes:0),0);
      const row={run,id,visit,first:Math.min(boot??Infinity,webgl),boot,webgl,ready,quality,full:quality==='full'?ready:null,
        resources:files.length,network:files.filter(f=>f.bytes>0).length,
        bytes:sum(/./),modelBytes:sum(/\/anatomy\//),jsBytes:sum(/\.js$/)};
      if(values.json){
        row.bootSource=timings.poster?'element':boot?'frame':null;
        row.files=files;
      }
      results.push(row);
      if(visit==='cold')await page.goto('about:blank');
    }
    return results;
  }finally{await context.close();}
}

let server,browser;
try{
  if(!remote)server=await preview({configFile:false,build:{outDir:target},logLevel:'error',
    preview:{host:'127.0.0.1',port:0,headers:{'Cache-Control':'public, max-age=600'}}});
  const root=remote?target:server.resolvedUrls.local[0];
  browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader']});
  const settings={target,chrome:browser.version(),latency:values.native?null:latency,
    bytesPerSecond:values.native?null:rate,cache:remote?'origin':'max-age=600'};
  const rows=[];
  if(!values.json)console.log(settings);
  for(let run=1;run<=runs;run++)for(const id of ids){
    const pair=await measure(browser,root,id,run);
    if(!values.json)console.table(pair);
    rows.push(...pair);
  }
  if(values.json)console.log(JSON.stringify({settings,rows},null,2));
}finally{
  await browser?.close();
  await server?.close();
}
