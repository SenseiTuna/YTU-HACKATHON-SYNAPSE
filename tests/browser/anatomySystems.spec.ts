import { expect, test, type Page } from '@playwright/test';

async function ready(page: Page) {
  await expect(page.locator('.an-stage canvas')).toBeVisible({ timeout: 20000 });
  await expect(page.locator('.an-notice')).toHaveCount(0,{timeout: 30000});
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
}
async function menu(page: Page) {
  await expect(page.locator('.an-menu')).toBeAttached();
  if (!await page.locator('.an-menu').isVisible()) await page.locator('.an-open').click();
}

test('select a real mesh, search the heart, and open its atlas case', async ({ page }) => {
  test.setTimeout(100_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('./');
  await page.locator('.welcome-header [href="#anatomi"]').click();
  await ready(page);
  const canvas = page.locator('.an-stage canvas');
  const frame = (await canvas.boundingBox())!;
  const center = {x: frame.width/2, y: frame.height/2};
  await canvas.click({ position: center });
  await expect(page.locator('.an-details h2')).toBeVisible();
  await page.locator('.an-details .an-close').click();
  await page.getByRole('button',{name:'İç organlar',exact:true}).click();
  await ready(page);
  await menu(page);
  await page.getByRole('searchbox').fill('kalp');
  await page.locator('.an-result').first().click();
  await ready(page);
  await expect(page.locator('.an-details h2')).toHaveText('Kalp');
  await expect(page).toHaveURL(/part=FMA7088.*solo=1/);
  const before = await canvas.screenshot();
  await page.getByRole('button',{name:'Yakınlaştır',exact:true}).click();
  await ready(page);
  expect(before.equals(await canvas.screenshot())).toBe(false);
  await page.locator('.an-focus').click();
  await ready(page);
  await expect(page).not.toHaveURL(/solo=1/);
  await page.locator('.an-related summary').click();
  await page.locator('.an-related a[href="#atlas/aortic"]').click();
  await expect(page).toHaveURL(/#atlas\/aortic$/);
  await expect(page.locator('.case-model-frame, .case-model-video').first()).toBeVisible({timeout:15000});
  await page.goBack();
  await ready(page);
  await expect(page.locator('.an-details h2')).toHaveText('Kalp');
  expect(errors).toEqual([]);
});

test('every source layer renders, including the female supplements', async ({page}) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', e=>errors.push(e.message));
  page.on('console', m=>{if(m.type()==='error') errors.push(m.text());});
  await page.goto('./#anatomi');
  for (const sex of [0,1]) {
    await menu(page);
    if (sex) await page.locator('.an-switch button').nth(1).click();
    const rows = page.locator('.an-row');
    await expect(rows).toHaveCount(sex ? 18 : 15);
    await ready(page);
    for (const row of await rows.all()) {
      await menu(page);
      await row.locator('button').first().click();
      await ready(page);
      await expect(page.locator('.an-row[data-on="true"]')).toHaveCount(1);
      await expect(row).toHaveAttribute('data-on','true');
      // Exclude the toolbar and count pixels brighter than the dark stage in the actual render.
      const canvas = page.locator('.an-stage canvas');
      const section = await row.getAttribute('data-system');
      const sample = await canvas.screenshot();
      const painted = await page.evaluate(async png=>{
        const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,'+png)).blob());
        const ctx = new OffscreenCanvas(260,180).getContext('2d')!;
        ctx.drawImage(bitmap,0,0,260,180);
        const pixels = ctx.getImageData(52,24,156,132).data;
        let visible = 0;
        for(let i=0;i<pixels.length;i+=4) if(Math.max(pixels[i],pixels[i+1],pixels[i+2])>85) visible++;
        bitmap.close();
        return visible;
      }, sample.toString('base64'));
      expect(painted,section!).toBeGreaterThan(5);
    }
    await menu(page);
    await rows.first().locator('.an-eye').click();
    await expect(page.locator('.an-row[data-on="true"]')).toHaveCount(2);
    await page.locator('.an-presets button').first().click();
  }
  await menu(page);
  await page.getByRole('searchbox').fill('rahim');
  await page.locator('.an-result').first().click();
  await ready(page);
  await expect(page.locator('.an-atlas')).toHaveAttribute('href','#atlas/organ/uterus');
  await page.reload();
  await ready(page);
  await expect(page.locator('.an-details h2')).toHaveText('Rahim');
  expect(errors).toEqual([]);
});

test('English, light theme and retry keep the chosen reference',async ({page})=>{
  const errors:string[] = [];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/female/cardiac.bin',route=>route.abort(),{times:1});
  await page.goto('./en/#anatomi?model=female&layers=cardiac');
  await expect(page.getByRole('alert')).toBeVisible({timeout:15000});
  await page.getByRole('button',{name:'Try again'}).click();
  await ready(page);
  await page.getByRole('button',{name:'Light theme'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await menu(page);
  await page.getByRole('searchbox').fill('brain');
  await page.locator('.an-result').first().click();
  await ready(page);
  await expect(page.locator('.an-details h2')).toHaveText('Brain');
  await expect(page.locator('.an-atlas')).toHaveAttribute('href','#atlas/organ/brain');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  expect(errors).toEqual([]);
});
