const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { pathToFileURL } = require('node:url');

const url = process.argv[2] || pathToFileURL(path.resolve(__dirname, '../../deliverables/gerd/model.html')).href;
const settle = page => page.evaluate(() => new Promise(resolve =>
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));

async function check(browser, mobile) {
  const viewport = mobile ? { width:390, height:844 } : { width:1360, height:860 };
  const page = await browser.newPage({ viewport, hasTouch: mobile, reducedMotion:'reduce' });
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  try {
    const entry = new URL(url);
    if (mobile) entry.searchParams.set('inline', '1');
    await page.goto(entry.href);
    const stage = page.locator('canvas');
    await stage.waitFor();
    const frame = page.locator('#case-phase');
    const button = name => page.getByRole('button', {name, exact:true});
    const image = async () => createHash('sha256').update(await stage.evaluate(canvas => canvas.toDataURL())).digest('hex');
    await settle(page);
    await page.waitForTimeout(300);
    assert.equal(await frame.inputValue(), '0');
    const start = await image();
    await button('Oynat').click();
    await page.waitForFunction(() => Number(document.querySelector('#case-phase').value)>10);
    await button('Duraklat').click();
    const paused = await frame.inputValue();
    await page.waitForTimeout(250);
    assert.equal(await frame.inputValue(), paused);
    await button('Oynat').click();
    await page.waitForFunction(() => document.querySelector('#case-phase').value==='1000', undefined, {timeout:45000});
    await settle(page);
    const end = await image();
    assert.notEqual(end, start);
    await page.waitForTimeout(300);
    assert.equal(await frame.inputValue(), '1000');
    assert.equal(await image(), end);
    await frame.fill('700'); await settle(page);
    const reflux = await image();
    await button('Sağlıklı').click(); await settle(page);
    assert.equal(await frame.inputValue(), '700');
    assert.notEqual(await image(), reflux);
    await button('Hastalıklı').click(); await settle(page);
    assert.equal(await image(), reflux);
    await button('Etiketler').click();
    assert(await page.locator('.pin span').isVisible());
    await button('Etiketler').click();
    await button('Mukoza').click(); await settle(page);
    assert.equal(await button('Mukoza').getAttribute('aria-pressed'), 'true');
    assert.notEqual(await image(), reflux);
    const lining = await image();
    assert.equal(await button('Erozyon örneği').getAttribute('aria-pressed'), 'false');
    await button('Erozyon örneği').click(); await settle(page);
    assert.notEqual(await image(), lining);
    await button('Erozyon örneği').click(); await settle(page);
    assert.equal(await image(), lining);
    await button('Çekim sırası').click(); await settle(page);
    assert.equal(await image(), reflux);
    await stage.scrollIntoViewIfNeeded();
    const box = await stage.boundingBox();
    const from = {x:box.x+box.width*.5, y:box.y+box.height*.5};
    if (mobile) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x+40,y:from.y+5}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await cdp.detach();
    } else {
      await page.mouse.move(from.x, from.y); await page.mouse.down();
      await page.mouse.move(from.x+40, from.y+5,{steps:5}); await page.mouse.up();
    }
    await settle(page);
    const rotated = await image();
    assert.notEqual(rotated, reflux);
    await page.mouse.move(from.x,from.y); await page.mouse.wheel(0,-120);
    await settle(page); assert.notEqual(await image(), rotated);
    await button('Kamerayı sıfırla').click(); await settle(page); assert.equal(await image(),reflux);
    await button('Başa sar').click(); await settle(page);
    assert.equal(await frame.inputValue(),'0'); assert.equal(await image(),start);
    await frame.focus(); await page.keyboard.press('ArrowRight'); assert.equal(await frame.inputValue(),'1');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(failures,[]);
    console.log(JSON.stringify({viewport, inline:mobile, playback:'endpoint held', restart:'pixel match', controls:'passed'}));
  } finally { await page.close(); }
}
(async () => {
  const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try { await Promise.all([check(browser,false),check(browser,true)]); }
  finally { await browser.close(); }
})().catch(error=>{console.error(error.message.slice(0,1000));process.exitCode=1;});
