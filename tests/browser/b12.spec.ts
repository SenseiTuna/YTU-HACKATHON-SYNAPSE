import { expect, test } from '@playwright/test';
import { checkInlinePlayback } from './inlinePlayback';

const id = 'b12-deficiency-anemia';
const organ = 'bone-marrow';
checkInlinePlayback(id, organ, false);

test('B12 absorption, marrow maturation and blood smear are navigable with reduced motion', async ({ page, isMobile }) => {
  test.setTimeout(80_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto((isMobile ? './en/' : './') + 'models/' + id + '/index.html');
  const scene = page.locator('.viewer');
  const canvas = page.locator('#plate');
  const slider = page.locator('#timeline');
  const play = page.locator('#play');
  await expect(scene).toHaveAttribute('data-t', '0');
  await expect(play).toHaveText(isMobile ? 'Play' : 'Oynat');
  if (isMobile) await canvas.tap();
  else await canvas.click();
  await expect(slider).toHaveValue('250');

  for (const focus of ['stomach', 'duodenum', 'ileum', 'marrow', 'erythroblast', 'nucleus', 'rbc', 'neutrophil']) {
    await page.locator('#structure').selectOption(focus);
    await expect(scene).toHaveAttribute('data-focus', focus);
    await expect(page.locator('#anatomy')).not.toBeEmpty();
    await expect(page.locator('#description')).not.toBeEmpty();
  }
  await expect(slider).toHaveValue('1000');
  await expect(page.locator('#time')).toHaveText('0:18 / 0:18');
  await expect(page.locator('#anatomy')).toContainText(isMobile ? /neutrophil/i : /nötrofil/i);
  for (const mode of ['ref', 'case', 'pair']) {
    await page.locator('#view').selectOption(mode);
    await expect(page.locator('.pane:visible')).toHaveCount(mode === 'pair' ? 2 : 1);
    await expect(slider).toHaveValue('1000');
  }
  await page.locator('#in').click();
  await canvas.scrollIntoViewIfNeeded();
  const marker=page.locator('.pane .marker').first();
  const position=()=>marker.evaluate(el=>parseFloat(el.style.left));
  const before=await position();
  const bounds=await canvas.boundingBox();
  if (!bounds) throw Error('No canvas');
  const x=bounds.x+bounds.width/4, y=bounds.y+bounds.height/4;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+24,y+10,{steps:3});
  await page.mouse.up();
  expect(await position()).toBeGreaterThan(before);
  await page.locator('#reset').click();
  await page.locator('#labels').uncheck();
  await page.locator('#color').uncheck();
  await expect(page.locator('#margin')).toBeHidden();
  await page.locator('#in').click();
  await canvas.press('ArrowUp');
  await canvas.press('ArrowRight');
  await page.locator('#reset').click();
  await expect(slider).toHaveValue('1000');
  await page.locator('#energy summary').click();
  const [atlas] = await Promise.all([page.waitForEvent('popup'), page.locator('#brain').click()]);
  // The URL takes a BodyParts3D mesh ID. The atlas displays its FMA concept.
  await expect(atlas).toHaveURL(/part=FJ2564/);
  await expect(atlas.locator('.an-details .an-code')).toHaveText('FMA7148', { timeout: 18_000 });
  await expect(atlas.locator('.an-details h2')).toContainText(/mide|stomach/i);
  await atlas.close();
  await page.locator('#lang').click();
  await expect(page.locator('html')).toHaveAttribute('lang', isMobile ? 'tr' : 'en');
  await expect(page.locator('#anatomy')).toContainText(isMobile ? /nötrofil/i : /neutrophil/i);
  await page.locator('#restart').click();
  await expect(slider).toHaveValue('0');

  const phases = page.locator('#phases button');
  await expect(phases).toHaveCount(4);
  for (const [i, start] of [0, 250, 445, 780].entries()) {
    const phase = phases.nth(i);
    await phase.press('Enter');
    await expect(phase).toHaveAttribute('aria-current', 'true');
    await expect(slider).toHaveValue(String(start));
    await play.click();
    await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(start);
    await play.click();
    const paused = await slider.inputValue();
    await page.waitForTimeout(150);
    await expect(slider).toHaveValue(paused);
    await play.click();
    await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(Number(paused));
    await play.click();
  }
  await page.locator('#restart').click();
  await expect(slider).toHaveValue('0');
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('B12 guided view automatically finishes its silent recording without WebGL', async ({ page, isMobile }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // Start with a link copied from the other interface language.
  const key = isMobile ? 'sahne' : 'scene';
  await page.goto((isMobile ? './en/' : './') + '#atlas/organ/' + organ + '/' + id + '?' + key + '=' + id);
  const clip = page.locator('video.case-model-video');
  await expect(clip).toBeVisible();
  await expect(page.locator('iframe.case-model-frame')).toHaveCount(0);
  await expect(clip).toHaveJSProperty('muted', true);
  await expect.poll(() => clip.evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(0);
  await expect(clip).toHaveJSProperty('ended', true, { timeout: 35_000 });
  expect(await clip.evaluate((video: HTMLVideoElement) => video.currentTime)).toBeCloseTo(19, 1);
});
