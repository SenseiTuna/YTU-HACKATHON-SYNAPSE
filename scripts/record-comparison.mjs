// Record a comparison using its own frame clock, regardless of GPU speed.
// Only the QA directory is written. Review the result before adding it to a model.
import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {existsSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const [id]=process.argv.slice(2);
assert.ok(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id||'') && existsSync('models/'+id+'/index.html'),
  'Usage: node scripts/record-comparison.mjs <model-id>');
assert.ok(process.argv.length===3,'Recordings use lossless RGB only');
const fps=24, width=1080, height=432;
const output=join('.qa','captures',id);
const clip=join(output,'silent.webm');
mkdirSync(output,{recursive:true});
const server=await createServer({
  configFile:false,root:process.cwd(),cacheDir:join(output,'cache'),
  define:{__VITRUVIAN_ENGLISH__:false},
  server:{watch:null,host:'127.0.0.1',port:0},logLevel:'error',
  optimizeDeps:{entries:['models/'+id+'/index.html'],include:['three','three/addons/utils/BufferGeometryUtils.js']},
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
  await page.locator('.viewer[data-t]').waitFor({timeout:25000}).catch(e=>{
    if(errors.length)throw Error(errors.join('\n'));
    throw e;
  });
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  assert.equal((await page.locator('body').innerText()).trim(),'','Visible labels in blind capture');
  const duration=await page.locator('#time').innerText();
  const match=duration.match(/\/\s*0:(\d+)$/);
  assert.ok(match,'Expected a comparison under one minute');
  const last=Number(match[1])*fps;
  assert.ok(last>0);
  const ffmpeg=process.env.FFMPEG_PATH||'ffmpeg';
  const original=join(output,'rendered.framehash'), decoded=join(output,'decoded.framehash');
  const frameHashes=file=>['-map','0:v:0','-pix_fmt','rgb24','-c:v','rawvideo','-threads','1','-f','framehash',file];
  const encoder=spawn(ffmpeg,[
    '-hide_banner','-loglevel','error','-y','-f','image2pipe','-c:v','png','-framerate',String(fps),'-i','pipe:0',
    '-map','0:v:0','-an','-map_metadata','-1','-c:v','libvpx-vp9','-b:v','0','-threads','3',
    '-g',String(fps*6),'-row-mt','1',
    '-speed','2','-lossless','1','-pix_fmt','gbrp','-colorspace','rgb','-color_range','pc',
    clip,...frameHashes(original),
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
  {
    // Compare every RGB frame in order after WebM decoding, including the end hold.
    const result=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-i',clip,...frameHashes(decoded)],
      {windowsHide:true,encoding:'utf8'});
    if(result.error)throw result.error;
    assert.equal(result.status,0,result.stderr);
    const hashes=file=>readFileSync(file,'utf8').split(/\r?\n/).filter(s=>/^\d+,/.test(s))
      .map(s=>s.split(',').at(-1).trim());
    const reference=hashes(original), playback=hashes(decoded);
    assert.equal(reference.length,last+fps);
    assert.equal(playback.length,reference.length);
    reference.forEach((h,i)=>assert.equal(playback[i],h,'RGB mismatch at frame '+i));
    console.log('Lossless RGB verified:',playback.length,'frames');
  }
  console.log(clip,statSync(clip).size,'bytes',last/fps+1,'seconds');
} finally {
  await browser?.close();
  await server.close();
}
