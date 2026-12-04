import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('./#atlas/arrhythmia');
  const model = page.frameLocator('.scanner iframe');
  await expect(model.locator('.scene[data-ready="true"]').first()).toBeVisible();
});

test('ritim turu duraklatıldıktan sonra kaldığı yerden son kareye ulaşır', async ({ page }) => {
  const model = page.frameLocator('.scanner iframe');
  const slider = model.getByRole('slider', { name: 'Model zamanı' });
  const pause = model.getByRole('button', { name: 'Duraklat', exact: true });
  const play = model.getByRole('button', { name: 'Oynat', exact: true });
  const electrical = model.getByRole('button', { name: 'Elektriksel uyarılar' });
  const time = async () => Number(await slider.inputValue());

  await expect(play).toBeVisible();
  await expect(slider).toHaveValue('0.83');
  await model.getByRole('button', { name: 'Çekim sırasını izle' }).click();
  await expect.poll(time).toBeGreaterThan(0);
  await expect(electrical).toHaveAttribute('aria-pressed', 'true');

  await page.clock.fastForward(1_600);
  await expect(electrical).toHaveAttribute('aria-pressed', 'false');
  await expect(model.getByRole('button', { name: 'Sinüs ritmi' })).toHaveAttribute('aria-pressed', 'true');
  await pause.click();
  const paused = await time();
  await page.clock.fastForward(4_000);
  expect(await time()).toBe(paused);

  await play.click();
  await expect.poll(time).toBeGreaterThan(paused);
  await page.clock.fastForward(1_600);
  await expect(model.getByRole('button', { name: 'Atriyal fibrilasyon' })).toHaveAttribute('aria-pressed', 'true');
  await expect(electrical).toHaveAttribute('aria-pressed', 'true');
  await page.clock.fastForward(12_100);
  await expect(electrical).toHaveAttribute('aria-pressed', 'false');
  await page.clock.fastForward(12_100);
  await expect(play).toBeVisible();
  await page.clock.fastForward(1_000);
  await expect(slider).toHaveValue('12');
});

test('kısa ve uzun doluş tekrarı duraklatmadan sonra kendi aralığında sürer', async ({ page }) => {
  const model = page.frameLocator('.scanner iframe');
  const slider = model.getByRole('slider', { name: 'Model zamanı' });
  const time = async () => Number(await slider.inputValue());
  await model.getByRole('button', { name: 'Kısa ve uzun doluşu tekrarla' }).click();
  await expect.poll(time).toBeGreaterThan(0.52);
  await model.getByRole('button', { name: 'Duraklat', exact: true }).click();
  const paused = await time();
  await page.clock.fastForward(4_000);
  expect(await time()).toBe(paused);

  await model.getByRole('button', { name: 'Oynat', exact: true }).click();
  await expect.poll(time).toBeGreaterThan(paused);
  const beforeLoop = await time();
  await page.clock.fastForward(3_600);
  await expect.poll(time).toBeGreaterThan(beforeLoop + 0.08);
  expect(await time()).toBeLessThan(3.96);
});
