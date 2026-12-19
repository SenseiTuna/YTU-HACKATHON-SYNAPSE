import {expect, test} from '@playwright/test';

test.use({reducedMotion:'reduce'});
test('aortic stenosis uses a shared phase and a pickable deposit on the deformed leaflet',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('./#atlas/aortic');
  const f=page.frameLocator('.case-model-frame');
  const pair=f.locator('.model-pair');
  const slider=f.locator('#phase');
  const right=f.locator('[data-specimen="diseased"]');
  await expect(pair).toHaveAttribute('data-playing','false');
  await page.getByRole('button',{name:'Diyastol Dolum'}).click();
  await expect(slider).toHaveValue('0');
  await expect(page.locator('path.atlas-flow[data-narrow="true"]')).toHaveCount(0);
  await f.getByRole('button',{name:'Akım',exact:true}).click();
  await expect(pair).toHaveAttribute('data-view','2');
  await expect(f.locator('.valve-observation')).toContainText('iki kapak da kapanır');
  await slider.fill('500');
  await expect(page.locator('path.atlas-flow[data-narrow="true"]')).toHaveCount(1);
  await page.getByRole('button',{name:'Döngüyü oynat'}).click();
  await expect(pair).toHaveAttribute('data-playing','true');
  await f.locator('.play').click();
  await expect(page.getByRole('button',{name:'Döngüyü oynat'})).toBeVisible();
  const find=f.getByRole('button',{name:'Odağı bul'});
  await find.click();
  await f.getByRole('button',{name:'Yanıtı göster'}).click();
  const pin=right.locator('svg circle');
  await expect(pin).toBeVisible();
  const spot=await pin.boundingBox();
  const box=await right.locator('canvas').boundingBox();
  await find.click();
  await expect(pin).toHaveCount(0);
  await right.locator('canvas').click({position:{x:box!.width*.5,y:box!.height*.5}});
  await expect(f.locator('.valve-observation')).toHaveAttribute('data-finding','retry');
  await right.locator('canvas').click({position:{
    x:spot!.x+spot!.width/2-box!.x,y:spot!.y+spot!.height/2-box!.y,
  }});
  await expect(f.locator('.valve-observation')).toHaveAttribute('data-finding','correct');
  await expect(right.locator('svg')).toContainText('Kalsiyum birikimi');
  await expect(page.locator('.scanner iframe')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('normal anatomy opens inline, exposes the valve and returns to the case',async({page})=>{
  await page.goto('./#atlas/aortic');
  const toggle=page.locator('.case-reference-toggle');
  const panel=page.locator('.pr-inline');
  await toggle.click();
  await expect(panel.locator('.pr-latin')).toHaveText('Valva aortae');
  await expect(panel.locator('.an-notice')).toHaveCount(0);
  await expect(page.locator('.case-model-frame')).toHaveCount(0);
  await panel.getByRole('button',{name:'Üst dokuları kaldır'}).click();
  await expect(panel.locator('.an-presets [aria-pressed="true"]')).toHaveText('Üst');
  await panel.getByRole('button',{name:'Tek başına'}).click();
  await expect(panel.locator('.an-row[data-on="true"]')).toHaveCount(1);
  await panel.getByLabel('Kesit düzlemi').selectOption('sagittal');
  await expect(panel.getByRole('slider')).toBeVisible();
  await expect(page).toHaveURL(/#atlas\/aortic$/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
  await toggle.click();
  await expect(page.frameLocator('.case-model-frame').locator('.model-pair')).toBeVisible();
  await expect(panel).toHaveCount(0);
});

test('English cases use their own normal reference and no previous selection',async({page})=>{
  await page.goto('./en/#atlas/organ/kidneys/kidney-stone');
  const toggle=page.locator('.case-reference-toggle');
  await expect(toggle).toHaveText('Normal anatomy');
  await toggle.click();
  await expect(page.locator('.pr-latin')).toHaveText('Pelvis renalis');
  await expect(page.locator('.pr-inline .an-notice')).toHaveCount(0);
  await page.evaluate(()=>{location.hash='#atlas/organ/lungs/pneumonia'});
  await expect(page.locator('.pr-inline')).toHaveCount(0);
  await toggle.click();
  await expect(page.locator('.pr-latin')).toHaveText('Lobus inferior pulmonis dextri');
  await expect(page.locator('.pr-inline .an-notice')).toHaveCount(0);
  await expect(toggle).toHaveText('Disease model');
  await page.evaluate(()=>{location.hash='#atlas/aortic'});
  const f=page.frameLocator('.case-model-frame');
  await f.getByRole('button',{name:'Find the deposit'}).click();
  await f.getByRole('button',{name:'Show answer'}).click();
  await expect(f.locator('[data-specimen="diseased"] svg')).toContainText('Calcium deposit');
});
