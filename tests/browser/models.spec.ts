import { expect, test } from '@playwright/test';
import { selectCase } from './selectCase';

const models = [
  ['mitral', 'Mitral kapak yetersizliği', 'Parçacıklar'],
  ['aortic', 'Aort kapağı darlığı', 'Akım'],
  ['coronary', 'Koroner arter hastalığı', 'Akış izleri'],
  ['infarction', 'Akut miyokart enfarktüsü', 'Etiketler'],
  ['failure', 'Sol karıncığın atımı', 'Gri tonlar'],
  ['arrhythmia', 'Atriyal fibrilasyon', 'Elektriksel uyarılar'],
  ['congenital', 'Ventriküler septal defekt', 'Parçacıklar'],
  ['hypertension', 'Arteriyel hipertansiyon', 'Kesit kılavuzu'],
];

for (const [id, title, control] of models) {
  test(id + ' atlas içinden açılır ve model kontrolü çalışır', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./#atlas/' + id);
    const stage = page.locator('.scanner');
    const frame = stage.frameLocator('iframe');
    await expect(frame.locator('h1')).toHaveText(title);
    await expect(frame.locator('canvas[data-engine]').first()).toBeVisible();
    await expect(page.locator('.lens, dialog[open]')).toHaveCount(0);
    if (id === 'hypertension') {
      const checkbox = frame.getByRole('checkbox', { name: control });
      const checked = await checkbox.isChecked();
      await checkbox.setChecked(!checked);
      await expect(checkbox).toBeChecked({ checked: !checked });
    } else {
      const toggle = frame.getByRole('button', { name: control, exact: true });
      const previous = await toggle.getAttribute('aria-pressed');
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-pressed', previous === 'true' ? 'false' : 'true');
    }
    await expect.poll(() => frame.locator('html').evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(2);
    await stage.getByRole('button', { name: 'Sessiz kayıt' }).click();
    const video = stage.locator('video');
    await expect(video).toBeVisible();
    const metadata = await page.request.head(new URL((await video.getAttribute('src'))!, page.url()).href);
    expect(metadata.headers()['content-type']).toMatch(/^video\//);
    await stage.getByRole('button', { name: '3B modele dön' }).click();
    await expect(frame.locator('canvas[data-engine]').first()).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('vaka değişimi sahneyi değiştirir ve hologram kamerası tekrar çalışır', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#atlas/mitral');
  await selectCase(page, 'aortic', 'Aort darlığı');
  await expect(page.frameLocator('.scanner iframe').locator('h1')).toHaveText('Aort kapağı darlığı');
  await selectCase(page, 'dvt', 'Derin ven trombozu', 'Toplardamar ve beyin damarı');
  await expect(page.frameLocator('.scanner iframe').locator('canvas[data-engine]').first()).toBeVisible();
  await page.getByRole('link', { name: 'Canlı telemetri ve saat' }).click();
  const lens = page.locator('.lens');
  await expect(page.locator('.scanner iframe')).toHaveCount(0);
  await lens.hover({ position: { x: 100, y: 80 } });
  await page.mouse.wheel(0, -120);
  await expect(lens).not.toHaveAttribute('data-zoom', '1');
});
