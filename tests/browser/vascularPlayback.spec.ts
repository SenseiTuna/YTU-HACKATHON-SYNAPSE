import { expect, test, type Page } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

async function openModel(page: Page, id: string) {
  const time = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({ time });
  await page.clock.pauseAt(new Date(time.getTime() + 5000));
  await page.goto('./#atlas/' + id);
  const model = page.frameLocator('.scanner iframe');
  await expect(model.locator('canvas[data-engine]').first()).toBeVisible();
  return model;
}

test('koroner akış elle başlar, duraklar ve yeni döngüye geçer', async ({ page }) => {
  const model = await openModel(page, 'coronary');
  const transport = model.locator('.transport .play');
  const timeline = model.getByRole('slider', { name: 'Model zamanı' });

  await expect(transport).toHaveAttribute('aria-label', 'Oynat');
  await timeline.fill('0.2');
  await transport.click();
  await page.clock.fastForward(1350);
  await expect.poll(async () => Number(await timeline.inputValue())).toBeGreaterThan(.4);
  await transport.click();
  await expect(transport).toHaveAttribute('aria-label', 'Oynat');
  const paused = await timeline.inputValue();
  await page.clock.fastForward(1300);
  await expect(timeline).toHaveValue(paused);

  await transport.click();
  await page.clock.fastForward(3000);
  await expect.poll(async () => Number(await timeline.inputValue())).toBeLessThan(.4);
  await expect(transport).toHaveAttribute('aria-label', 'Duraklat');
});

test('hipertansiyon turu görünüm, atım ve uzun dönem adımlarını tamamlar', async ({ page }) => {
  const model = await openModel(page, 'hypertension');
  const tour = model.locator('.introduction .primary');
  const plots = model.locator('.plots');
  const beat = model.getByRole('slider', { name: 'Kalp atımı evresi' });
  const years = model.getByRole('slider', { name: 'Kronik basınç yükünün seyri' });

  await expect(plots).toHaveAttribute('data-view', 'section');
  await tour.click();
  await expect(plots).toHaveAttribute('data-view', 'body');
  await page.clock.fastForward(3000);
  await expect(plots).toHaveAttribute('data-view', 'overview');
  await page.clock.fastForward(6000);
  await expect(plots).toHaveAttribute('data-view', 'section');
  await expect.poll(async () => Number(await beat.inputValue())).toBeGreaterThan(.15);
  await expect(years).toHaveValue('0');
  await tour.click();
  await expect(tour).toHaveText('Tura devam et');
  const paused = await beat.inputValue();
  await page.clock.fastForward(3000);
  await expect(beat).toHaveValue(paused);

  await tour.click();
  await page.clock.fastForward(10_000);
  await expect(years).toHaveValue('1');
  await expect(beat).toHaveValue('0');
  await expect(tour).toHaveText('Turu tekrarla');
  await tour.click();
  await expect(plots).toHaveAttribute('data-view', 'body');
  await expect(years).toHaveValue('0');

  await model.getByRole('button', { name: 'Yıllar içindeki değişimi oynat', exact: true }).click();
  await page.clock.fastForward(3900);
  await expect(years).toHaveValue('1');
  await expect(model.getByRole('button', { name: 'Uzun dönemi tekrarla', exact: true })).toBeVisible();

  await model.getByRole('button', { name: 'Tek atım oynat', exact: true }).click();
  await page.clock.fastForward(2500);
  await expect.poll(async () => Number(await beat.inputValue())).toBeGreaterThan(.45);
  await page.clock.fastForward(2400);
  await expect(beat).toHaveValue('0');
  await expect(years).toHaveValue('1');
  await expect(model.getByRole('button', { name: 'Atımı tekrarla', exact: true })).toBeVisible();
});

test('enfarktüs önizleme karesinden dört evreyi baştan oynatır', async ({ page }) => {
  const model = await openModel(page, 'infarction');
  const transport = model.locator('.transport .play');
  const timeline = model.getByRole('slider', { name: 'Vaka evresi' });
  const chapter = model.locator('button[aria-current=step]');

  await expect(timeline).toHaveValue('603');
  await transport.click();
  await expect(timeline).toHaveValue('0');
  await expect(chapter).toHaveAccessibleName('Kalbin ön yüzü');
  await page.clock.fastForward(7000);
  await expect(chapter).toHaveAccessibleName('Plak yüzeyi');
  await page.clock.fastForward(4000);
  await expect(chapter).toHaveAccessibleName('Lümenin kapanması');
  await transport.click();
  const paused = await timeline.inputValue();
  await page.clock.fastForward(7000);
  await expect(timeline).toHaveValue(paused);

  await transport.click();
  await page.clock.fastForward(14_000);
  await expect(chapter).toHaveAccessibleName('Ön duvarın geç yanıtı');
  await expect(timeline).toHaveValue('1000');
  await expect(transport).toHaveText('Tekrar oynat');
  await transport.click();
  await expect(timeline).toHaveValue('0');
});
