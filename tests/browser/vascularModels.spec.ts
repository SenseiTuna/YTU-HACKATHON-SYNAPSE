import { expect, test } from '@playwright/test';

const clips = [
  { id: 'atherosclerosis', play: '[aria-label="Plak gelişimi oynat veya duraklat"]', slider: 'label:has-text("Plak gelişimi") input', end: '1' },
  { id: 'aneurysm', play: '[aria-label="Çekimi baştan oynat"]', slider: 'label:has-text("Kesit düzlemi") input', end: '100' },
  { id: 'varicose', play: 'button.play', slider: '#case-phase', end: '1000' },
  { id: 'venous', play: 'button.primary', slider: '#timeline', end: '1000' },
  { id: 'dvt', play: '.transport button:first-of-type', slider: '[aria-label="Model zamanı"]', end: '12' },
  { id: 'stroke', play: 'button.play', slider: '#cycle', end: '1' },
];

test('ateroskleroz seçiminde plak gelişimi kendiliğinden tamamlanır', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./#atlas/atherosclerosis');
  const frame = page.frameLocator('.scanner iframe');
  const growth = frame.getByRole('slider', { name: 'Plak gelişimi' });
  await expect.poll(async () => Number(await growth.inputValue())).toBeLessThan(0.9);
  await expect(growth).toHaveValue('1', { timeout: 30_000 });
  await expect(frame.getByRole('button', { name: 'Kan geçişi oynat veya duraklat' })).toHaveAttribute('aria-pressed', 'true');
});

for (const { id, play, slider, end } of clips) {
  test(id + ' hologram alanında son kareye kadar oynar', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./#atlas/' + id);
    const frame = page.frameLocator('.scanner iframe');
    await expect(frame.locator('canvas').first()).toBeVisible();
    await frame.locator(play).click();
    await expect.poll(async () => Number(await frame.locator(slider).inputValue())).toBeLessThan(Number(end));
    await expect(frame.locator(slider)).toHaveValue(end, { timeout: 30_000 });
    await expect.poll(() => frame.locator('html').evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(2);
  });
}

test('periferik arter hastalığında ardışık adım döngüleri oynar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#atlas/pad');
  const frame = page.frameLocator('.scanner iframe');
  await frame.getByRole('button', { name: 'Oynat', exact: true }).click();
  const time = frame.getByRole('slider', { name: 'Model zamanı' });
  for (let cycle = 0; cycle < 2; cycle++) {
    await expect.poll(async () => Number(await time.inputValue()), { intervals: [65] }).toBeGreaterThan(.7);
    await expect.poll(async () => Number(await time.inputValue()), { intervals: [65] }).toBeLessThan(.3);
  }
});
