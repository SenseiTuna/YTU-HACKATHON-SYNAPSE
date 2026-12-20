// Exercise the packaged files over a local origin. Real external traffic is
// blocked. In hybrid mode two fixtures model explicit requests for extra data.
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { gunzipSync } from 'node:zlib';

const outDir=process.argv[2]||'dist-app';
assert.ok(existsSync(join(outDir,'index.html')) && existsSync(join(outDir,'en/index.html')),'Run npm run build:portable');
assert.ok(!existsSync(join(outDir,'en/anatomy')),'The app must use a single anatomy tree');
for(const sex of ['male','female']){
  const dir=join('anatomy',sex);
  const raw=readFileSync(join('public',dir,'index.json'));
  assert.ok(!existsSync(join(outDir,dir,'index.json')),'Duplicate app catalog');
  const data=readFileSync(join(outDir,dir,'catalog.bin'));
  assert.ok(data.length<raw.length && gunzipSync(data).equals(raw),'Catalog mismatch: '+sex);
}
for(const lang of ['','en']){
  const html=readFileSync(join(outDir,lang,'index.html'),'utf8');
  assert.ok(html.includes('/catalog.bin') && !html.includes('/index.json'),'Wrong catalog preload');
}
const {offline,remoteBase,recordings}=JSON.parse(readFileSync(join(outDir,'portable.json'),'utf8'));
const notices=readFileSync(join(outDir,'model-notices.txt'),'utf8');
for(const name of ['@react-three/fiber','models/type-2-diabetes','CC BY 4.0'])assert.ok(notices.includes(name),name);
for(const file of ['anatomy/credits.txt','bagimlilik-lisanslari.txt','JetBrains-Mono-LICENSE.txt','Space-Grotesk-LICENSE.txt'])
  assert.ok(statSync(join(outDir,file)).size>100,file);
const files=readdirSync(outDir,{recursive:true,withFileTypes:true}).filter(f=>f.isFile());
const size=files.reduce((sum,f)=>sum+statSync(join(f.parentPath,f.name)).size,0);
const videos=files.filter(f=>/\.(webm|mp4)$/i.test(f.name));
console.log(offline?'Offline':'Hybrid',size,'bytes,',videos.length,'recordings');
if(offline){
  assert.ok(videos.length>0 && recordings,'Missing recording inventory. Rebuild the offline bundle.');
  assert.equal(videos.length,Object.keys(recordings).length,'Incomplete or duplicate recordings');
  for(const file of videos){
    const path=join(file.parentPath,file.name);
    const key=relative(outDir,path).replaceAll('\\','/');
    assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),recordings[key],
      'Unexpected or modified recording: '+key);
  }
}else{
  assert.ok(size<=32e6,'Review hybrid bundle growth: '+size+' bytes');
  assert.equal(videos.length,0,'Unexpected local recording');
}
const layer='anatomy/female/cardiac.bin';
assert.equal(existsSync(join(outDir,layer)),offline);
const dir='.qa/portable';
mkdirSync(dir,{recursive:true});
const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:0},logLevel:'error'});
const root=server.resolvedUrls.local[0];
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
  ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
let browser;
try {
  browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({baseURL:root,viewport:{width:820,height:1180},deviceScaleFactor:2,
    hasTouch:true,isMobile:true,reducedMotion:'reduce',locale:'tr-TR',serviceWorkers:'block'});
  const session=await page.context().newCDPSession(page);
  const errors=[], models=new Set();
  let allowLayer=false, allowClip=false, layerRequests=0, clipRequests=0, failClip=!offline, corrupt=false;
  page.setDefaultTimeout(15000);
  await page.route('**/*',route=>{
    const url=route.request().url();
    if (url.startsWith(root) || /^(blob|data):/.test(url)) return route.continue();
    if(!offline && url.startsWith(remoteBase)) {
      const path=url.slice(remoteBase.length).split('?')[0];
      const headers={'Access-Control-Allow-Origin':'*'};
      if(allowLayer&&path===layer){
        layerRequests++;
        if(corrupt){
          const bytes=readFileSync(join('public',layer));
          bytes[10]^=1;
          return route.fulfill({body:bytes,contentType:'application/octet-stream',headers});
        }
        return route.fulfill({path:join('public',layer),contentType:'application/octet-stream',headers});
      }
      if(allowClip&&/^assets\/[^/]+\.webm$/.test(path)){
        clipRequests++;
        if(failClip)return route.fulfill({status:404,headers});
        return route.fulfill({path:'teslim/mitral/sessiz-onizleme.webm',contentType:'video/webm',headers});
      }
    }
    errors.push(new URL(url).origin);
    return route.abort();
  });
  page.on('response',r=>{
    if (r.status()>=400 && !(failClip && r.status()===404 && r.url().startsWith(remoteBase+'assets/')))
      errors.push([r.status(),r.url()]);
    const path=new URL(r.url()).pathname;
    if (path.endsWith('.bin')) models.add(path.slice(path.indexOf('/anatomy/')));
  });
  page.on('pageerror',err=>errors.push(err.message));
  const frame=async name=>{
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(230);
    await page.screenshot({path:dir+'/'+name+'.png',scale:'css'});
    const layout=await page.evaluate(()=>({
      width:innerWidth,content:document.documentElement.scrollWidth,
      height:innerHeight,stage:document.querySelector('.an-stage canvas')?.clientHeight,
    }));
    console.log(name,layout);
    assert.ok(layout.content<=layout.width+1 && layout.stage>130,name+' viewport');
    assert.equal(await page.locator('.an-notice').count(),0);
  };
  const canvas=page.locator('.an-stage canvas');
  async function gesture(pinch) {
    const {x,y,width,height}=await canvas.boundingBox();
    const cx=x+width*.45,cy=y+height*.49;
    const before=await canvas.screenshot({scale:'css'});
    for(let i=0;i<=7;i++) {
      const points=pinch ? [{x:cx-40-i*6,y:cy,id:1},{x:cx+40+i*6,y:cy,id:2}] : [{x:cx+i*12,y:cy+2*i,id:1}];
      await session.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:points});
      await page.waitForTimeout(28);
    }
    // Release at rest. When moves arrive in one burst Chromium can consume
    // the next tap, even on a page containing just a canvas and a button.
    await page.waitForTimeout(140);
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.waitForTimeout(240);
    assert.ok(!before.equals(await canvas.screenshot({scale:'css'})),pinch?'Pinch failed':'Rotation failed');
    assert.equal(await page.locator('.pr-panel .pr-latin').count(),0,'Gesture selected a structure');
    assert.equal(await page.evaluate(()=>visualViewport.scale),1,'Gesture zoomed the page');
  }
  await page.goto('./#anatomi?study=eye-female');
  await page.locator('.pr-modes button:last-child:enabled').waitFor();
  await frame('tablet-portrait');
  await page.getByRole('button',{name:'Saydam kornea'}).tap();
  assert.equal(await page.getByRole('button',{name:'Saydam kornea'}).getAttribute('aria-pressed'),'false');
  await page.getByRole('button',{name:'Saydam kornea'}).tap();
  await gesture(true);
  await gesture(false);
  await page.setViewportSize({width:1180,height:820});
  await frame('tablet-landscape');
  await page.locator('.pr-modes button:last-child').tap();
  await page.locator('.pr-step span').filter({hasText:'1 / 18'}).waitFor();
  assert.ok(models.has('/anatomy/study/eye-female.bin'));
  assert.ok([...models].every(path=>/^\/anatomy\/(quick|study)\/eye-female\.bin$/.test(path)));
  await page.goto('./#anatomi?compare=mitral');
  await page.locator('.hc-timeline input:enabled').waitFor();
  await page.getByRole('button',{name:'Gevşeme'}).tap();
  assert.equal(await page.locator('.hc-timeline input').inputValue(),'850');
  await frame('tablet-heart');
  await page.setViewportSize({width:820,height:1180});
  await frame('tablet-heart-portrait');
  // Exercise the local gzip decoder when the embedded engine lacks the streaming API.
  await page.addInitScript(()=>Object.defineProperty(window,'DecompressionStream',{value:undefined}));
  await page.setViewportSize({width:844,height:390});
  await page.goto('./en/#anatomi?study=knee');
  await page.getByRole('button',{name:'Test yourself'}).waitFor();
  await page.locator('.pr-modes button:last-child:enabled').waitFor();
  await frame('phone-landscape');
  await page.setViewportSize({width:390,height:844});
  await frame('phone-portrait');
  assert.deepEqual(errors,[],'Study regions should work with the network blocked');
  allowLayer=true;
  await page.goto('./en/#anatomi?model=female&layers=cardiac');
  await page.locator('.an-row[data-on="true"]').first().waitFor({state:'attached'});
  await page.locator('.an-notice').waitFor({state:'hidden'});
  await frame('phone-heart');
  assert.equal(layerRequests,offline?0:1);
  allowLayer=false;
  if(!offline){
    await page.reload();
    await page.locator('.an-row[data-on="true"]').first().waitFor({state:'attached'});
    await page.locator('.an-notice').waitFor({state:'hidden'});
    assert.deepEqual(errors,[],'The verified layer should reopen without connectivity');
    if(!await page.locator('.an-menu').isVisible())await page.locator('.an-open').tap();
    const clear=page.getByRole('button',{name:/Clear downloaded layers/});
    await clear.tap();
    await clear.waitFor({state:'detached'});
    allowLayer=true;
    corrupt=true;
    await page.reload();
    await page.locator('.an-work[data-quality="failed"]').waitFor();
    assert.equal(layerRequests,2,'Cleared layer must be downloaded again');
    corrupt=false;
    await page.getByRole('button',{name:'Try again'}).tap();
    await page.locator('.an-work[data-quality="ready"]').waitFor();
    assert.equal(layerRequests,3,'Invalid bytes must not enter the cache');
    allowLayer=false;
  }
  await page.goto('./en/#atlas/mitral');
  await page.locator('.case-reference-toggle').tap();
  await page.locator('.pr-inline .pr-latin').filter({hasText:'Valva mitralis'}).waitFor();
  assert.deepEqual(errors,[],'The interactive view should not start a video download');
  allowClip=true;
  await page.locator('.case-tools button').last().tap();
  if(!offline){
    const retry=page.locator('.case-video-error button').first();
    await retry.waitFor();
    assert.ok(clipRequests>0,'A failed request should present a retry');
    failClip=false;
    await retry.tap();
  }
  await page.waitForFunction(()=>document.querySelector('.case-model-video')?.readyState>=1);
  assert.ok((await page.locator('.case-model-video').evaluate(v=>v.currentSrc)).startsWith((offline?root:remoteBase)+'assets/'));
  assert.equal(clipRequests>0,!offline);
  assert.ok(models.has('/anatomy/study/knee.bin') && models.has('/anatomy/female/cardiac.bin'));
  if(offline){
    // Exercise a large real layer. Distinguish a result posted by a worker
    // from a silent main-thread fallback. Then emulate a restrictive WebView.
    await page.addInitScript(()=>{
      window.geometryMessages=[];
      const NativeWorker=window.Worker;
      window.Worker=class extends NativeWorker {
        constructor(url,opts){
          if(opts?.name==='vitruvian-geometry' && location.search==='?no-worker'){
            window.geometryMessages.push('blocked');
            throw new DOMException('Workers disabled','SecurityError');
          }
          super(url,opts);
          if(opts?.name==='vitruvian-geometry'){
            this.addEventListener('message',e=>window.geometryMessages.push(e.data?.byteLength||0));
          }
        }
      };
    });
    for(const blocked of [false,true]){
      await page.goto('./'+(blocked?'?no-worker':'?worker')+'#anatomi?model=male&layers=muscular');
      await page.locator('.an-row[data-system="muscular"][data-on="true"]').waitFor({state:'attached'});
      await page.locator('.an-work:not([data-quality="loading"])').waitFor();
      const detail=page.locator('.an-detail-load');
      if(await detail.isVisible())await detail.tap();
      await page.locator('.an-work[data-quality="ready"]').waitFor({timeout:30000});
      const messages=await page.evaluate(()=>window.geometryMessages);
      if(blocked)assert.deepEqual(messages,['blocked']);
      else assert.ok(messages.some(n=>n>1024*1024),'Large layer should decode off the UI thread');
      await frame(blocked?'muscle-without-worker':'muscle-worker');
      console.log('Layer decode',messages);
    }
    // Locale-specific HTML can now share a whole comparison with the other
    // language. Check its actual controls and navigation with the network off.
    for(const lang of ['tr','en']) {
      for(const id of ['age-related-cataract','acute-otitis-media','posterior-canal-bppv',
        'gestational-diabetes','neonatal-jaundice','depressive-episode',
        'panic-disorder','invasive-breast-carcinoma','colorectal-adenocarcinoma',
        'seasonal-influenza','viral-gastroenteritis']) {
        await page.goto('./'+(lang==='en'?'en/':'')+'models/'+id+'/index.html?inline=1');
        await page.locator('.viewer[data-t]').waitFor();
        assert.equal(await page.locator('html').getAttribute('lang'),lang);
        await page.locator('#phases button').last().tap();
        assert.ok(Number(await page.locator('#timeline').inputValue())>600,id+' final phase');
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id+' width');
      }
    }
  }
  assert.deepEqual(errors,[]);
  console.log('Verified '+(offline?'offline media':'on-demand video and layer requests with local fixtures')+
    ', touch gestures, one anatomy tree, both languages and the fallback decoder.');
} finally {
  await browser?.close();
  await server.close();
}
