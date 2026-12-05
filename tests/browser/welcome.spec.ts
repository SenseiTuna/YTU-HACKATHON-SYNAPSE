import { expect, test } from '@playwright/test';
import { existsSync } from 'node:fs';

test('the welcome scroll assembles the figure and keeps the atlas link available', async ({ page }) => {
  await page.goto('/');
  const artwork = page.locator('.welcome-art canvas');
  const greeting = page.locator('.welcome-greeting');
  const atlas = page.getByRole('link', { name: 'Atlası aç' });
  await expect(artwork).toBeVisible();
  await expect(atlas).toBeInViewport();
  await expect(greeting).toHaveCSS('opacity', '0');
  const start = await artwork.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  const field = await artwork.evaluate((canvas: HTMLCanvasElement) => {
    const width = Math.floor(canvas.width * .18);
    const height = Math.floor(canvas.height * .18);
    const context = canvas.getContext('2d')!;
    const counts = [0, canvas.width - width].flatMap(x => [0, canvas.height - height].map(y => {
      const { data } = context.getImageData(x, y, width, height);
      let painted = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 0) painted++;
      return painted;
    }));
    return { coversViewport: Math.abs(canvas.getBoundingClientRect().width - innerWidth) < 2, counts };
  });
  expect(field.coversViewport).toBe(true);
  expect(field.counts.every(count => count > 20)).toBe(true);

  await page.getByRole('button', { name: 'Figürü oluşturmak için kaydırın' }).click();
  await expect(greeting.getByRole('heading')).toBeFocused();
  await expect(greeting).toHaveCSS('opacity', '1');
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator('.welcome-intro')).toHaveCSS('opacity', '1');
  await expect(greeting).toHaveCSS('opacity', '0');

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(greeting).toHaveCSS('opacity', '1');
  await expect(greeting.getByRole('heading')).toHaveText('Vitruvian’a hoş geldiniz.');
  const offset = await page.locator('.welcome-emblem-diagram').evaluate(figure => {
    const box = figure.getBoundingClientRect();
    return Math.abs(box.left + box.width / 2 - innerWidth / 2);
  });
  expect(offset).toBeLessThan(2);
  expect(await artwork.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())).not.toBe(start);
  await atlas.click();
  await expect(page).toHaveURL(/#atlas$/);
  await expect(page.getByRole('heading', { name: 'Patoloji ve Hastalık Atlası' })).toBeVisible();
  await page.getByRole('link', { name: 'Vitruvian ana ekran' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.locator('.welcome-track')).toBeVisible();
});

test('reduced motion shows the completed introduction without scrolling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.welcome-greeting')).toHaveCSS('opacity', '1');
  await expect(page.getByRole('button', { name: 'Figürü oluşturmak için kaydırın' })).toBeHidden();
  await page.getByRole('link', { name: 'Telemetri' }).click();
  await expect(page.getByRole('heading', { name: 'Dolaşım telemetrisi' })).toBeVisible();
  await expect(page).toHaveTitle('Vitruvian v2.4 | Dolaşım Telemetrisi');
  await page.getByRole('link', { name: 'Vitruvian ana ekran' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { name: 'Vitruvian’a hoş geldiniz.' })).toBeVisible();
});

test('the logo returns to the English welcome page from the atlas', async ({ page }) => {
  test.skip(!existsSync('dist/en/index.html'), 'Run npm run build:site first.');
  await page.goto('/en/#atlas');
  await page.getByRole('link', { name: 'Vitruvian home' }).click();
  await expect(page).toHaveURL('/en/');
  await expect(page.getByRole('heading', { name: 'Welcome to Vitruvian.' })).toBeVisible();
});
