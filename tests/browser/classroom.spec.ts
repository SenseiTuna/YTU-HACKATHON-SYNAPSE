import { expect, test, type Page } from '@playwright/test';

async function upload(page: Page, name: string, contents: string) {
  await page.getByRole('button', { name: 'Kayıt yükle', exact: true }).click();
  await page.getByLabel('Nabız kayıt dosyası').setInputFiles({
    name, mimeType: name.endsWith('.json') ? 'application/json' : 'text/csv', buffer: Buffer.from(contents),
  });
}

async function canvasFrame(page: Page) {
  const canvas = page.locator('.model-host canvas');
  await expect(canvas).toBeVisible();
  return canvas.screenshot({ animations: 'disabled' });
}

async function pixelDifference(page: Page, first: Buffer, second: Buffer) {
  return page.evaluate(async ([a, b]) => {
    async function decode(data: string) {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width; canvas.height = image.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0);
      return { pixels: context.getImageData(0, 0, canvas.width, canvas.height).data, width: canvas.width, height: canvas.height };
    }
    const left = await decode(a); const right = await decode(b);
    if (left.width !== right.width || left.height !== right.height) return 1;
    let changed = 0;
    for (let i = 0; i < left.pixels.length; i += 4) {
      if (Math.max(Math.abs(left.pixels[i] - right.pixels[i]), Math.abs(left.pixels[i + 1] - right.pixels[i + 1]), Math.abs(left.pixels[i + 2] - right.pixels[i + 2])) > 10) changed++;
    }
    return changed / (left.width * left.height);
  }, [first.toString('base64'), second.toString('base64')]);
}

async function expectCanvasMotion(page: Page, moving: boolean) {
  await page.waitForTimeout(moving ? 150 : 350);
  const marker = page.locator('.anatomy-marker[data-system="left-ventricle"]');
  const markerStart = await marker.boundingBox();
  const first = await canvasFrame(page);
  await page.waitForTimeout(500);
  const second = await canvasFrame(page);
  const difference = await pixelDifference(page, first, second);
  console.log(`canvas ${moving ? 'playing' : 'paused'} significant pixel ratio: ${difference}`);
  if (moving) expect(difference, 'Visible pixels should change while playing').toBeGreaterThan(0.0005);
  else {
    expect(difference, 'Paused pixels should remain stable').toBeLessThan(0.002);
    const markerEnd = await marker.boundingBox();
    expect(Math.abs(markerEnd!.y - markerStart!.y)).toBeLessThan(0.5);
  }
}

async function expectContraction(page: Page) {
  const marker = page.locator('.anatomy-marker[data-system="left-ventricle"]');
  await expect(marker).toBeVisible();
  const positions: number[] = [];
  for (let i = 0; i < 12; i++) {
    positions.push((await marker.boundingBox())!.y);
    await page.waitForTimeout(110);
  }
  expect(Math.max(...positions) - Math.min(...positions), 'Ventricle projection should move as the heart contracts').toBeGreaterThan(0.4);
}

test('örnek kayıt, zaman seçimi ve kalp temposu aynı BPM değerini kullanır', async ({ page, isMobile }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByText('Örnek kayıt · sentetik')).toBeVisible();
  await expect(page.getByText('Saat bağlı değil')).toBeVisible();
  const stage = page.locator('.stage-space');
  const graph = page.getByRole('slider', { name: 'Nabız grafiğinde zaman seç' });
  await expect(page.getByTestId('selected-bpm')).toHaveText('72');
  await expect(stage).toHaveAttribute('data-bpm', '72');
  const chartBox = await graph.boundingBox();
  const modelBox = await stage.boundingBox();
  expect(chartBox).toBeTruthy(); expect(modelBox).toBeTruthy();
  expect(isMobile ? modelBox!.y < chartBox!.y : modelBox!.x < chartBox!.x).toBeTruthy();
  await graph.scrollIntoViewIfNeeded();
  await graph.click({ position: { x: chartBox!.width / 2, y: chartBox!.height / 2 } });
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
  await page.getByRole('button', { name: 'Kalbi incele' }).click();
  await expect(stage).toHaveAttribute('data-view', 'heart');
  await page.getByRole('button', { name: 'Kalp atımını duraklat' }).click();
  await expect(stage).toHaveAttribute('data-animated', 'false');
  await stage.press('ArrowRight');
  await expect(page.getByText('Serbest görünüm')).toBeVisible();
  await page.getByRole('button', { name: 'Ön görünüme dön' }).click();
  await page.getByRole('button', { name: 'Modeli büyüt' }).click();
  await expect(page.getByRole('dialog', { name: 'Anatomi modeli' })).toBeVisible();
  await page.getByRole('button', { name: 'Küçült' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  expect(errors).toEqual([]);
});

test('tekerlek ve klavye model kamerasını, sınırlarını ve sayfa kaydırmayı korur', async ({ page }) => {
  await page.goto('/');
  const host = page.locator('.model-host');
  const scale = page.locator('.camera-scale');
  await expect(page.getByRole('button', { name: 'Kalbi incele' })).toBeVisible();
  const dispatch = (options: WheelEventInit) => host.evaluate((element, init) => {
    const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init });
    element.dispatchEvent(event); return event.defaultPrevented;
  }, options);
  await host.hover({ position: { x: 22, y: 70 } });
  const beforeScroll = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, -100);
  await expect(scale).not.toContainText('%100');
  expect(await page.evaluate(() => scrollY)).toBe(beforeScroll);
  await page.getByRole('button', { name: 'Ön görünüme dön' }).click();
  await page.getByRole('heading', { name: 'Dolaşım görünümü' }).hover();
  await page.mouse.wheel(0, 160);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(beforeScroll);
  await page.getByRole('button', { name: 'Ön görünüme dön' }).scrollIntoViewIfNeeded();
  expect(await dispatch({ deltaY: -3, deltaMode: 1 })).toBe(true);
  await expect(scale).not.toContainText('%100');
  expect(await dispatch({ deltaY: -32, ctrlKey: true })).toBe(false);
  expect(await dispatch({ deltaX: 50, deltaY: 2 })).toBe(false);
  for (let i = 0; i < 6; i++) await dispatch({ deltaY: -1, deltaMode: 2 });
  await expect(scale).toContainText('%180');
  expect(await dispatch({ deltaY: -100 })).toBe(false);
  for (let i = 0; i < 6; i++) await dispatch({ deltaY: 1, deltaMode: 2 });
  await expect(scale).toContainText('%70');
  expect(await dispatch({ deltaY: 100 })).toBe(false);
  await page.getByRole('button', { name: 'Ön görünüme dön' }).click();
  await expect(scale).toContainText('%100');
  await page.locator('.stage-space').press('ArrowRight');
  await expect(page.getByText('Serbest görünüm')).toBeVisible();
});

test('CSV ve JSON tarayıcıda işlenir, bozuk kayıt eski veriyi korur', async ({ page }) => {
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
  await expect(page.locator('.stage-space')).toHaveAttribute('data-bpm', '');
  await page.getByRole('link', { name: 'Benim Nabzım', exact: true }).click();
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
  await graph.press('End');
  for (const [name, contents, issue] of [
    ['bozuk.json', '{', /JSON okunamadı/],
    ['zaman.csv', 'timestamp,bpm\ngeçersiz,82', /zaman damgası/],
    ['eksik.csv', 'timestamp,bpm\n2026-12-04T12:00:00Z,', /BPM değeri eksik/],
    ['bos.csv', '', /boş/i],
  ] as const) {
    await upload(page, name, contents);
    await expect(page.getByRole('alert')).toHaveText(issue);
    await page.getByRole('button', { name: 'Kapat', exact: true }).click();
    await expect(page.getByTestId('selected-bpm')).toHaveText('96');
  }
  expect(transmitted).toEqual([]);
});

for (const backend of ['webgl', 'canvas'] as const) {
  test(`3B kalp ${backend} ile başlar, durur ve yeniden hareket eder`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    if (backend === 'canvas') await page.addInitScript(() => {
      Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined });
      Object.defineProperty(window, 'WebGLRenderingContext', { value: undefined });
    });
    await page.goto('/#atlas/mitral');
    await expect(page.locator('[data-atlas-renderer]')).toHaveAttribute('data-atlas-renderer', backend);
    await expect(page.getByRole('button', { name: 'Döngüyü duraklat' })).toBeVisible();
    await expect(page.locator('.atlas-observation')).toBeVisible();
    await expect(page.locator('.atlas-options button')).toHaveCount(0);
    await expectCanvasMotion(page, true);
    await expectContraction(page);
    await page.getByRole('button', { name: 'Döngüyü duraklat' }).click();
    await expectCanvasMotion(page, false);
    await page.getByRole('button', { name: 'Döngüyü oynat' }).click();
    await expectCanvasMotion(page, true);
    if (backend === 'webgl') {
      await page.getByRole('button', { name: 'Modeli büyüt' }).click();
      await page.getByRole('button', { name: 'Animasyonu duraklat' }).click();
      await expectCanvasMotion(page, false);
      await page.getByRole('button', { name: 'Animasyonu oynat' }).click();
      await expectCanvasMotion(page, true);
      await page.getByRole('button', { name: 'Küçült' }).click();
      await expect(page.getByRole('button', { name: 'Döngüyü duraklat' })).toBeVisible();
    }
    // Seeking to the midpoint of the currently selected phase must redraw even when paused.
    await page.getByRole('button', { name: 'Pompalama', exact: true }).click();
    await page.getByRole('button', { name: 'Döngüyü oynat' }).click();
    await page.waitForTimeout(450);
    await page.getByRole('button', { name: 'Döngüyü duraklat' }).click();
    const beforeSeek = await canvasFrame(page);
    await page.getByRole('button', { name: 'Pompalama', exact: true }).click();
    await page.waitForTimeout(200);
    const afterSeek = await canvasFrame(page);
    expect(await pixelDifference(page, beforeSeek, afterSeek), 'Seeking within the same phase should redraw').toBeGreaterThan(0.0005);
    await expectCanvasMotion(page, false);
    await page.getByRole('button', { name: 'Dolum', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Döngüyü oynat' })).toBeVisible();
    await expectCanvasMotion(page, false);
  });
}

test('azaltılmış hareket elle başlar ve durdurulur', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#atlas/aortic');
  await expect(page.getByRole('button', { name: 'Döngüyü oynat' })).toBeVisible();
  await expectCanvasMotion(page, false);
  await page.getByRole('button', { name: 'Döngüyü oynat' }).click();
  await expectCanvasMotion(page, true);
  await page.getByRole('button', { name: 'Döngüyü duraklat' }).click();
  await expectCanvasMotion(page, false);
  await page.getByRole('button', { name: 'Şematik kesit', exact: true }).click();
  const particle = page.locator('.atlas-diagram:visible .atlas-flow-particle').first();
  const coordinate = () => particle.evaluate(element => `${element.getAttribute('cx')},${element.getAttribute('cy')}`);
  const stopped = await coordinate();
  await page.waitForTimeout(400);
  expect(await coordinate()).toBe(stopped);
  await page.getByRole('button', { name: 'Döngüyü oynat' }).click();
  await expect.poll(coordinate, { timeout: 3000 }).not.toBe(stopped);
});

test('2B ve 3B aynı döngüyü paylaşır; üç vaka iki evrede doğru akışı gösterir', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#atlas/mitral');
  await page.getByRole('button', { name: 'Şematik kesit', exact: true }).click();
  const caseSelect = page.getByLabel('Vaka seç');
  const diagram = page.locator('.atlas-diagram:visible').last();
  const particle = diagram.locator('.atlas-flow-particle').first();
  await expect(particle).toBeVisible();
  const coordinate = () => particle.evaluate(element => `${element.getAttribute('cx')},${element.getAttribute('cy')}`);
  const wall = diagram.locator('path.atlas-ventricular-wall');
  const initial = await coordinate();
  const initialWall = await wall.getAttribute('d');
  await expect.poll(coordinate, { timeout: 3000 }).not.toBe(initial);
  await expect.poll(() => wall.getAttribute('d'), { timeout: 3000 }).not.toBe(initialWall);
  await page.getByRole('button', { name: 'Döngüyü duraklat' }).click();
  const paused = await coordinate();
  const pausedWall = await wall.getAttribute('d');
  await page.waitForTimeout(500);
  expect(await coordinate()).toBe(paused);
  expect(await wall.getAttribute('d')).toBe(pausedWall);
  await page.getByRole('button', { name: 'Döngüyü oynat' }).click();
  await expect.poll(coordinate, { timeout: 3000 }).not.toBe(paused);
  for (const id of ['normal', 'aortic', 'mitral']) {
    await caseSelect.selectOption(id);
    for (const phase of ['Dolum', 'Pompalama']) {
      await page.getByRole('button', { name: phase, exact: true }).click();
      await expect(page.getByRole('button', { name: 'Döngüyü oynat' })).toBeVisible();
      await expect.poll(async () => Number(await diagram.locator('svg').getAttribute('data-cycle-position')))
        .toBeCloseTo(phase === 'Dolum' ? 0.71 : 0.21, 3);
      await expect(page.locator('.atlas-observation')).toBeVisible();
      await expect(page.locator('[data-valve="mitral"].atlas-valve-status')).toHaveAttribute('data-state',
        phase === 'Dolum' ? 'open' : id === 'mitral' ? 'leak' : 'closed');
      await expect(page.locator('[data-valve="aortic"].atlas-valve-status')).toHaveAttribute('data-state',
        phase === 'Dolum' ? 'closed' : id === 'aortic' ? 'narrow' : 'open');
      await expect(page.locator('path.atlas-flow-back')).toHaveCount(id === 'mitral' && phase === 'Pompalama' ? 1 : 0);
      await expect(page.locator('path.atlas-flow:not(.atlas-flow-back)')).toHaveCount(id === 'normal' ? 1 : 2);
      if (isMobile && id !== 'normal') {
        await page.getByRole('button', { name: 'Normal', exact: true }).click();
        await expect(page.getByRole('button', { name: phase, exact: true })).toHaveAttribute('aria-pressed', 'true');
        await page.getByRole('button', { name: 'Seçili vaka', exact: true }).click();
      }
    }
  }
  const sharedPosition = await diagram.locator('svg').getAttribute('data-cycle-position');
  await page.getByRole('button', { name: '3B hologram' }).click();
  await expect(page.getByRole('button', { name: 'Pompalama', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Döngüyü oynat' })).toBeVisible();
  await page.getByRole('button', { name: 'Şematik kesit', exact: true }).click();
  await expect(diagram.locator('svg')).toHaveAttribute('data-cycle-position', sharedPosition!);
});

test('isteğe bağlı tahmin yanıtı gizler ve kapatılınca modeli geri getirir', async ({ page }) => {
  await page.goto('/#atlas/mitral');
  await page.getByRole('button', { name: 'Şematik kesit', exact: true }).click();
  await page.getByRole('button', { name: 'Pompalama', exact: true }).click();
  await page.getByRole('button', { name: 'Akış yönünü tahmin et' }).click();
  await expect(page.locator('.atlas-observation')).toHaveCount(0);
  await expect(page.locator('path.atlas-flow')).toHaveCount(0);
  await expect(page.locator('.atlas-options button')).toHaveCount(3);
  await page.locator('.atlas-options button').nth(1).click();
  await expect(page.locator('.atlas-result')).toBeVisible();
  await expect(page.locator('path.atlas-flow-back')).toHaveCount(1);
  await page.getByRole('button', { name: 'Tahmini kapat' }).click();
  await expect(page.locator('.atlas-observation')).toBeVisible();
  await expect(page.locator('path.atlas-flow-back')).toHaveCount(1);
  await expect(page.getByText('Muse Glimmer')).toHaveCount(0);
});

test('dolaşım kataloğu, görüntüleme rehberi ve kaynaklar erişilir', async ({ page }) => {
  await page.goto('/#atlas/ms');
  await expect(page.locator('.directory-card')).toHaveCount(3);
  await page.getByRole('searchbox').fill('aort');
  await expect(page.locator('.directory-card')).toHaveCount(2);
  await page.getByRole('searchbox').fill('astım');
  await expect(page.getByText('Eşleşen vaka bulunamadı')).toBeVisible();
  await page.getByRole('button', { name: 'Aramayı temizle' }).click();
  await page.locator('a[href="#atlas/mitral"]').click();
  const stage = page.locator('.stage-space');
  await expect(stage.getByText('Sol karıncık', { exact: true })).toBeVisible();
  const controls = await stage.getByRole('group', { name: 'Kamera araçları' }).boundingBox();
  for (const label of await stage.locator('.anatomy-marker-label').all()) {
    const box = await label.boundingBox();
    const overlapX = Math.min(controls!.x + controls!.width, box!.x + box!.width) - Math.max(controls!.x, box!.x);
    const overlapY = Math.min(controls!.y + controls!.height, box!.y + box!.height) - Math.max(controls!.y, box!.y);
    expect(Math.min(overlapX, overlapY)).toBeLessThanOrEqual(0);
  }
  await page.getByRole('button', { name: 'Görüntüleme rehberi', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Anatomi kaynakları');
  await page.getByRole('button', { name: 'Anladım' }).click();
});
