import { expect, test, type Page } from '@playwright/test';

const cases = [
  ['age-related-cataract', 'eyes'],
  ['acute-otitis-media', 'ears'],
  ['posterior-canal-bppv', 'ears'],
  ['gestational-diabetes', 'placenta'],
  ['neonatal-jaundice', 'liver'],
  ['depressive-episode', 'brain'],
] as const;

async function checkWidth(page: Page) {
  // The viewer clips horizontal overflow, so check the controls themselves too.
  const overflow = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const elements = document.querySelectorAll('body, main, .deck, button, select, input, #time, .explain');
    return [...elements].filter(el => {
      const rect = el.getBoundingClientRect();
      return rect.left < -1 || rect.right > width + 1 || el.scrollWidth > width + 1;
    }).map(el => el.id || el.className || el.tagName);
  });
  expect(overflow).toEqual([]);
}

for (const [id, organ] of cases) {
  test(id + ' supports keyboard exploration and replay in both languages with reduced motion', async ({ page, isMobile }) => {
    test.setTimeout(80_000);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto((isMobile ? './en/' : './') + 'models/' + id + '/index.html');
    const viewer = page.locator('.viewer');
    const canvas = page.locator('#plate');
    const phases = page.locator('#phases button');
    const structure = page.locator('#structure, #depot');
    const description = page.locator('#description');
    const slider = page.locator('#timeline');
    const play = page.locator('#play');
    const position = async () => Number(await slider.inputValue());

    await expect(viewer).toHaveAttribute('data-t', '0', { timeout: 15_000 });
    await expect(canvas).toBeVisible();
    await expect(phases).toHaveCount(4);
    await expect(page.locator('#labels')).toBeChecked();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));

    for (const lang of isMobile ? ['en', 'tr'] : ['tr', 'en']) {
      const start = lang === 'en' ? 'Play' : 'Oynat';
      const pause = lang === 'en' ? 'Pause' : 'Duraklat';
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(play).toHaveText(start);
      await expect(slider).toHaveValue('0');
      await expect(page.locator('#time')).toHaveText('0:00 / 0:18');
      await checkWidth(page);

      await slider.press('End');
      let previous = -1;
      for (const [index, phase] of (await phases.all()).entries()) {
        await expect(phase).toHaveAccessibleName(/\S/);
        await phase.press('Enter');
        await expect(phase).toHaveAttribute('aria-current', 'true');
        await expect(page.locator('#phases [aria-current=true]')).toHaveCount(1);
        const at = await position();
        expect(at).toBeGreaterThan(previous);
        if (index === 0) expect(at).toBe(0);
        previous = at;
      }

      // Start at the last named option so the automatic entry is never selected.
      const choices = await structure.locator('option:not([value="auto"])').evaluateAll(options =>
        options.map(option => ({ value: (option as HTMLOptionElement).value, label: option.textContent?.trim() })));
      expect(choices.length).toBeGreaterThan(1);
      expect(new Set(choices.map(choice => choice.value)).size).toBe(choices.length);
      await slider.press('Home');
      for (const [index, choice] of choices.reverse().entries()) {
        expect(choice.label).toBeTruthy();
        await structure.press(index === 0 ? 'End' : 'ArrowUp');
        await expect(structure).toHaveValue(choice.value);
        await expect(viewer).toHaveAttribute('data-focus', choice.value);
        await expect(page.locator('#anatomy')).toHaveText(/\S/);
        await expect(description).toHaveText(/\S/);
        await checkWidth(page);
      }

      await phases.nth(1).press('Enter');
      const from = await position();
      await canvas.press('Space');
      await expect(play).toHaveText(pause);
      await expect.poll(position).toBeGreaterThan(from);
      await play.press('Enter');
      await expect(play).toHaveText(start);
      const paused = await position();
      await page.evaluate(() => new Promise<void>(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      expect(await position()).toBe(paused);
      await play.press('Enter');
      await expect.poll(position).toBeGreaterThan(paused);

      // A seek pauses playback. Resume just before the end to exercise the final tick.
      await slider.press('End');
      await slider.press('ArrowLeft');
      await expect(slider).toHaveValue('999');
      await expect(play).toHaveText(start);
      await play.press('Enter');
      await expect(viewer).toHaveAttribute('data-t', '1');
      await expect(slider).toHaveValue('1000');
      await expect(phases.last()).toHaveAttribute('aria-current', 'true');
      await expect(page.locator('#time')).toHaveText('0:18 / 0:18');
      await expect(play).toHaveText(start);
      await checkWidth(page);

      const finalText = await description.innerText();
      await page.locator('#lang').press('Enter');
      await expect(page.locator('html')).toHaveAttribute('lang', lang === 'en' ? 'tr' : 'en');
      await expect(description).not.toHaveText(finalText);
      await expect(description).toHaveText(/\S/);
      await expect(slider).toHaveValue('1000');
      await page.locator('#restart').press('Enter');
      await expect(viewer).toHaveAttribute('data-t', '0');
      await expect(slider).toHaveValue('0');
      await expect(phases.first()).toHaveAttribute('aria-current', 'true');
      await expect(play).toHaveText(lang === 'en' ? 'Oynat' : 'Play');
    }
    expect(errors).toEqual([]);
  });

  test(id + ' autoplays the full silent recording from the atlas without WebGL', async ({ page, isMobile }) => {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto((isMobile ? './en/' : './') + '#atlas/organ/' + organ + '/' + id + '?scene=' + id);
    const clip = page.locator('video.case-model-video');
    await expect(clip).toBeVisible();
    await expect(page.locator('iframe.case-model-frame')).toHaveCount(0);
    await expect(clip).toHaveJSProperty('muted', true);
    await expect(clip).toHaveJSProperty('autoplay', true);
    const time = () => clip.evaluate((video: HTMLVideoElement) => video.currentTime);
    await expect.poll(time).toBeGreaterThan(0);
    await expect(clip).toHaveJSProperty('ended', true, { timeout: 35_000 });
    expect(await time()).toBeCloseTo(19, 1);
  });
}
