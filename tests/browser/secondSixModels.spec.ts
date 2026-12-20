import { expect, test, type FrameLocator, type Page } from '@playwright/test';

const cases = [
  { id: 'orthostatic-hypotension', organ: 'vessels', slider: '#timeline' },
  { id: 'bicuspid-aortic-valve', organ: 'heart', slider: '#timeline' },
  { id: 'common-cold', organ: 'nose', prefix: 'cold', duration: 14800, phase: 1, seekMs: 7800, firstStepMs: 1000 },
  { id: 'obstructive-sleep-apnea', organ: 'pharynx', slider: '#time' },
  { id: 'acute-bronchitis', organ: 'airways', slider: '#time' },
  { id: 'slow-transit-constipation', organ: 'intestines', prefix: 'transit', duration: 12000, phase: 2, seekMs: 8280, firstStepMs: 1800 },
] as const;
type Case = typeof cases[number];

async function checkModel(page: Page, item: Case, language: 'tr' | 'en') {
  const host = page.locator('iframe.case-model-frame');
  await expect(host).toHaveAttribute('src', new RegExp('models/' + item.id + '/index[.]html[?]inline=1'));
  const frame = page.frameLocator('iframe.case-model-frame');
  await expect(frame.locator('canvas').first()).toBeVisible({ timeout: 20_000 });
  await expect(frame.locator('html')).toHaveAttribute('lang', language);
  await expect.poll(() => frame.locator('html').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  return frame;
}

// Sample the model clocks directly. A missing clock must not count as a paused first frame.
async function progress(frame: FrameLocator, item: Case) {
  if ('prefix' in item) {
    const ms = await frame.locator('.' + item.prefix + '-specimens').getAttribute('data-time-ms');
    return Number(ms ?? NaN) / item.duration;
  }
  if (item.id === 'orthostatic-hypotension') return Number(await frame.locator('body').getAttribute('data-time') ?? NaN);
  if (item.id === 'bicuspid-aortic-valve') return Number(await frame.locator(item.slider).inputValue());
  return Number(await frame.locator('.stage').getAttribute('data-t') ?? NaN);
}

async function seek(frame: FrameLocator, item: Case) {
  if ('prefix' in item) {
    await frame.locator('.' + item.prefix + '-phases button').nth(item.phase).click();
    await expect.poll(() => progress(frame, item)).toBe(item.seekMs / item.duration);
  } else {
    await frame.locator(item.slider).evaluate((range: HTMLInputElement) => {
      range.valueAsNumber = Number(range.max) * 0.9;
      range.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect.poll(() => progress(frame, item)).toBeCloseTo(0.9, 3);
  }
}

for (const item of cases) {
  test(item.id + ' plays inline to the final frame and offers a playable silent recording', async ({ page, isMobile }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto((isMobile ? './en/' : './') + '#atlas/organ/' + item.organ + '/' + item.id);
    const frame = await checkModel(page, item, isMobile ? 'en' : 'tr');
    const control = 'prefix' in item ? '.' + item.prefix + '-play' : '#play';
    const play = frame.locator(control);
    await expect(play).toHaveText(isMobile ? 'Pause' : 'Duraklat');
    await expect.poll(() => progress(frame, item)).toBeGreaterThan(0);
    await play.click();
    await expect(play).toHaveText(isMobile ? /^(Play|Resume)$/ : /^(Oynat|Sürdür)$/);

    // Only the model's own playback clock may drive the final transition.
    await seek(frame, item);
    await play.click();
    await expect.poll(() => progress(frame, item), { timeout: 25_000 }).toBe(1);
    await expect(play).toHaveText(isMobile ? 'Play' : 'Oynat');

    await page.locator('.case-tools').getByRole('button', { name: isMobile ? 'Silent animation' : 'Sessiz kayıt' }).click();
    const video = page.locator('video.case-model-video');
    await expect(page.locator('iframe.case-model-frame')).toHaveCount(0);
    await expect(video).toHaveJSProperty('muted', true);
    await video.evaluate((el: HTMLVideoElement) => el.play());
    await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(0);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('.language-toggle').click();
    const still = await checkModel(page, item, isMobile ? 'tr' : 'en');
    const manual = still.locator(control);
    await expect(manual).toHaveText(isMobile ? 'Oynat' : 'Play');
    await expect.poll(() => progress(still, item)).toBe(0);
    if ('prefix' in item) {
      await manual.click();
      await expect.poll(() => progress(still, item)).toBe(item.firstStepMs / item.duration);
      await expect(manual).toHaveText(isMobile ? 'Oynat' : 'Play');
    } else {
      await seek(still, item);
      await expect(manual).toHaveText(isMobile ? /^(Oynat|Sürdür)$/ : /^(Play|Resume)$/);
    }
    expect(errors).toEqual([]);
  });
}
