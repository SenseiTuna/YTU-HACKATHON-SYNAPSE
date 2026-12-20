import {expect,test} from '@playwright/test';
import {checkInlinePlayback} from './inlinePlayback';

const id='hashimoto-hypothyroidism';
checkInlinePlayback(id,'thyroid',false);

test('thyroid sampling, hormone response and pituitary link remain accessible',async ({page,isMobile})=>{
  test.setTimeout(80_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto((isMobile?'./en/':'./')+'models/'+id+'/index.html');
  const scene=page.locator('.viewer');
  const slider=page.locator('#timeline');
  await expect(scene).toHaveAttribute('data-t','0');
  const canvas=page.locator('#plate');
  if(isMobile)await canvas.tap();
  else await canvas.click();
  await expect(scene).toHaveAttribute('data-focus','colloid');
  for(const structure of ['thyroid','colloid','epithelium','lymphocytes','loss','feedback']){
    await page.locator('#structure').selectOption(structure);
    await expect(scene).toHaveAttribute('data-focus',structure);
    await expect(page.locator('#anatomy')).not.toBeEmpty();
  }
  await expect(slider).toHaveValue('1000');
  const captions=page.locator('.pane .scale');
  await expect(captions.first()).toContainText(/normal/i);
  await expect(captions.last()).toContainText(isMobile?'High TSH, low FT4':'TSH yüksek, sT4 düşük');
  for(const tag of await captions.all()) {
    await expect(tag).toBeVisible();
    const text=await tag.boundingBox(),tools=await page.locator('#tools').boundingBox();
    if(!text||!tools)throw Error('Missing control bounds');
    expect(text.y+text.height).toBeLessThanOrEqual(tools.y+1);
  }
  await page.locator('#view').selectOption('ref');
  await expect(page.locator('.pane:visible')).toHaveCount(1);
  await page.locator('#view').selectOption('case');
  await expect(page.locator('.pane:visible .scale')).toContainText(/TSH/);
  await page.locator('#view').selectOption('pair');
  await page.locator('#labels').uncheck();
  await page.locator('#color').uncheck();
  await expect(page.locator('#margin')).toBeHidden();
  await page.locator('#in').click();
  await canvas.press('ArrowDown');
  await canvas.press('ArrowLeft');
  await page.locator('#reset').click();
  await expect(slider).toHaveValue('1000');
  await page.locator('#energy summary').click();
  const [popup]=await Promise.all([page.waitForEvent('popup'),page.locator('#brain').click()]);
  await expect(popup.locator('.an-details h2')).toContainText(/pituitary|hipofiz/i,{timeout:18000});
  await popup.close();
  await page.locator('#lang').click();
  await expect(page.locator('html')).toHaveAttribute('lang',isMobile?'tr':'en');
  await page.locator('#restart').click();
  await expect(slider).toHaveValue('0');
  for(const phase of await page.locator('#phases button').all()) {
    await phase.click();
    const start=Number(await slider.inputValue());
    await page.locator('#play').click();
    await expect.poll(async()=>Number(await slider.inputValue())).toBeGreaterThan(start);
    await page.locator('#play').click();
    const stopped=await slider.inputValue();
    await page.waitForTimeout(150);
    await expect(slider).toHaveValue(stopped);
  }
  expect(await page.evaluate(()=>document.body.scrollWidth<=innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
