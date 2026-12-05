import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

// Run in the repository root after package.mjs. Browser frames are deterministic.
const out = resolve('teslim/asthma');
const frames = resolve('.qa/air-frames');
await mkdir(frames, { recursive: true });
const url = pathToFileURL(resolve(out, 'model.html')).href;
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args: ['--enable-unsafe-swiftshader']});
const page = await browser.newPage({viewport:{width:1200,height:680}, reducedMotion:'reduce'});
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const settle = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
async function state(detail) {
  await page.evaluate(value => window.dispatchEvent(new CustomEvent('air-frame',{detail:value})), detail);
  await settle();
}
async function load(variant) {
  await page.goto(url+'?inline=1&capture='+variant);
  await page.locator('canvas').first().waitFor();
  await page.waitForTimeout(350);
  await state({attack:1,chronic:0,breath:1,context:0,particles:true});
  assert.equal(await page.locator('body').innerText(),'');
}
try {
  for(const [variant,name] of [['healthy','saglikli'],['diseased','atak'],['pair','karsilastirma']]){
    await load(variant);
    await page.screenshot({path:resolve(out,name+'.png')});
  }
  await state({particles:false});
  await page.screenshot({path:resolve(out,'parcaciksiz.png')});
  await state({view:'cross'});
  await page.screenshot({path:resolve(out,'enine-kesit.png')});
  // Overview, matched cut, isolated acute contraction, one shared breath, held expiration.
  const ramp=(i,start,end)=>Math.min(1,Math.max(0,(i-start)/(end-start)));
  for(let i=0;i<120;i++){
    await state({context:1-ramp(i,7,22),attack:ramp(i,26,42),chronic:0,
      breath:ramp(i,46,106),particles:i>=44,view:i>=25 && i<44?'cross':'long'});
    await page.screenshot({path:resolve(frames,String(i).padStart(3,'0')+'.jpg'),quality:94});
  }
  await page.setViewportSize({width:390,height:844});
  await load('pair');
  await page.screenshot({path:resolve(out,'telefon.png')});
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
