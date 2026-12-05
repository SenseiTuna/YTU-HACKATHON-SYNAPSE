// Run after npm run build. Exercise the deployed path and the same-origin iframe.
const { chromium } = require('playwright');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve('dist');
const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.webm':'video/webm','.png':'image/png','.woff2':'font/woff2'};
const server = createServer(async (req,res) => {
  const {pathname} = new URL(req.url,'http://localhost');
  if (pathname === '/host') { res.setHeader('content-type','text/html'); res.end('<iframe src="/v2/epilepsy.html?inline=1"></iframe>'); return; }
  const file = path.resolve(root,'.'+pathname.slice(3));
  if (!pathname.startsWith('/v2/') || !file.startsWith(root+path.sep)) { res.writeHead(404).end(); return; }
  try {
    const data = await readFile(file);
    res.writeHead(200,{'content-type':types[path.extname(file)] || 'application/octet-stream'}).end(data);
  } catch { res.writeHead(404).end(); }
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    const origin='http://127.0.0.1:'+server.address().port;
    browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']});
    const p=await browser.newPage();
    await p.goto(origin+'/host');
    const frame=p.frameLocator('iframe');
    await frame.locator('canvas').waitFor();
    await frame.getByRole('button',{name:'Oynat',exact:true}).click();
    await p.waitForFunction(()=>Number(document.querySelector('iframe').contentDocument.querySelector('#case-phase').value)>5);
    for(const name of ['karsilastirma.png','sessiz.webm']){
      assert((await p.request.get(origin+'/v2/evidence/epilepsy/'+name)).ok());
    }
    console.log('Built /v2/ iframe playback and both evidence URLs passed.');
  } finally { if(browser) await browser.close(); server.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
