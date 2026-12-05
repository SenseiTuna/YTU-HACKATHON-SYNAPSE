import { expect, test } from '@playwright/test';

test('the welcome scroll assembles the figure and keeps the atlas link available', async ({ page }) => {
  await page.goto('/');
  const artwork = page.locator('.welcome-art canvas');
  const greeting = page.locator('.welcome-greeting');
  const atlas = page.getByRole('link', { name: 'Atlası aç' });
  await expect(artwork).toBeVisible();
  await expect(atlas).toBeInViewport();
  await expect(greeting).toHaveCSS('opacity', '0');
  const start = await artwork.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(greeting).toHaveCSS('opacity', '1');
  await expect(greeting.getByRole('heading')).toHaveText('Vitruvian’a hoş geldiniz.');
  expect(await artwork.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())).not.toBe(start);
  await atlas.click();
  await expect(page).toHaveURL(/#atlas$/);
  await expect(page.getByRole('heading', { name: 'Patoloji ve Hastalık Atlası' })).toBeVisible();
});

test('reduced motion shows the completed introduction without scrolling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.welcome-greeting')).toHaveCSS('opacity', '1');
  await expect(page.getByRole('button', { name: 'Figürü oluşturmak için kaydırın' })).toBeHidden();
  await page.getByRole('link', { name: 'Telemetri' }).click();
  await expect(page.getByRole('heading', { name: 'Dolaşım telemetrisi' })).toBeVisible();
});
