// Run from the worktree root after building the portable entry.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const out = path.resolve('deliverables/polycystic-kidney');
const frames = path.resolve('.qa/polycystic-kidney-frames');
const url = pathToFileURL(path.join(out,'model.html')).href;
async function settle(page) {
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
}
async function seek(page, n) {
  await page.locator('#case-phase').evaluate((input, value) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input, String(value));
    input.dispatchEvent(new Event('input',{bubbles:true}));
  },n);
  await settle(page);
}
async function main() {
  await fs.mkdir(frames,{recursive:true});
  const browser = await chromium.launch({ executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE, args:['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({viewport:{width:820,height:640},reducedMotion:'reduce'});
    const errors = [];
    p.on('pageerror', e=>errors.push(e.message));
    for (const sample of ['healthy','diseased']) {
      await p.goto(url+'?bare&frame=0&sample='+sample);
      await p.locator('canvas').waitFor();
      await settle(p);
      assert.equal((await p.locator('body').innerText()).trim(),'');
      if (sample==='diseased') {
        for(let i=0;i<168;i++){
          await seek(p,Math.round(i*1000/167));
          await p.screenshot({type:'jpeg',quality:92,path:path.join(frames,String(i).padStart(3,'0')+'.jpg')});
        }
      }
      for(const [time,name] of [[60,'kontur'],[410,'erken'],[745,'ileri']]){
        await seek(p,time);
        await p.screenshot({path:path.join(out,sample+'-'+name+'.png')});
      }
    }
    assert.deepEqual(errors,[]);
    console.log('Two matched views, 168 label-free frames, zero page errors.');
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1});
