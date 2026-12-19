// node --experimental-strip-types scripts/review-studies.mjs heart [aorta ...]
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { existsSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { practicals } from '../src/systems/practicals.ts';

const ids = process.argv.slice(2);
const studies = ids.length ? ids.map(id => practicals.find(s=>s.id===id)) : practicals;
assert.ok(studies.every(Boolean), 'Unknown region');
const out = '.qa/anatomy-review';
mkdirSync(out,{recursive:true});
const chrome = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
  ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const server = await createServer({server:{host:'127.0.0.1',port:0,open:false}, logLevel:'error'});
let browser;
try {
  await server.listen();
  const url = server.resolvedUrls.local[0];
  browser = await chromium.launch({executablePath:chrome,args:['--enable-unsafe-swiftshader']});
  const errors = [];
  for (const [size,width,height] of [['desktop',1440,900],['mobile',390,844]]) {
    const page = await browser.newPage({viewport:{width,height},locale:'tr-TR',hasTouch:size==='mobile'});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',msg=>{if (msg.type()==='error') errors.push(msg.text());});
    await page.goto(url+'#anatomi?study='+studies[0].id);
    for (const study of studies) {
      const target = page.locator('.pr-chooser select');
      if (await target.inputValue()!==study.id) await target.selectOption(study.id);
      await page.getByRole('heading',{name:study.title[0],exact:true}).waitFor();
      await page.locator('.pr-modes button:enabled').last().waitFor();
      await page.locator('.an-notice').waitFor({state:'hidden'});
      const capture = async suffix => {
        await page.evaluate(()=>document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))));
        await page.waitForTimeout(220); // label layout settles after the last orbit frame
        const path = out+'/'+study.id+'-'+size+'-'+suffix+'.png';
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' overflows');
        await page.screenshot({path});
        console.log(path);
      };
      await capture('region');
      await page.locator('.pr-structures .an-row button:first-child').first().click();
      assert.equal(await page.locator('.pr-latin').innerText(),study.items[0].latin);
      await page.evaluate(()=>window.scrollTo(0,0));
      await capture('detail');
    }
    await page.close();
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  await server.close();
}
