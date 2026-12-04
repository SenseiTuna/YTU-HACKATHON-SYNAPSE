import { expect, test } from '@playwright/test';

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
    const recording = await page.getByRole('link', { name: 'Sessiz kayıt' }).getAttribute('href');
    const metadata = await page.request.head(new URL(recording!, page.url()).href);
    expect(metadata.status()).toBe(200);
    expect(metadata.headers()['content-type']).toMatch(/^video\//);
    const trigger = page.getByRole('button', { name: 'Modeli incele' });
    await trigger.click();
    const dialog = page.getByRole('dialog');
    const frame = dialog.frameLocator('iframe');
    await expect(frame.getByRole('heading', { name: title, exact: true, level: 1 })).toBeVisible();
    await expect(frame.locator('canvas[data-engine]').first()).toBeVisible();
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
    await dialog.getByRole('button', { name: 'Modeli kapat' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(errors).toEqual([]);
  });
}
