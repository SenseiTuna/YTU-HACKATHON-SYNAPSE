import { expect, test } from '@playwright/test';
import { checkInlinePlayback } from './inlinePlayback';

checkInlinePlayback('periodontitis', 'teeth', false);
checkInlinePlayback('primary-dysmenorrhea', 'uterus', true);
checkInlinePlayback('endometriosis', 'uterus', true);
checkInlinePlayback('polycystic-ovary-syndrome', 'ovaries', true);
checkInlinePlayback('benign-prostatic-hyperplasia', 'prostate', true);
checkInlinePlayback('varicocele', 'testes', false);

const specimens = [
  {
    id: 'allergic-rhinitis', organ: 'nose',
    positions: { cavity: 45, turbinate: 150, mast: 282, ige: 394, release: 488, vessel: 620, mucosa: 825, secretion: 1000 },
    chapters: [0, 267, 413, 700],
    mesh: 'FJ3263', concept: 'FMA54738',
  },
  {
    id: 'secondary-lymphedema', organ: 'lymphatics',
    positions: { hand: 65, nodes: 212, vein: 323, capillary: 422, fluid: 595, forearm: 770, fibrosis: 1000 },
    chapters: [0, 180, 390, 820],
    mesh: 'FJ2269', concept: 'FMA13330',
  },
] as const;

for (const { id, organ, positions, chapters, mesh, concept } of specimens) {
  checkInlinePlayback(id, organ, false);

  test(id + ' supports guided exploration, language changes and replay with reduced motion', async ({ page, isMobile }) => {
    test.setTimeout(80_000);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto((isMobile ? './en/' : './') + 'models/' + id + '/index.html');
    const scene = page.locator('.viewer');
    const canvas = page.locator('#plate');
    const slider = page.locator('#timeline');
    const play = page.locator('#play');
    const structure = page.locator('#structure');
    const anatomy = page.locator('#anatomy');
    const description = page.locator('#description');
    await expect(scene).toHaveAttribute('data-t', '0');
    await expect(play).toHaveText(isMobile ? 'Play' : 'Oynat');
    if (isMobile) await canvas.tap();
    else await canvas.click();
    await expect(slider).toHaveValue(String(chapters[1]));

    await expect(structure.locator('option:not([value="auto"])')).toHaveCount(Object.keys(positions).length);
    for (const [focus, position] of Object.entries(positions)) {
      await structure.selectOption(focus);
      await expect(scene).toHaveAttribute('data-focus', focus);
      await expect(slider).toHaveValue(String(position));
      await expect(anatomy).not.toBeEmpty();
      await expect(description).not.toBeEmpty();
    }
    await expect(scene).toHaveAttribute('data-t', '1');
    await expect(page.locator('#time')).toHaveText('0:18 / 0:18');
    for (const mode of ['ref', 'case', 'pair']) {
      await page.locator('#view').selectOption(mode);
      await expect(page.locator('.pane:visible')).toHaveCount(mode === 'pair' ? 2 : 1);
      await expect(slider).toHaveValue('1000');
    }

    await page.locator('#in').click();
    await canvas.scrollIntoViewIfNeeded();
    const marker = page.locator('.pane .marker').first();
    const markerX = () => marker.evaluate(el => parseFloat(el.style.left));
    const before = await markerX();
    const bounds = await canvas.boundingBox();
    if (!bounds) throw Error('No canvas');
    const x = bounds.x + bounds.width / 4, y = bounds.y + bounds.height / 4;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 24, y + 10, { steps: 3 });
    await page.mouse.up();
    expect(await markerX()).toBeGreaterThan(before);
    await page.locator('#reset').click();
    await page.locator('#labels').uncheck();
    await page.locator('#color').uncheck();
    await expect(page.locator('#margin')).toBeHidden();
    await canvas.press('ArrowUp');
    await canvas.press('ArrowRight');
    await canvas.press('Home');
    await expect(slider).toHaveValue('1000');

    await page.locator('#energy summary').click();
    const [atlas] = await Promise.all([page.waitForEvent('popup'), page.locator('#brain').click()]);
    // The anatomy link identifies a mesh, the atlas shows its FMA concept.
    await expect(atlas).toHaveURL(url => url.hash.includes('part=' + mesh));
    await expect(atlas.locator('.an-details .an-code')).toHaveText(concept, { timeout: 18_000 });
    await atlas.close();
    const original = await description.innerText();
    await page.locator('#lang').click();
    await expect(page.locator('html')).toHaveAttribute('lang', isMobile ? 'tr' : 'en');
    await expect(description).not.toHaveText(original);
    await expect(description).not.toBeEmpty();
    await expect(slider).toHaveValue('1000');
    await page.locator('#restart').click();
    await expect(slider).toHaveValue('0');

    const phases = page.locator('#phases button');
    await expect(phases).toHaveCount(chapters.length);
    for (const [i, start] of chapters.entries()) {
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
    await expect(play).toHaveText(isMobile ? 'Oynat' : 'Play');
    expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });

  test(id + ' finishes its 19-second silent recording without WebGL', async ({ page, isMobile }) => {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const key = isMobile ? 'sahne' : 'scene';
    await page.goto((isMobile ? './en/' : './') + '#atlas/organ/' + organ + '/' + id + '?' + key + '=' + id);
    const clip = page.locator('video.case-model-video');
    await expect(clip).toBeVisible();
    await expect(page.locator('iframe.case-model-frame')).toHaveCount(0);
    await expect(clip).toHaveJSProperty('muted', true);
    const time = () => clip.evaluate((video: HTMLVideoElement) => video.currentTime);
    await expect.poll(time).toBeGreaterThan(0);
    await expect(clip).toHaveJSProperty('ended', true, { timeout: 35_000 });
    expect(await time()).toBeCloseTo(19, 1);
  });
}

for (const [id, control] of [['endometriosis', 'adhesions'], ['benign-prostatic-hyperplasia', 'residual']]) {
  test(id + ' compares two outcomes at the same instant in both languages', async ({ page, isMobile }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto((isMobile ? './en/' : './') + 'models/' + id + '/index.html');
    const slider = page.locator('#timeline');
    const option = page.locator('#' + control);
    const anatomy = page.locator('#description');
    await page.locator('.viewer[data-t="0"]').waitFor();
    await slider.evaluate((e: HTMLInputElement) => {
      e.value = '1000';
      e.dispatchEvent(new Event('input'));
    });
    const plate = page.locator('#plate');
    for (const language of (isMobile ? ['en','tr'] : ['tr','en'])) {
      await expect(page.locator('html')).toHaveAttribute('lang',language);
      const term = await anatomy.innerText();
      const before = await plate.screenshot();
      await expect(option).toBeChecked();
      await option.uncheck();
      await expect(anatomy).not.toHaveText(term);
      await expect(slider).toHaveValue('1000');
      expect((await plate.screenshot()).equals(before)).toBe(false);
      await option.check();
      await expect(anatomy).toHaveText(term);
      await expect(slider).toHaveValue('1000');
      await page.locator('#lang').click();
    }
  });
}
