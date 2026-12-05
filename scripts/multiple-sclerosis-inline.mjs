import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.woff2':'font/woff2', '.png':'image/png', '.mp4':'video/mp4'};
const server = createServer(async (req,res)=>{
  const pathname = new URL(req.url,'http://localhost').pathname;
  if (pathname === '/') {
    res.writeHead(200,{'Content-Type':'text/html'});
    res.end('<link rel="icon" href="data:,"><iframe style="width:100%;height:680px" src="/v2/models/multiple-sclerosis/index.html?inline=1"></iframe>');
    return;
  }
  const asset = resolve(root, '.' + pathname.slice(3));
  if (!pathname.startsWith('/v2/') || !asset.startsWith(resolve(root)+sep)) {
    res.writeHead(404).end(); return;
  }
  try {
    const body=await readFile(asset);
    res.writeHead(200,{'Content-Type':types[extname(asset)] || 'application/octet-stream'}).end(body);
  } catch {res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']});
  const page = await browser.newPage();
  const errors=[];
  page.on('console',msg=>{if(msg.type()==='error') errors.push(msg.text())});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url())});
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  for (const asset of ['comparison.png', 'silent.mp4']) {
    const assetUrl = new URL('v2/models/multiple-sclerosis/media/' + asset, page.url());
    const response = await page.request.get(assetUrl.href);
    assert.equal(response.status(), 200);
    assert((await response.body()).length > 0);
  }
  const frame=page.frameLocator('iframe');
  await frame.locator('canvas').nth(1).waitFor();
  assert.equal(await frame.locator('canvas').count(),2);
  assert.equal(await frame.locator('.heading').isVisible(),false);
  const mode=frame.getByRole('button',{name:'İletim bloğu',exact:true});
  await mode.click();
  assert.equal(await mode.getAttribute('aria-pressed'),'true');
  const slider=frame.getByRole('slider',{name:'Evre'});
  await slider.fill('7.9');
  await frame.getByRole('button',{name:'Oynat',exact:true}).click();
  await frame.getByRole('button',{name:'Oynat',exact:true}).waitFor();
  assert.equal(Number(await slider.inputValue()),8);
  await frame.getByRole('button',{name:'Yeniden başlat'}).click();
  assert.equal(Number(await slider.inputValue()),0);
  assert.equal(await frame.getByRole('button',{name:'Omurilik',exact:true}).getAttribute('aria-pressed'),'true');
  assert.deepEqual(errors,[]);
  console.log('PASS /v2/ inline iframe, 2 canvases, conduction block, phase 8, restart, zero console or resource errors.');
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
