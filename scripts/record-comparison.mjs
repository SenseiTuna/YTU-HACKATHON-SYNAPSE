// Record a comparison using its own frame clock, regardless of GPU speed.
// Only the QA directory is written. Review the result before adding it to a model.
import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {existsSync,mkdirSync,statSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const [id,quality='36']=process.argv.slice(2);
assert.ok(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id||'') && existsSync('models/'+id+'/index.html'),
  'Usage: node scripts/record-comparison.mjs <model-id> [VP9 CRF]');
assert.match(quality,/^[1-5][0-9]$/);
const fps=18, width=1080, height=432;
const output=join('.qa','captures',id);
const clip=join(output,'silent.webm');
mkdirSync(output,{recursive:true});
const server=await createServer({
  configFile:false,root:process.cwd(),cacheDir:join(output,'cache'),
  define:{__VITRUVIAN_ENGLISH__:false},
  server:{watch:null,host:'127.0.0.1',port:0},logLevel:'error',
  optimizeDeps:{entries:['models/'+id+'/index.html'],include:['three']},
});
let browser;
try {
  await server.listen();
  browser=await chromium.launch({
    executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    args:['--enable-unsafe-swiftshader'],
  });
  const errors=[];
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
  await page.goto(server.resolvedUrls.local[0]+'models/'+id+'/index.html?blind=1');
  await page.locator('.viewer[data-t]').waitFor({timeout:15000});
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  assert.equal((await page.locator('body').innerText()).trim(),'','Visible labels in blind capture');
  const duration=await page.locator('#time').innerText();
  const match=duration.match(/\/\s*0:(\d+)$/);
  assert.ok(match,'Expected a comparison under one minute');
  const last=Number(match[1])*fps;
  assert.ok(last>0);
  const encoder=spawn(process.env.FFMPEG_PATH||'ffmpeg',[
    '-hide_banner','-loglevel','error','-y','-f','image2pipe','-c:v','png','-framerate',String(fps),'-i','pipe:0',
    '-an','-map_metadata','-1','-c:v','libvpx-vp9','-b:v','0','-crf',quality,'-threads','3',
    '-g',String(fps*6),'-row-mt','1','-speed','2','-pix_fmt','yuv420p','-color_range','tv',clip,
  ],{windowsHide:true,stdio:['pipe','ignore','inherit']});
  await once(encoder,'spawn');
  const finished=once(encoder,'close');
  let failure;
  encoder.stdin.on('error',error=>{failure=error});
  const samples=new Set([0,.1,.175,.27,.34,.42,.5,.58,.66,.76,.835,.9,1].map(t=>Math.round(t*last)));
  let first,final;
  try {
    for(let i=0;i<=last;i++){
      const png=await page.evaluate(({t,width,height})=>{
        window.dispatchEvent(new CustomEvent('vitruvian-frame',{detail:{t}}));
        if(Number(document.querySelector('.viewer').dataset.t)!==t)throw Error('Frame clock mismatch');
        const c=document.getElementById('plate');
        if(c.width!==width||c.height!==height)throw Error('Unexpected canvas size');
        const out=document.createElement('canvas');
        out.width=width;
        out.height=height;
        const g=out.getContext('2d');
        g.fillStyle=getComputedStyle(c).getPropertyValue('--bg');
        g.fillRect(0,0,width,height);
        g.drawImage(c,0,0);
        return out.toDataURL('image/png').split(',')[1];
      },{t:i/last,width,height});
      const bytes=Buffer.from(png,'base64');
      if(i===0)first=bytes;
      if(i===last)final=bytes;
      if(samples.has(i)){
        writeFileSync(join(output,'frame-'+i+'.png'),bytes);
        console.log(id,i,'/',last);
      }
      // Hold the actual last simulation frame for one second.
      for(let j=0;j<(i===last?fps:1);j++){
        if(failure||encoder.exitCode!==null)throw failure||Error('Encoder stopped early');
        if(!encoder.stdin.write(bytes))await once(encoder.stdin,'drain');
      }
    }
  } finally {
    encoder.stdin.end();
    assert.equal((await finished)[0],0);
  }
  assert.ifError(failure);
  assert.deepEqual(errors,[]);
  assert.ok(!first.equals(final),'The final state did not change');
  console.log(clip,statSync(clip).size,'bytes',last/fps+1,'seconds');
} finally {
  await browser?.close();
  await server.close();
}
