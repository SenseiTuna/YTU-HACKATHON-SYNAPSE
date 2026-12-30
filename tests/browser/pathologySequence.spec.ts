import { expect, test } from '@playwright/test';
import { findCaseScene } from '../../src/v2/scenePresets.ts';
import { pathologyCases } from '../../src/systems/pathology/cases.ts';

test.use({reducedMotion:'reduce'});
const cases=Object.keys(pathologyCases).filter(id=>pathologyCases[id].kind==='location');

test('each former location opens a mechanism and can return to atlas geometry',async({page})=>{
  test.setTimeout(120000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  const view=page.locator('.vt-sequence');
  const slider=view.locator('.vt-transport input');
  expect(cases).toHaveLength(10);
  for(const id of cases){
    const url=findCaseScene(id)!.href+'&atlas3d=1';
    await page.goto('./'+url,{waitUntil:'domcontentloaded'});
    await expect(view).toHaveAttribute('data-case',id);
    await expect(view).toHaveAttribute('data-state','ready',{timeout:15000});
    await expect(slider).toHaveValue('0');
    await view.locator('.vt-stages button').last().click();
    await expect(slider).toHaveValue('1000');
    await expect(view.locator('.vt-play')).toHaveAccessibleName('Tekrar oynat');
    await view.locator('.vt-locate').click();
    await expect(view.locator('.vt-pin')).toBeVisible();
    await view.locator('.vt-play').click();
    await expect.poll(async()=>Number(await slider.inputValue())).toBeGreaterThan(0);
    await expect(view.locator('.vt-play')).toHaveAccessibleName('Duraklat');
    await view.locator('.vt-play').click();
    await slider.fill('990');
    await view.locator('.vt-play').click();
    await expect(view.locator('.vt-play')).toHaveAccessibleName('Tekrar oynat');
    await page.locator('.vt-switch button').last().click();
    await expect(page.locator('.vt-tissues')).toBeVisible({timeout:15000});
    await expect(view).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
  }
  expect(errors).toEqual([]);
});

test('a kidney infection link stays in the upper urinary tract',async({page})=>{
  await page.goto('./#atlas/organ/kidneys/uti?sahne=uti-kidney&atlas3d=1');
  await expect(page.locator('.vt-tissues')).toContainText('Sol böbrek havuzcuğu',{timeout:15000});
  await expect(page.locator('.vt-sequence')).toHaveCount(0);
});
