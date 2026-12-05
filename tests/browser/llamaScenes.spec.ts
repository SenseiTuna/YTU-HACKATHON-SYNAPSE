import { expect, test } from '@playwright/test';

test('asistanın Parkinson bağlantısı aynı hologramda eşlenmiş nigrostriatal görünümü açar', async ({ page }) => {
  await page.goto('./#atlas/organ/brain/parkinson?sahne=parkinson-pathway');
  const frame = page.frameLocator('.scanner iframe');
  const comparison = frame.locator('.parkinson-specimens');
  await expect(comparison).toHaveAttribute('data-view', 'pathway');
  await expect(comparison).toHaveAttribute('data-loss', '1');
  await expect(comparison.locator('canvas')).toHaveCount(2);
  await frame.getByRole('button', { name: 'Oynat', exact: true }).click();
  await expect(comparison).toHaveAttribute('data-playing', 'true');
});

test('aort sahne bağlantısı kapak kesitini açar ve farklı modele uygulanmaz', async ({ page }) => {
  await page.goto('./#atlas/aortic?sahne=aortic-valve');
  const frame = page.frameLocator('.scanner iframe');
  await expect(frame.getByRole('button', { name: 'Eğik kesit', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(frame.locator('canvas')).toHaveCount(2);
  await page.goto('./#atlas/organ/brain/parkinson?sahne=aortic-valve');
  await expect(page.locator('.scanner iframe')).not.toHaveAttribute('src', /scene=/);
});
