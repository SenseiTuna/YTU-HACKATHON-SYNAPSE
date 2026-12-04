import { expect, test, type Locator } from '@playwright/test';

async function expectPaused(play: Locator, timeline: Locator) {
  await play.click();
  await expect(play).not.toHaveText('Duraklat');
  const pausePosition = await timeline.inputValue();
  await timeline.evaluate(() => new Promise(resolve => setTimeout(resolve, 300)));
  await expect(timeline).toHaveValue(pausePosition);
  return Number(pausePosition);
}

test.use({ reducedMotion: 'reduce' });

test('kalp yetersizliği atımı sistol seçiliyken devam eder, dolar ve baştan oynatılır', async ({ page }) => {
  await page.goto('./#atlas/failure');
  const model = page.frameLocator('.scanner iframe');
  const play = model.locator('.transport .primary');
  const timeline = model.locator('#phase');
  const position = async () => Number(await timeline.inputValue());

  await model.getByRole('button', { name: 'Sistol sonu', exact: true }).click();
  await expect(timeline).toHaveValue('450');
  await play.click();
  await expect(play).toHaveText('Duraklat');
  await expect.poll(position).toBeGreaterThan(450);
  const pausePosition = await expectPaused(play, timeline);
  await play.click();
  await expect.poll(position).toBeGreaterThan(pausePosition);
  await expect(timeline).toHaveValue('1000', { timeout: 10_000 });
  await expect(play).toHaveText('Atımı tekrarla');

  await play.click();
  await expect.poll(position).toBeLessThan(450);
  await expect(timeline).toHaveValue('1000', { timeout: 10_000 });
  await expect(play).toHaveText('Atımı tekrarla');
});

for (const [id, slider, playLabel] of [
  ['mitral', '.timeline input', 'Oynat'],
  ['aortic', '#phase', 'Atımı oynat'],
]) {
  test(id + ' seçilen evreden başlayarak tam döngüyü sarar', async ({ page }) => {
    await page.goto('./#atlas/' + id);
    const model = page.frameLocator('.scanner iframe');
    const play = model.locator('.transport .play');
    const timeline = model.locator(slider);
    const position = async () => Number(await timeline.inputValue());

    await timeline.fill('720');
    await expect(timeline).toHaveValue('720');
    await expect(play).toHaveText(playLabel);
    await play.click();
    await expect(play).toHaveText('Duraklat');
    await expect.poll(position, { timeout: 8_000 }).toBeLessThan(500);
    await expect.poll(position, { timeout: 8_000 }).toBeGreaterThan(650);
    await expect(play).toHaveText('Duraklat');
    await expectPaused(play, timeline);

    await timeline.fill('1000');
    await play.click();
    await expect.poll(position).toBeLessThan(500);
  });
}

test('aort kılavuzlu çekimi ikinci açının sonuna kadar oynar ve tekrar başlar', async ({ page }) => {
  await page.goto('./#atlas/aortic');
  const model = page.frameLocator('.scanner iframe');
  const play = model.locator('.transport .play');
  const timeline = model.locator('#phase');
  const section = model.getByRole('button', { name: 'Eğik kesit', exact: true });
  const overview = model.getByRole('button', { name: 'Vücutta yeri', exact: true });

  await model.getByRole('button', { name: 'Kılavuzlu çekimi baştan oynat' }).click();
  await expect(section).toHaveAttribute('aria-pressed', 'true', { timeout: 12_000 });
  await expect(play).toHaveText('Duraklat');
  await expectPaused(play, timeline);
  await play.click();
  await expect(timeline).toHaveValue('1000', { timeout: 12_000 });
  await expect(play).toHaveText('Çekimi oynat');

  await play.click();
  await expect(overview).toHaveAttribute('aria-pressed', 'true');
  await expect(timeline).toHaveValue('0');
});
