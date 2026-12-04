import { expect, test, type Page } from '@playwright/test';

async function upload(page: Page, name: string, contents: string) {
  await page.getByRole('button', { name: 'Kayıt yükle', exact: true }).click();
  await page.getByLabel('Nabız kayıt dosyası').setInputFiles({
    name, mimeType: name.endsWith('.json') ? 'application/json' : 'text/csv', buffer: Buffer.from(contents),
  });
}

test('örnek kayıtta grafik, saat ve model temposu aynı ölçümü izler', async ({ page, isMobile }, info) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByText('Örnek kayıt · sentetik')).toBeVisible();
  await expect(page.getByText('Saat bağlı değil')).toBeVisible();
  const stage = page.locator('.stage-space');
  const graph = page.getByRole('slider', { name: 'Nabız grafiğinde zaman seç' });
  await expect(page.getByTestId('selected-bpm')).toHaveText('72');
  await expect(stage).toHaveAttribute('data-bpm', '72');
  await expect(page.getByRole('button', { name: 'Kalbi incele' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('nabiz.png'), fullPage: true });
  const chartBox = await graph.boundingBox();
  const modelBox = await stage.boundingBox();
  expect(chartBox).toBeTruthy();
  expect(isMobile ? modelBox!.y < chartBox!.y : modelBox!.x < chartBox!.x).toBeTruthy();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  if (isMobile) {
    await graph.scrollIntoViewIfNeeded();
    await graph.tap({ position: { x: chartBox!.width / 2, y: chartBox!.height / 2 } });
  } else {
    await graph.click({ position: { x: chartBox!.width / 2, y: chartBox!.height / 2 } });
  }
  const value = await page.getByTestId('selected-bpm').innerText();
  expect(Number(value)).toBeGreaterThan(95);
  await expect(stage).toHaveAttribute('data-bpm', value);
  await expect(graph).toHaveAttribute('aria-valuetext', new RegExp(value + ' BPM'));
  await graph.press('Home');
  await expect(page.getByTestId('selected-bpm')).toHaveText('72');
  await page.getByRole('button', { name: 'Yürüyüş', exact: true }).click();
  await expect(graph).toHaveAttribute('aria-valuenow', '180');
  await page.getByRole('button', { name: 'Kaydı oynat' }).click();
  await expect.poll(async () => Number(await graph.getAttribute('aria-valuenow'))).toBeGreaterThan(180);
  await page.getByRole('button', { name: 'Kaydı duraklat' }).click();
  await expect(page.getByRole('button', { name: 'Kaydı oynat' })).toBeVisible();
  await page.getByRole('button', { name: 'Kalbi incele' }).click();
  await expect(stage).toHaveAttribute('data-view', 'heart');
  await page.getByRole('button', { name: 'Kalp atımını duraklat' }).click();
  await expect(stage).toHaveAttribute('data-animated', 'false');
  await stage.press('ArrowRight');
  await expect(page.getByText('Serbest görünüm')).toBeVisible();
  await page.getByRole('button', { name: 'Ön görünüme dön' }).click();
  await expect(page.getByText('Ön görünüm', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Modeli büyüt' }).click();
  await expect(page.getByRole('dialog', { name: 'Anatomi modeli' })).toBeVisible();
  await page.getByRole('button', { name: 'Küçült' }).click();
  expect(errors).toEqual([]);
});

test('tekerlek modelin kamerasını ölçekler ve model dışında sayfa kayar', async ({ page, isMobile }) => {
  if (isMobile) await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
  await page.goto('/');
  const host = page.locator('.model-host');
  const scale = page.locator('.camera-scale');
  await expect(page.getByRole('button', { name: 'Böbrekleri incele' })).toBeVisible();
  const organGap = () => host.evaluate((element) => {
    const y = (system: string) => element.querySelector(`[data-system="${system}"]`)!.getBoundingClientRect().top;
    return y('urinary') - y('respiratory');
  });
  const dispatchWheel = (options: WheelEventInit) => host.evaluate((element, init) => {
    const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init });
    element.dispatchEvent(event);
    return event.defaultPrevented;
  }, options);

  await host.hover({ position: { x: 22, y: 70 } });
  const initialScroll = await page.evaluate(() => scrollY);
  const initialGap = await organGap();
  await page.mouse.wheel(0, -100);
  await expect.poll(organGap).toBeGreaterThan(initialGap * 1.025);
  await page.mouse.wheel(0, 100);
  await expect(scale).toContainText('%100');
  await expect.poll(organGap).toBeCloseTo(initialGap, 0);
  expect(await page.evaluate(() => scrollY)).toBe(initialScroll);
  expect(await dispatchWheel({ deltaY: -32, ctrlKey: true })).toBe(false);
  expect(await dispatchWheel({ deltaX: 50, deltaY: 2 })).toBe(false);
  await expect(scale).toContainText('%100');

  expect(await dispatchWheel({ deltaY: -3, deltaMode: 1 })).toBe(true);
  await expect.poll(organGap).toBeGreaterThan(initialGap * 1.04);
  for (let i = 0; i < 4; i++) await dispatchWheel({ deltaY: -1, deltaMode: 2 });
  await expect(page.getByRole('button', { name: 'Yakınlaştır', exact: true })).toBeDisabled();
  await expect(scale).toContainText('%180');
  expect(await dispatchWheel({ deltaY: -100 })).toBe(false);
  for (let i = 0; i < 5; i++) await dispatchWheel({ deltaY: 1, deltaMode: 2 });
  await expect(page.getByRole('button', { name: 'Uzaklaştır', exact: true })).toBeDisabled();
  await expect(scale).toContainText('%70');
  expect(await dispatchWheel({ deltaY: 100 })).toBe(false);
  await page.getByRole('button', { name: 'Ön görünüme dön' }).click();
  await expect(scale).toContainText('%100');

  await page.getByRole('heading', { name: 'Anatomi laboratuvarı' }).hover();
  const outsideScroll = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 160);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(outsideScroll);
  await expect(scale).toContainText('%100');
});

test('CSV ve JSON tarayıcıda işlenir, hatalı dosya mevcut kaydı korur', async ({ page }) => {
  const transmitted: string[] = [];
  page.on('request', request => { if (request.method() !== 'GET') transmitted.push(request.url()); });
  await page.goto('/');
  await upload(page, 'nabiz.csv', 'timestamp,bpm\n2026-12-04T12:00:00Z,78\n2026-12-04T12:00:02Z,84');
  await expect(page.getByText('Yüklenen kayıt', { exact: true })).toBeVisible();
  const graph = page.getByRole('slider', { name: 'Nabız grafiğinde zaman seç' });
  await graph.press('End');
  await expect(page.getByTestId('selected-bpm')).toHaveText('84');
  await expect(page.locator('.stage-space')).toHaveAttribute('data-bpm', '84');
  await page.getByRole('link', { name: 'Hastalık Atlası', exact: true }).click();
  await page.locator('a[href="#atlas/mitral"]').click();
  await expect(page.getByLabel('Vaka seç')).toHaveValue('mitral');
  await page.getByRole('link', { name: 'Benim Nabzım', exact: true }).click();
  await expect(page.getByText('Yüklenen kayıt', { exact: true })).toBeVisible();
  await expect(page.getByTestId('selected-bpm')).toHaveText('84');
  await upload(page, 'aralik.json', JSON.stringify([
    { timestamp: '2026-12-04T13:00:00Z', bpm: 91 },
    { timestamp: '2026-12-04T13:00:03Z', bpm: 92 },
    { timestamp: '2026-12-04T13:03:00Z', bpm: 96 },
  ]));
  await expect(page.getByText(/1 ölçüm boşluğu/)).toBeVisible();
  const box = await graph.boundingBox();
  await graph.click({ position: { x: box!.width / 2, y: box!.height / 2 } });
  await expect(page.getByText('Seçilen aralıkta ölçüm yok.')).toBeVisible();
  await expect(page.getByTestId('selected-bpm')).toHaveText('—');
  await expect(page.locator('.stage-space')).toHaveAttribute('data-bpm', '');
  await graph.press('End');
  for (const [name, text, issue] of [
    ['bozuk.json', '{', /JSON okunamadı/],
    ['zaman.csv', 'timestamp,bpm\ngeçersiz,82', /zaman damgası/],
    ['eksik.csv', 'timestamp,bpm\n2026-12-04T12:00:00Z,', /BPM değeri eksik/],
    ['bos.csv', '', /boş/i],
  ] as const) {
    await upload(page, name, text);
    await expect(page.getByRole('alert')).toHaveText(issue);
    await page.getByRole('button', { name: 'Kapat', exact: true }).click();
    await expect(page.getByTestId('selected-bpm')).toHaveText('96');
  }
  expect(transmitted).toEqual([]);
});

test('altı vaka ve evrede tahmin, karşılaştırma ve kaynaklı ders', async ({ page, isMobile }, info) => {
  await page.goto('/#atlas/mitral');
  const caseSelect = page.getByLabel('Vaka seç');
  const muse = page.getByRole('button', { name: 'Açıklamayı göster' });
  for (const id of ['normal', 'aortic', 'mitral']) {
    await caseSelect.selectOption(id);
    for (const phase of ['Dolum', 'Pompalama']) {
      await page.getByRole('button', { name: phase, exact: true }).click();
      await expect(page.locator('path.atlas-flow')).toHaveCount(0);
      await expect(page.locator('.atlas-result')).toHaveCount(0);
      await expect(page.locator('.muse-explanation')).toHaveCount(0);
      await expect(muse).toBeDisabled();
      const answers = page.locator('.atlas-options button');
      await answers.nth(phase === 'Pompalama' && id === 'mitral' ? 1 : 0).click();
      await expect(page.getByText('Doğru tahmin!')).toBeVisible();
      await expect(page.locator('path.atlas-flow-back')).toHaveCount(id === 'mitral' && phase === 'Pompalama' ? 1 : 0);
      const diagrams = id === 'normal' ? 1 : 2;
      await expect(page.locator('path.atlas-flow:not(.atlas-flow-back)')).toHaveCount(diagrams);
      await muse.click();
      await expect(page.getByText('Hazır ders açıklaması', { exact: true }).first()).toBeVisible();
      await expect(page.locator('.muse-explanation a')).toHaveAttribute('href', /^https:/);
      if (id === 'mitral' && phase === 'Pompalama') {
        if (isMobile) {
          await page.getByRole('button', { name: 'Normal', exact: true }).click();
          await expect(page.locator('.atlas-diagram:visible')).toHaveCount(1);
          await page.getByRole('button', { name: 'Seçili vaka', exact: true }).click();
          await expect(page.getByRole('button', { name: phase, exact: true })).toHaveAttribute('aria-pressed', 'true');
        }
        await page.screenshot({ path: info.outputPath('atlas.png'), fullPage: true });
      }
      await page.getByRole('button', { name: 'Tekrar dene' }).click();
      await expect(page.locator('path.atlas-flow')).toHaveCount(0);
    }
  }
  await page.locator('.atlas-options button').first().click();
  await expect(page.locator('.atlas-result')).toContainText('sol kulakçığa');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});

test('organ seçimi ve sistem kataloğu dört kalp dışı derse bağlanır', async ({ page, isMobile }, info) => {
  await page.goto('/');
  await expect(page.getByLabel('Anatomi katmanı')).toHaveValue('all');
  const organs = [
    { system: 'respiratory', organ: 'Akciğerleri incele', title: 'Astım', answer: 0 },
    { system: 'nervous', organ: 'Beyni incele', title: 'Multipl skleroz', answer: 1 },
    { system: 'urinary', organ: 'Böbrekleri incele', title: 'Böbrek taşı', answer: 1 },
    { system: 'digestive', organ: 'Mideyi incele', title: 'Gastroözofageal reflü', answer: 0 },
  ];
  for (const { system, organ, title, answer } of organs) {
    await page.getByLabel('Anatomi katmanı').selectOption(system);
    const organMarker = page.getByRole('button', { name: organ, exact: true });
    if (isMobile) await organMarker.tap();
    else await organMarker.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.getByRole('button', { name: 'Açıklamayı göster' })).toBeDisabled();
    await expect(page.locator('path.system-arrow')).toHaveCount(0);
    await expect(page.locator('.system-result')).toHaveCount(0);
    await page.locator('.system-options button').nth(answer).click();
    await expect(page.getByText('Doğru tahmin!')).toBeVisible();
    await page.getByRole('button', { name: 'Açıklamayı göster' }).click();
    await expect(page.locator('.muse-explanation')).toBeVisible();
    if (isMobile) {
      await page.getByRole('button', { name: 'Normal', exact: true }).click();
      await expect(page.locator('.system-diagram:visible')).toHaveCount(1);
      await page.getByRole('button', { name: 'Vaka', exact: true }).click();
    }
    if (system === 'respiratory') {
      await expect(page.getByText('Dar lümen çapı')).toBeVisible();
      await expect(page.locator('path.system-arrow')).toHaveCount(0);
    } else if (system === 'digestive') {
      await expect(page.locator('path.system-arrow-back')).toHaveAttribute('marker-end', /-back\)/);
    }
    await page.getByRole('button', { name: 'Tekrar dene' }).click();
    await expect(page.locator('.system-result')).toHaveCount(0);
    await page.getByRole('link', { name: 'Benim Nabzım', exact: true }).click();
  }
  await page.getByRole('link', { name: 'Hastalık Atlası', exact: true }).click();
  await expect(page.locator('.directory-card')).toHaveCount(7);
  await page.screenshot({ path: info.outputPath('katalog.png'), fullPage: true });
  await page.getByRole('link', { name: 'Sinir sistemi', exact: true }).click();
  await expect(page.locator('.directory-card')).toHaveCount(1);
  await page.getByRole('searchbox').fill('MS');
  await expect(page.locator('.directory-card')).toContainText('Multipl skleroz');
  await page.getByRole('searchbox').fill('xxxxx');
  await expect(page.getByText('Eşleşen ders bulunamadı')).toBeVisible();
  await page.getByRole('button', { name: 'Aramayı temizle' }).click();
  await expect(page.locator('.directory-card')).toHaveCount(7);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});

test('azaltılmış hareket ve WebGL yedeği ile ders açılır', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
  await page.goto('/');
  await expect(page.locator('[data-atlas-renderer="canvas"] canvas')).toBeVisible();
  await expect(page.locator('.stage-space')).toHaveAttribute('data-animated', 'false');
  await page.getByRole('button', { name: 'Kalbi incele' }).click();
  await expect(page.locator('.stage-space')).toHaveAttribute('data-view', 'heart');
  await page.getByRole('button', { name: 'Ders rehberi', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Ders kaynakları');
  await page.getByRole('button', { name: 'Anladım' }).click();
});

test('ders döngüsü durdurulur ve vakanın evresi elle korunur', async ({ page }) => {
  await page.goto('/#atlas/aortic');
  await page.getByRole('button', { name: 'Döngüyü oynat' }).click();
  await expect(page.getByRole('button', { name: 'Dolum', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Döngüyü duraklat' }).click();
  await expect(page.getByRole('button', { name: 'Döngüyü oynat' })).toBeVisible();
  await page.getByLabel('Vaka seç').selectOption('mitral');
  await expect(page).toHaveURL(/#atlas\/mitral$/);
  await expect(page.getByRole('button', { name: 'Dolum', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('path.atlas-flow')).toHaveCount(0);
  await page.getByRole('button', { name: 'Döngüyü oynat' }).click();
  await page.locator('.atlas-options button').first().click();
  await expect(page.getByRole('button', { name: 'Döngüyü oynat' })).toBeVisible();
  await expect(page.getByText('Doğru tahmin!')).toBeVisible();
});
