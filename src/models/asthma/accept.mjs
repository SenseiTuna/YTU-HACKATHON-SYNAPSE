import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium } from 'playwright';

// Test the actual production module at the Pages mount, in a same-origin iframe.
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args:['--enable-unsafe-swiftshader'] });
try {
  for (const width of [1280,390]) {
    const page = await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror', e=>errors.push(e.message));
    await page.route('https://preview.test/**',async route=>{
      const path = new URL(route.request().url()).pathname;
      if(path==='/v2/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width"><style>*{margin:0}iframe{display:block;border:0;width:100%;height:100vh}</style><iframe src="./asthma.html?inline=1"></iframe>'});
      assert.ok(path.startsWith('/v2/'),path);
      const body=await readFile(resolve('dist',decodeURIComponent(path.slice(4))));
      const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml'};
      await route.fulfill({body,contentType:mime[extname(path)]||'application/octet-stream'});
    });
    await page.goto('https://preview.test/v2/');
    const frame=page.frameLocator('iframe');
    const btn=n=>frame.getByRole('button',{name:n,exact:true});
    await btn('Trakeada göster').click();
    await btn('Bronş kesitine geç').click();
    await btn('Etiketler').click();await btn('Etiketler').click();
    await btn('Enine kesit').click();await btn('Parçacıklar').click();await btn('Parçacıklar').click();
    await btn('Yandan kesit').click();
    await btn('Nefes sonu').click();
    const time=frame.getByRole('slider',{name:'Nefes evresi',exact:true});
    assert.equal(Number(await time.inputValue()),Number(await time.getAttribute('max')));
    await btn('Yeniden başlat').click();
    assert.equal(Number(await time.inputValue()),Number(await time.getAttribute('min')));
    await btn('Oynat').click();
    const end=Date.now()+15000;
    while(Number(await time.inputValue())<Number(await time.getAttribute('max')) && Date.now()<end)await page.waitForTimeout(150);
    assert.equal(Number(await time.inputValue()),Number(await time.getAttribute('max')));
    await page.waitForTimeout(300);
    assert.equal(Number(await time.inputValue()),Number(await time.getAttribute('max')));
    await btn('Yeniden başlat').click();
    await btn('Sola döndür').click();await btn('Yakınlaştır').click();await btn('Kamerayı sıfırla').click();
    await btn('Atağı oynat').click();
    const attack=frame.getByRole('slider',{name:'Atak',exact:true});
    const chronic=frame.getByRole('slider',{name:'Uzun süreli değişim',exact:true});
    const fixed=await chronic.inputValue();
    await page.waitForTimeout(3100);
    assert.equal(Number(await attack.inputValue()),Number(await attack.getAttribute('max')));
    assert.equal(await chronic.inputValue(),fixed);
    assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    console.log(width+'px /v2/ inline: layers, phase selection, held end and restart passed');
    await page.close();
  }
} finally {await browser.close();}
