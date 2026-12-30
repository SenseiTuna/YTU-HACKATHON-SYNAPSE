import { organCases } from '../../src/v2/organCatalog.ts';
import { expect, test } from '@playwright/test';
import { findCaseScene, readSceneLink } from '../../src/v2/scenePresets.ts';
import { pathologyCases } from '../../src/systems/pathology/cases.ts';
import { variants } from '../../src/systems/pathology/variants.ts';

test.use({reducedMotion:'reduce'});
const cases=Object.keys(pathologyCases);

test('atlas search distinguishes direct and indirect hernias', async ({page}) => {
  await page.goto('./#atlas');
  await page.locator('.atlas-search-trigger').first().click();
  const input = page.locator('.atlas-search input');
  const model = page.locator('.atlas-search li a[href*="/inguinal-hernia?"]');
  for (const term of ['direkt kasık fıtığı', 'direct inguinal hernia']) {
    await input.fill('in' + term);
    await expect(model).toHaveCount(1);
    await input.fill(term);
    await expect(model).toHaveCount(0);
  }
});

test('atlas search selects the specific valve or urinary junction', async ({page}) => {
  await page.goto('./#atlas');
  await page.locator('.atlas-search-trigger').first().click();
  const search = page.locator('.atlas-search');
  for (const [term, id] of [
    ['mitral darlığı', 'mitral-stenosis'], ['mitral stenossis', 'mitral-stenosis'],
    ['mitral yetersizliği', 'mitral'], ['UPJ obstruction', 'upj-obstruction'],
  ]) {
    await search.locator('input').fill(term);
    await expect(search.locator('li a').first()).toHaveAttribute('href', new RegExp('/' + id + '[?]'));
  }
  await search.locator('input').fill('UVJ obstruction');
  await expect(search.locator('li a[href*="/upj-obstruction?"]')).toHaveCount(0);
});

// Split the suite so a regression in one organ does not hide failures in later groups.
for(let start=0;start<cases.length;start+=9){
  const batch=cases.slice(start,start+9);
  test('five stages, replay and anatomy · '+batch.join(', '),async({page})=>{
    test.setTimeout(180000);
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    const view=page.locator('.vt-sequence');
    const slider=view.locator('.vt-transport input');
    expect(cases).toHaveLength(113);
    for(const id of batch)await test.step(id,async()=>{
      const url=findCaseScene(id)!.href+'&atlas3d=1';
      await page.goto('./'+url,{waitUntil:'domcontentloaded'});
      await expect(view).toHaveAttribute('data-case',id);
      await expect(view).toHaveAttribute('data-state','ready',{timeout:15000});
      await expect(slider).toHaveValue('0');
      const stages=view.locator('.vt-stages button');
      await expect(stages).toHaveCount(5);
      for(const i of [1,2,3,4,0,4]){
        await stages.nth(i).click();
        await expect(view).toHaveAttribute('data-step',String(i));
        await expect(stages.nth(i)).toHaveAttribute('aria-pressed','true');
      }
      await expect(slider).toHaveValue('1000');
      await expect(view.locator('.vt-play')).toHaveAccessibleName('Tekrar oynat');
      await view.locator('.vt-locate').click();
      await expect(view.locator('.vt-pin')).toBeVisible();
      await stages.nth(2).click();
      await expect(view.locator('.vt-locate')).toHaveAttribute('aria-pressed','true');
      await expect(view.locator('.vt-pin')).toBeVisible();
      await stages.last().click();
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
    });
    expect(errors).toEqual([]);
  });
}

test('alternate sites retain the correct regional view',async({page})=>{
  for(const [scene,study] of Object.entries(variants)){
    await page.goto('./'+readSceneLink(scene)!.href+'&atlas3d=1');
    await expect(page.locator('.vt-tissues')).toContainText(study.groups[study.focus].name[0],{timeout:20000});
    await expect(page.locator('.vt-sequence')).toHaveCount(0);
  }
});

test('the circulation picker includes organ-based cases and preserves the original routes', async ({page}) => {
  await page.goto('./#atlas');
  const picker = page.locator('.circulation-picker select');
  await picker.selectOption('mitral-stenosis');
  await expect(page.locator('.vt-sequence')).toHaveAttribute('data-case', 'mitral-stenosis');
  await expect(page).toHaveURL(/#atlas\/organ\/heart\/mitral-stenosis$/);
  await picker.selectOption('aortic-dissection');
  await expect(page.locator('.vt-sequence')).toHaveAttribute('data-case', 'aortic-dissection');
  await expect(page).toHaveURL(/#atlas\/organ\/vessels\/aortic-dissection$/);
  await picker.selectOption('aortic');
  await expect(page).toHaveURL(/#atlas\/aortic$/);
});

test('on narrow screens the toolbar clears the model and the pin stays on the canvas', async ({page}) => {
  await page.goto('./#atlas/organ/intestines/intussusception');
  const view = page.locator('.vt-sequence');
  await expect(view).toHaveAttribute('data-state', 'ready', {timeout:15000});
  await view.locator('.vt-locate').click();
  for (const width of [320, 390, 510]) {
    await page.setViewportSize({width, height:800});
    await view.locator('.vt-stages button').nth(3).click();
    await expect(view.locator('.vt-pin')).toBeVisible();
    await expect.poll(() => view.evaluate(node => {
      const box = (selector:string) => node.querySelector(selector)!.getBoundingClientRect();
      const canvas = box('canvas'), pin = box('.vt-pin');
      return box('.vt-controls').bottom <= canvas.top && box('.vt-focus').bottom <= canvas.top
        && box('.vt-hint').top >= canvas.bottom && pin.top >= canvas.top && pin.bottom <= canvas.bottom
        && Math.abs(pin.left + pin.width/2 - canvas.left - canvas.width/2) < 2
        && Math.abs(pin.top + pin.height/2 - canvas.top - canvas.height/2) < 2
        && document.documentElement.scrollWidth <= innerWidth;
    })).toBe(true);
  }
});

for (const item of organCases.filter(entry => entry.nativeModel)) {
  test(item.id + ' opens directly from the organ without requesting an embedded model', async ({page}) => {
    await page.goto('./#atlas/organ/' + item.organs[0]);
    await page.locator('.organ-case-list a[href*="/' + item.id + '"]').first().click();
    await expect(page.locator('.vt-sequence')).toHaveAttribute('data-state', 'ready', {timeout:15000});
    await expect(page.locator('.vt-sequence')).toHaveAttribute('data-case', item.id);
    await expect(page.locator('.case-model-frame, .case-recording')).toHaveCount(0);
    await expect(page.locator('.selected-clinical dd')).toHaveCount(5);
  });

  test(item.id + ' retains clinical information without WebGL 2', async ({page}) => {
    await page.addInitScript(() => Object.defineProperty(window,'WebGL2RenderingContext',{value:undefined}));
    await page.goto('./' + findCaseScene(item.id)!.href);
    await expect(page.locator('.case-video-error')).toContainText('WebGL 2');
    await expect(page.locator('.selected-clinical dd')).toHaveCount(5);
  });
}
