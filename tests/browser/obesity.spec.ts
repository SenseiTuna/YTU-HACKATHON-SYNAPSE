import {test, expect} from '@playwright/test';
import {checkInlinePlayback} from './inlinePlayback';

checkInlinePlayback('obesity','adipose',false);

test('adipose specimen selection uses the correct half of the canvas and preserves the sample', async ({page,isMobile})=>{
  test.setTimeout(70_000);
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto((isMobile?'./en/':'./')+'models/obesity/index.html');
  const scene=page.locator('.viewer');
  const input=page.locator('#timeline');
  await expect(scene).toHaveAttribute('data-t','0');
  if(isMobile)await page.locator('#plate').tap();
  else await page.locator('#plate').click();
  await expect(scene).toHaveAttribute('data-focus','subcutaneous');
  for(let n=0;n<7;n++)await page.locator('#plate').press('+');
  for(let n=0;n<15;n++)await page.locator('#plate').press('ArrowDown');
  for(let n=0;n<10;n++)await page.locator('#plate').press('-');
  await expect(page.locator('.marker:visible')).toHaveCount(2);
  await page.locator('#reset').click();
  for (const i of [0,1]) {
    const mark=page.locator('.marker').nth(i);
    const rect=await mark.boundingBox();
    if(!rect)throw Error('Missing sampling point');
    const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
    if(isMobile)await page.touchscreen.tap(x,y);
    else await page.mouse.click(x,y);
    await expect(page.locator('#depot')).toHaveValue('subcutaneous');
    await page.locator('#depot').selectOption('auto');
  }
  for(const depot of ['visceral','omentum','subcutaneous']) {
    await page.locator('#depot').selectOption(depot);
    await page.locator('#phases button').nth(2).click();
    await expect(scene).toHaveAttribute('data-focus',depot);
    await page.locator('#phases button').last().click();
    await expect(scene).toHaveAttribute('data-focus','growth');
    await expect(page.locator('#depot')).toHaveValue(depot);
  }
  await page.locator('#view').selectOption('ref');
  await expect(page.locator('.pane:visible')).toHaveCount(1);
  await page.locator('#view').selectOption('pair');
  await page.locator('#labels').uncheck();
  await expect(page.locator('#margin')).toBeHidden();
  await page.locator('#color').uncheck();
  await page.locator('#in').click();
  await page.locator('#plate').press('ArrowDown');
  await page.locator('#reset').click();
  await expect(input).toHaveValue('670');
  await page.locator('#energy summary').click();
  const brain=page.locator('#brain');
  await expect(brain).toBeVisible();
  expect(await brain.evaluate((el:HTMLAnchorElement)=>el.href)).toContain('#anatomi?model=male&part=FMA62008&solo=1');
  const [anatomy]=await Promise.all([page.waitForEvent('popup'),brain.click()]);
  await expect(anatomy.locator('.an-details .an-code')).toHaveText('FMA62008',{timeout:15_000});
  await anatomy.close();
  await page.locator('.contexts button').last().click();
  await expect(brain).toBeHidden();
  await page.locator('#lang').click();
  await expect(page.locator('html')).toHaveAttribute('lang',isMobile?'tr':'en');
  await page.locator('#restart').click();
  await expect(input).toHaveValue('0');
  for(const i of [0,1,2,3]){
    await page.locator('#phases button').nth(i).click();
    const start=Number(await input.inputValue());
    const play=page.locator('#play');
    await play.click();
    await expect.poll(async()=>Number(await input.inputValue())).toBeGreaterThan(start);
    await play.click();
    const paused=await input.inputValue();
    await page.waitForTimeout(150);
    await expect(input).toHaveValue(paused);
  }
  expect(await page.evaluate(()=>document.body.scrollWidth<=innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
