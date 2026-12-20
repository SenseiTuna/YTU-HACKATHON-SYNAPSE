import { expect, test, type FrameLocator, type Page } from '@playwright/test';

const cases = [
  { id: 'type-2-diabetes', organ: 'pancreas', slider: '#time' },
  { id: 'knee-osteoarthritis', organ: 'knee', slider: null },
  { id: 'dental-caries', organ: 'teeth', slider: '#timeline' },
  { id: 'iron-deficiency-anemia', organ: 'bone-marrow', slider: '#case-phase' },
  { id: 'axial-myopia', organ: 'eyes', slider: '#timeline' },
  { id: 'primary-hypercholesterolemia', organ: 'liver', slider: '#case-phase' },
] as const;
type Case = typeof cases[number];

async function checkModel(page: Page, item: Case, language: 'tr' | 'en') {
  const host = page.locator('iframe.case-model-frame');
  await expect(host).toHaveAttribute('src', new RegExp('models/' + item.id + '/index[.]html[?]inline=1'));
  const frame = page.frameLocator('iframe.case-model-frame');
  await expect(frame.locator('canvas').first()).toBeVisible({ timeout: 20_000 });
  await expect(frame.locator('html')).toHaveAttribute('lang', language);
  await expect(frame.locator('body')).toBeVisible();
  expect(await frame.locator('html').evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  return frame;
}

// Read the playback clocks rather than the rounded values printed in the toolbar.
async function progress(frame: FrameLocator, item: Case) {
  switch (item.id) {
    case 'knee-osteoarthritis':
      return Number(await frame.locator('.knee-specimens').getAttribute('data-time-ms')) / 12600;
    case 'dental-caries':
      return Number(await frame.locator('#timeline').inputValue());
    case 'type-2-diabetes':
      return Number(await frame.locator('.stage').getAttribute('data-t'));
    case 'axial-myopia':
      return Number(await frame.locator('body').getAttribute('data-time'));
    default:
      return Number(await frame.locator('html').getAttribute('data-phase'));
  }
}

for (const item of cases) {
  test(item.id + ' plays inline to the final frame and offers a playable silent recording', async ({ page, isMobile }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto((isMobile ? './en/' : './') + '#atlas/organ/' + item.organ + '/' + item.id);
    const frame = await checkModel(page, item, isMobile ? 'en' : 'tr');
    const play = frame.locator(item.slider ? '#play' : '.knee-play');
    await expect(play).toHaveText(isMobile ? 'Pause' : 'Duraklat');
    await expect.poll(() => progress(frame, item)).toBeGreaterThan(0);
    await play.click();
    await expect(play).toHaveText(isMobile ? /^(Play|Resume)$/ : /^(Oynat|Sürdür)$/);

    // Seek with the controls, leaving the last transition for the player's own clock.
    if (item.slider) {
      await frame.locator(item.slider).evaluate((range: HTMLInputElement) => {
        range.valueAsNumber = Number(range.max) * 0.9;
        range.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await expect.poll(() => progress(frame, item)).toBeCloseTo(0.9, 3);
    } else {
      await frame.locator('.knee-phases button').last().click();
      await expect(frame.locator('.knee-specimens')).toHaveAttribute('data-time-ms', '9800');
    }
    await play.click();
    await expect.poll(() => progress(frame, item), { timeout: 15_000 }).toBe(1);
    await expect(play).toHaveText(isMobile ? 'Play' : 'Oynat');
    if (item.id === 'knee-osteoarthritis') await expect(frame.locator('.knee-specimens')).toHaveAttribute('data-view', 'radiograph');
    if (item.id === 'dental-caries') await expect(frame.locator('#phase')).toHaveValue('7');

    await page.locator('.case-tools').getByRole('button', { name: isMobile ? 'Silent animation' : 'Sessiz kayıt' }).click();
    const video = page.locator('video.case-model-video');
    await expect(page.locator('iframe.case-model-frame')).toHaveCount(0);
    await expect(video).toHaveJSProperty('muted', true);
    await video.evaluate((el: HTMLVideoElement) => el.play());
    await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(0);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    // The application remembers English on a root navigation. Use the same
    // language link as a visitor so the preference and the URL change together.
    await page.locator('.language-toggle').click();
    const still = await checkModel(page, item, isMobile ? 'tr' : 'en');
    await expect(still.locator(item.slider ? '#play' : '.knee-play')).toHaveText(isMobile ? 'Oynat' : 'Play');
    expect(await progress(still, item)).toBe(0);
    expect(errors).toEqual([]);
  });
}
