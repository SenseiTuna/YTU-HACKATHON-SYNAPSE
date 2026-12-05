import { expect, test } from '@playwright/test';

test('asistanın Parkinson bağlantısı aynı hologramda eşlenmiş nigrostriatal görünümü açar', async ({ page }) => {
  await page.goto('./#atlas/organ/brain/parkinson?sahne=parkinson-pathway');
  const frame = page.frameLocator('.scanner iframe');
  const comparison = frame.locator('.parkinson-specimens');
  await expect(comparison).toHaveAttribute('data-view', 'pathway');
  await expect(comparison).toHaveAttribute('data-loss', '1');
  await expect(comparison.locator('canvas')).toHaveCount(2);
  await expect(comparison).toHaveAttribute('data-impulsing', 'true');
  await expect(comparison).not.toHaveAttribute('data-phase', '0.42');
});

test('sistit odağı doğrudan mesane kesitinde hareket eder; azaltılmış hareket ayarında bekler', async ({ page }) => {
  await page.goto('./#atlas/organ/bladder/uti?sahne=uti-bladder');
  await expect(page.locator('.model-focus-caption')).toContainText('Mesane duvarı');
  const frame = page.frameLocator('.scanner iframe');
  const model = frame.locator('[data-site="cystitis"]');
  await expect(model).toHaveAttribute('data-detail', '1');
  await expect.poll(async () => Number(await model.getAttribute('data-time'))).toBeGreaterThan(0.1);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(model).toHaveAttribute('data-detail', '1');
  await expect(model).toHaveAttribute('data-time', '0');
  await expect(frame.getByRole('button', { name: 'Oynat', exact: true })).toBeVisible();
});

test('aort sahne bağlantısı kapak kesitini açar ve farklı modele uygulanmaz', async ({ page }) => {
  await page.goto('./#atlas/aortic?sahne=aortic-valve');
  const frame = page.frameLocator('.scanner iframe');
  await expect(frame.getByRole('button', { name: 'Eğik kesit', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(frame.locator('canvas')).toHaveCount(2);
  await page.goto('./#atlas/organ/brain/parkinson?sahne=aortic-valve');
  await expect(page.locator('.scanner iframe')).not.toHaveAttribute('src', /scene=/);
});
