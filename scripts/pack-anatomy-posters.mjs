// Run after a site build. Render the actual reference models, without quizzes or labels.
// These small stills are used only while the viewer is starting on a direct link.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { practicals } from '../src/systems/practicals.ts';

const output='public/anatomy/posters/';
mkdirSync(output,{recursive:true});
const server=await preview({build:{outDir:process.argv[2]||'dist'},preview:{host:'127.0.0.1',port:0},logLevel:'error'});
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
  ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:560,height:935},deviceScaleFactor:1,reducedMotion:'reduce'});
  await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      if(type==='webgl2')return get.call(this,type,{...args[0],preserveDrawingBuffer:true});
      return get.call(this,type,...args);
    };
  });
  const base=server.resolvedUrls.local[0]+'#anatomi?';
  const shots=practicals.map(s=>[s.id,'study='+s.id]);
  for(const body of ['male','female'])shots.push(['torso-'+body,'model='+body]);
  for(const [name,query] of shots){
    await page.goto(base+query);
    const study=query.startsWith('study');
    if(study) await page.locator('.pr-chooser select').evaluate((el,id)=>{
      if(el.value!==id)throw Error('Unexpected region');
    },name);
    await page.locator(study?'.pr-work[data-quality="ready"] canvas':'.an-menu').waitFor({state:'attached'});
    if(!study) {
      await page.locator('.an-switch button[aria-pressed="true"]').filter({hasText:query.endsWith('female')?'Kadın':'Erkek'}).waitFor({state:'attached'});
      await page.locator('.an-notice').waitFor({state:'hidden',timeout:60000});
      if(await page.locator('.an-detail-load').count()) {
        await page.locator('.an-detail-load').click();
        await page.locator('.an-work[data-quality="ready"]').waitFor({timeout:60000});
      }
    }
    const data=await page.locator('.an-stage canvas').evaluate(async el=>{
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const out=document.createElement('canvas');
      out.width=400;
      out.height=Math.round(out.width*el.height/el.width);
      const ctx=out.getContext('2d');
      ctx.imageSmoothingQuality='high';
      ctx.fillStyle='#081422';ctx.fillRect(0,0,out.width,out.height);
      ctx.drawImage(el,0,0,out.width,out.height);
      return out.toDataURL('image/webp',.78).split(',')[1];
    });
    const file=Buffer.from(data,'base64');
    if(file.length<500 || file.length>40000 || file.toString('ascii',8,12)!=='WEBP')throw Error('Invalid poster '+name);
    writeFileSync(output+name+'.webp',file);
    console.log(name,file.length);
  }
}finally{await browser.close();await server.close()}
