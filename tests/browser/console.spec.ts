import { expect, test, type Page } from '@playwright/test';
import { selectCase } from './selectCase';

async function upload(page: Page, name: string, contents: string) {
  await page.getByRole('button', { name: 'Veri bağla' }).click();
  await page.getByLabel('Telemetri dosyası').setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(contents) });
}

test('sentetik profiller ölçümleri, dalgayı ve geri bildirimi günceller', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/#telemetri');
  await expect(page.getByRole('heading', { name: 'Dolaşım telemetrisi' })).toBeVisible();
  await expect(page.getByText('Saat bağlantısı yok')).toBeVisible();
  await expect(page.getByText('Sentetik profil')).toBeVisible();
  await expect(page.getByTestId('bpm')).toHaveText('68 atım/dk');
  const line = page.locator('.signal-line');
  const initialShape = await line.getAttribute('d');
  await page.getByRole('button', { name: /Yüksek efor/ }).click();
  await expect(page.getByTestId('bpm')).toHaveText('148 atım/dk');
  await expect(line).not.toHaveAttribute('d', initialShape!);
  await expect(page.locator('.report')).toContainText('+80 atım/dk');
  await page.getByRole('button', { name: /Stres ve uykusuzluk/ }).click();
  await expect(page.getByTestId('bpm')).toHaveText('91 atım/dk');
  await expect(page.locator('canvas[data-engine]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth)).toBeTruthy();
  expect(errors).toEqual([]);
});

test('WebGL kamera, tekerlek ve termal katman kontrolleri çalışır', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#telemetri');
  const lens = page.locator('.lens');
  const canvas = page.locator('canvas[data-engine]');
  await expect(canvas).toBeVisible();
  await page.getByRole('button', { name: 'Arka görünüm' }).click();
  await expect(lens).toHaveAttribute('data-angle', '180');
  await lens.press('ArrowRight');
  await expect(lens).toHaveAttribute('data-angle', '195');
  await lens.hover({ position: { x: 115, y: 90 } });
  await page.mouse.wheel(0, -142);
  await expect(lens).not.toHaveAttribute('data-zoom', '1');
  await page.getByRole('combobox', { name: 'Organ veya bölge' }).selectOption('heart');
  const picture = await canvas.screenshot();
  await page.getByRole('checkbox', { name: 'Termal ısı haritası' }).uncheck();
  await expect(page.getByRole('checkbox', { name: 'Termal ısı haritası' })).not.toBeChecked();
  expect(picture.equals(await canvas.screenshot())).toBe(false);
  await page.getByRole('button', { name: 'Organa yakınlaş' }).click();
  await expect(lens).toHaveAttribute('data-focus', 'true');
  await expect(page.locator('.scanner > .panel-strip h2')).toHaveText('Kalp');
});

test('atlas her iki kapak evresini ve üç kategorinin kesitlerini açar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#atlas/mitral');
  await expect(page.getByRole('heading', { name: 'Patoloji ve Hastalık Atlası' })).toBeVisible();
  await expect(page.locator('path.atlas-flow-back')).toHaveCount(1);
  await page.getByRole('button', { name: 'Diyastol Dolum' }).click();
  await expect(page.locator('path.atlas-flow-back')).toHaveCount(0);
  await selectCase(page, 'aortic', 'Aort darlığı');
  await expect(page.locator('path.atlas-flow[data-narrow="true"]')).toHaveCount(1);
  await selectCase(page, 'aneurysm', 'Anevrizma', 'Tansiyon ve atardamar');
  await expect(page.locator('[data-mechanism="bulge"]')).toBeVisible();
  await selectCase(page, 'stroke', 'İnme', 'Toplardamar ve beyin damarı');
  await expect(page.locator('[data-mechanism="block"]')).toBeVisible();
  await expect(page.locator('.report')).toContainText('112');
});

test('CSV, Apple XML ve EKG örnekleri yalnızca mevcut kanalları gösterir', async ({ page }) => {
  await page.goto('/#telemetri');
  await upload(page, 'nabiz.csv', 'timestamp,bpm\n2026-12-04T12:10:00Z,78\n2026-12-04T12:10:05Z,81');
  await expect(page.getByTestId('bpm')).toHaveText('81 atım/dk');
  await expect(page.getByTestId('nibp')).toContainText('—');
  await expect(page.getByRole('img', { name: 'Nabız zaman serisi' })).toBeVisible();
  await page.getByRole('button', { name: /Yüksek efor/ }).click();
  await page.getByRole('button', { name: 'Dosya kaydına dön' }).click();
  await expect(page.getByTestId('bpm')).toHaveText('81 atım/dk');
  await upload(page, 'export.xml', '<HealthData><Record type="HKQuantityTypeIdentifierHeartRate" startDate="2026-12-04 12:00:00 +0300" value="93"/></HealthData>');
  await expect(page.getByTestId('bpm')).toHaveText('93 atım/dk');
  await upload(page, 'elektrik.json', JSON.stringify([
    { timestamp: '2026-12-04T12:00:00Z', ecg: 0.12 },
    { timestamp: '2026-12-04T12:00:00.010Z', ecg: .43 },
  ]));
  await expect(page.getByRole('img', { name: 'Kayıtlı EKG' })).toBeVisible();
  await expect(page.getByTestId('bpm')).toContainText('—');
  await upload(page, 'bad.json', '{');
  await expect(page.getByRole('alert')).toContainText('JSON okunamadı');
  await page.getByRole('button', { name: 'Kapat' }).click();
  await expect(page.getByRole('img', { name: 'Kayıtlı EKG' })).toBeVisible();
});

test('WebGL kullanılamazsa kesit ve Canvas görünümü açılır', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
  await page.goto('/#telemetri');
  await expect(page.locator('canvas.anatomy-fallback')).toBeVisible();
  await expect(page.getByText('Canvas görünümü')).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Termal ısı haritası' })).toBeDisabled();
  await page.goto('/#atlas/pad');
  await expect(page.locator('.scanner video')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Periferik arter hastalığı şematik kesiti' })).toBeVisible();
});

test('her vaka kendi karşılaştırmasını ve anatomik sözlüğünü açar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
  await page.goto('/#atlas/mitral');
  const reading = page.getByRole('region', { name: 'Vaka incelemesi' });
  for (const [id, title, term] of [
    ['mitral', 'Mitral kapak yetersizliği', 'Cuspis posterior'],
    ['aortic', 'Aort kapağı darlığı', 'Valva aortae'],
    ['coronary', 'Koroner arter hastalığı', 'Arteria coronaria sinistra'],
    ['infarction', 'Akut miyokart enfarktüsü', 'Myocardium'],
    ['failure', 'Düşük ejeksiyon fraksiyonlu kalp yetersizliği', 'Ventriculus sinister'],
    ['arrhythmia', 'Atriyal fibrilasyon', 'Nodus atrioventricularis'],
    ['congenital', 'Ventriküler septal defekt', 'Septum interventriculare'],
    ['hypertension', 'Arteriyel hipertansiyon', 'Aorta'],
    ['atherosclerosis', 'Ateroskleroz', 'Tunica intima'],
    ['pad', 'Periferik arter hastalığı', 'Arteria femoralis'],
    ['aneurysm', 'Abdominal aort anevrizması', 'Bifurcatio aortae'],
    ['varicose', 'Alt ekstremite varisleri', 'Vena saphena magna'],
    ['venous', 'Kronik venöz yetersizlik', 'Subcutis'],
    ['dvt', 'Derin ven trombozu', 'Vena cava inferior'],
    ['stroke', 'Akut iskemik inme', 'Cortex cerebri'],
  ]) {
    await page.evaluate((key) => { location.hash = 'atlas/' + key; }, id);
    await expect(reading.getByRole('heading', { name: title })).toBeVisible();
    await expect(reading.getByText('Sağlıklı dolaşım')).toBeVisible();
    await reading.locator('summary').press('Enter');
    await expect(reading.locator('dt[lang="la"]').filter({ hasText: term })).toBeVisible();
    const clinical = reading.getByRole('region', { name: 'Klinik değerlendirme' });
    await expect(clinical.locator('dl > dd')).toHaveCount(5);
    for (const text of await clinical.locator('dl > dd').allTextContents()) {
      expect(text.length).toBeGreaterThan(100);
    }
    expect(await clinical.getByRole('link').count()).toBeGreaterThanOrEqual(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth)).toBeTruthy();
  }
});
