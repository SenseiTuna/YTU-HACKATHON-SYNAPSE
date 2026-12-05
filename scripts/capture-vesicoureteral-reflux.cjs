// Run from the repository root after packaging the standalone model.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('node:http');
const { once } = require('node:events');
const { spawnSync } = require('node:child_process');

const scene = process.argv.includes('--upper') ? 'upper' : 'mild';
const artifactRoot = path.resolve('artifacts/vesicoureteral-reflux');
const out = path.join(artifactRoot, scene);
fs.mkdirSync(out, {recursive:true});
const scratch = path.resolve('.qa/vesicoureteral-reflux-acceptance',scene);
const frames = path.join(scratch, 'frames');
const html = fs.readFileSync(path.join(artifactRoot, 'model.html'));
fs.mkdirSync(frames, { recursive: true });
const dist = path.resolve('dist');
const servingBuild = process.argv.includes('--pages');
if (servingBuild) assert.ok(fs.existsSync(path.join(dist,'vesicoureteral-reflux.html')),'npm run build first');
const server = createServer((req, res) => {
  if (servingBuild && req.url.startsWith('/v2/')) {
    const file=path.resolve(dist, '.' + new URL(req.url,'http://localhost').pathname.slice(3));
    if (!file.startsWith(dist+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404); return res.end();
    }
    const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.svg':'image/svg+xml'};
    res.setHeader('Content-Type',types[path.extname(file)] || 'application/octet-stream');
    return fs.createReadStream(file).pipe(res);
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (req.url.startsWith('/v2/vesicoureteral-reflux.html')) return res.end(html);
  res.end('<style>body{margin:0}iframe{display:block;width:100%;height:100dvh;border:0}</style><iframe src="/v2/vesicoureteral-reflux.html?inline=1&scene=' + scene + '"></iframe>');
});
const settle = page => page.evaluate(() => new Promise(r =>
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));

async function checkControls(browser, base, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion:'reduce', hasTouch:width<600 });
  const errors=[];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(base);
  const app=page.frameLocator('iframe');
  const view=app.locator('canvas').first();
  await view.waitFor();
  const slider=app.getByRole('slider').first();
  const activeScene = app.getByRole('button',{name: scene === 'upper' ? 'Üst sisteme ulaşan' : 'Üreterle sınırlı', exact:true});
  const start=await slider.inputValue();
  await page.waitForTimeout(180);
  assert.equal(await slider.inputValue(),start);
  await app.getByRole('button',{name:'Duvar içi tünel',exact:true}).click();
  assert.equal(await slider.inputValue(),'400');
  const alternate = app.getByRole('button',{name:scene === 'upper' ? 'Üreterle sınırlı' : 'Üst sisteme ulaşan',exact:true});
  await alternate.click();
  assert.equal(await alternate.getAttribute('aria-pressed'),'true');
  await activeScene.click();
  assert.equal(await slider.inputValue(),start);
  const play = app.getByRole('button',{name:/oynat/i}).first();
  await play.click();
  await app.getByRole('button',{name:/duraklat/i}).waitFor();
  await page.waitForFunction(() => {
    const d=document.querySelector('iframe').contentDocument;
    const s=d.querySelector('input[type=range]');
    return Number(s.value) === Number(s.max);
  },null,{timeout:90000});
  await settle(page);
  const final=await view.screenshot();
  const entry = servingBuild ? 'pages' : 'standalone';
  await page.screenshot({path:path.join(scratch,entry+'-final-'+width+'.png'),fullPage:true});
  assert.equal(await activeScene.getAttribute('aria-pressed'),'true');
  const end=await slider.inputValue();
  await page.waitForTimeout(180);
  assert.equal(await slider.inputValue(),end);
  await app.getByRole('button',{name:/baştan|yeniden|sıfırla/i}).first().click();
  assert.ok(Number(await slider.inputValue()) < Number(end)*0.25);
  await settle(page);
  assert.ok(!final.equals(await view.screenshot()),'restart must return to initial scene');
  await slider.focus();
  await slider.press('End');
  assert.equal(await slider.inputValue(),end);
  await app.getByRole('button',{name:'Etiketler',exact:true}).click();
  assert.match(await app.locator('body').innerText(),/ureter|vesicae|urethra/i);
  await app.getByRole('button',{name:'Etiketler',exact:true}).click();
  await view.scrollIntoViewIfNeeded();
  const rect=await view.boundingBox();
  const beforeDrag=await view.screenshot();
  await page.mouse.move(rect.x+rect.width*.4,rect.y+rect.height*.4);
  await page.mouse.down();
  await page.mouse.move(rect.x+rect.width*.6,rect.y+rect.height*.48,{steps:6});
  await page.mouse.up();
  await settle(page);
  const rotated=await view.screenshot();
  assert.ok(!rotated.equals(beforeDrag),'rotation');
  await page.mouse.wheel(0,-120);
  await settle(page);
  assert.ok(!rotated.equals(await view.screenshot()),'zoom');
  assert.ok(await app.locator('body').evaluate(e=>e.scrollWidth <= e.ownerDocument.documentElement.clientWidth));
  assert.deepEqual(errors,[]);
  console.log('Reduced motion, playback to end, hold, restart and inline layout passed at',width,height);
  await page.close();
}

async function main() {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  const installed='C:/Program Files/Google/Chrome/Application/chrome.exe';
  const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || (fs.existsSync(installed)?installed:undefined),
    args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
  try {
    if(process.argv.includes('--controls')){
      for(const [w,h] of [[1440,900],[390,844]]) await checkControls(browser,base,w,h);
      return;
    }
    const page=await browser.newPage({viewport:{width:1280,height:720}, deviceScaleFactor:1});
    const errors=[]; page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+'/v2/vesicoureteral-reflux.html?capture=1&blind=1&scene='+scene);
    await page.waitForFunction(()=>typeof window.setModelShot==='function' && document.querySelector('canvas'));
    await settle(page);
    assert.equal((await page.locator('body').innerText()).trim(),'');
    for(let i=0;i<=144;i++){
      await page.evaluate(t=>window.setModelShot(t),i/144);
      await settle(page);
      await page.screenshot({path:path.join(frames,String(i).padStart(3,'0')+'.png')});
    }
    // Use one browser frame for both matched specimens during active voiding.
    fs.copyFileSync(path.join(frames,'121.png'),path.join(out,'karsilastirma.png'));
    fs.copyFileSync(path.join(frames,'072.png'),path.join(out,'tunel.png'));
    fs.copyFileSync(path.join(frames,'144.png'),path.join(out,'son.png'));
    assert.deepEqual(errors,[]);
    const encoder=spawnSync(process.env.PYTHON || 'python',[path.join(__dirname,'encode-vesicoureteral-reflux.py'),...process.argv.slice(2)],{stdio:'inherit'});
    assert.equal(encoder.status,0,'video encoding');
  } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
