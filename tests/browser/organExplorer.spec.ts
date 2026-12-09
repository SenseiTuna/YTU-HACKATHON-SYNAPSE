import { expect, test, type Locator, type Page } from '@playwright/test';

type Point = readonly [number, number, number];
const heart: Point = [.18, .10, .39];
const rightLung: Point = [-.79, .55, .24];
const leftLung: Point = [.79, .55, .24];
const rightKidney: Point = [-.53, -1.14, -.26];
const brain: Point = [.25, 3.02, .16];

// Project a known surface landmark into the displayed full-body camera.
// Mouse and touch go through the actual canvas and the application's picking handler.
async function screenPoint(canvas: Locator, [x, y, z]: Point, degrees = 0) {
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute('data-organ-picking', 'ready');
  await canvas.scrollIntoViewIfNeeded();
  const rect = await canvas.boundingBox();
  if (!rect) throw new Error('Hologramın görünüm alanı bulunamadı');
  const radians = degrees * Math.PI / 180;
  const horizontal = x * Math.cos(radians) + z * Math.sin(radians);
  const depth = z * Math.cos(radians) - x * Math.sin(radians);
  const tilt = Math.atan2(3.1, 19);
  const lens = canvas.locator('xpath=ancestor::div[contains(@class,"lens")]').first();
  const zoom = Number(await lens.getAttribute('data-zoom'));
  const pan = Number(await lens.getAttribute('data-pan'));
  const height = Math.max(12.75, 11.3 * rect.height / rect.width);
  const scale = rect.height * zoom / height;
  return {
    x: rect.width / 2 + horizontal * scale,
    y: rect.height / 2 - ((y + 2.25) * Math.cos(tilt) - depth * Math.sin(tilt) - pan * height) * scale,
  };
}

async function selectSurface(page: Page, point: Point, hasTouch: boolean, degrees = 0) {
  const canvas = page.locator('.lens canvas');
  const position = await screenPoint(canvas, point, degrees);
  if (hasTouch) await canvas.tap({ position });
  else await canvas.click({ position });
}

test.use({ reducedMotion: 'reduce' });

test('göz yüzeyi hologramdan aksiyel miyopi vakasına bağlanır', async ({ page, hasTouch }) => {
  await page.goto('./#atlas');
  await page.getByRole('combobox', { name: 'Sistem', exact: true }).selectOption('Görme');
  await selectSurface(page, [.205, 2.81, .37], hasTouch);
  const detail = page.getByRole('region', { name: 'Organ incelemesi' });
  await expect(detail.getByRole('heading', { name: 'Gözler', exact: true })).toBeVisible();
  await detail.getByRole('link', { name: /Miyopi/ }).click();
  await expect(page).toHaveURL(/eyes\/axial-myopia\?sistem=visual$/);
  await expect(page.locator('.clinical-reading')).toContainText(/retina/i);
});

for (const renderer of ['WebGL', 'Canvas 2D']) {
  test(renderer + ' hologramında kalp, iki akciğer ve böbrek doğrudan seçilir', async ({ page, hasTouch }) => {
    if (renderer === 'Canvas 2D') {
      await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    }
    await page.goto('./#telemetri');
    await expect(page.locator(renderer === 'WebGL' ? '.lens canvas[data-engine]' : '.lens canvas.anatomy-fallback')).toBeVisible();
    await selectSurface(page, heart, hasTouch);
    await expect(page).toHaveURL(/#telemetri$/);
    const panel = page.getByRole('region', { name: 'Organ incelemesi' });
    await expect(panel.getByRole('heading', { name: 'Kalp', exact: true })).toBeVisible();
    await expect(panel).toContainText('sol karıncık ise aort');
    await expect(panel.locator('.organ-structures')).toContainText('Valvae cordis');
    await panel.getByRole('link', { name: 'Mitral kapak yetersizliği' }).click();
    await expect(page).toHaveURL(/#atlas\/mitral$/);
    if (renderer === 'WebGL') {
      await expect(page.frameLocator('.scanner iframe').locator('canvas[data-engine]').first()).toBeVisible();
    } else {
      await expect(page.locator('.scanner video')).toBeVisible();
    }

    await page.getByRole('link', { name: 'Hastalık Atlası', exact: true }).click();
    await selectSurface(page, rightLung, hasTouch);
    await expect(panel.getByRole('heading', { name: 'Akciğerler', exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Hastalık Atlası', exact: true }).click();
    await selectSurface(page, leftLung, hasTouch);
    await expect(panel.getByRole('link', { name: 'Lober pnömoni (zatürre)' })).toBeVisible();
    await page.getByRole('combobox', { name: 'Sistem', exact: true }).selectOption('Boşaltım');
    const options = page.getByRole('combobox', { name: 'Organ veya bölge' }).locator('option');
    expect(await options.allTextContents()).toEqual(expect.arrayContaining(['Böbrekler', 'Üreterler', 'Mesane', 'Pelvik taban']));
    await page.getByRole('button', { name: 'Arka görünüm' }).click();
    await expect(page.locator('.lens')).toHaveAttribute('data-angle', '180');
    await selectSurface(page, rightKidney, hasTouch, 180);
    await expect(panel.getByRole('heading', { name: 'Böbrekler', exact: true })).toBeVisible();
    await expect(panel.locator('.organ-structures')).toContainText('Pelvis renalis');
  });
}

for (const renderer of ['WebGL', 'Canvas 2D']) {
  test(renderer + ' canlı telemetride yakınlaştırdıktan sonra beyne kaydırır ve rotayı korur', async ({ page, hasTouch }) => {
    if (renderer === 'Canvas 2D') {
      await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    }
    await page.goto('./#telemetri');
    const lens = page.locator('.lens');
    const canvas = lens.locator('canvas');
    if (!hasTouch) {
      await canvas.hover({ position: await screenPoint(canvas, heart) });
      await expect(lens.locator('.organ-hover')).toContainText('Kalp');
    }
    const zoom = page.getByRole('button', { name: 'Yakınlaştır', exact: true });
    for (let i = 0; i < 9; i++) await zoom.click();
    expect((await screenPoint(canvas, brain)).y).toBeLessThan(0);
    await page.getByRole('button', { name: 'Yukarı kaydır' }).click();
    for (let i = 0; i < 3; i++) await lens.press('PageUp');
    const bounds = (await canvas.boundingBox())!;
    const x = bounds.x + bounds.width / 2;
    const y = bounds.y + bounds.height * .38;
    const before = Number(await lens.getAttribute('data-pan'));
    if (hasTouch) {
      const input = await page.context().newCDPSession(page);
      await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await input.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + 42 }] });
      await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await input.detach();
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y + 64, { steps: 8 });
      await page.mouse.up();
    }
    await expect.poll(async () => Number(await lens.getAttribute('data-pan'))).toBeGreaterThan(before);
    await expect(page.getByRole('combobox', { name: 'Organ veya bölge' })).toHaveValue('');
    await selectSurface(page, brain, hasTouch);
    await expect(page).toHaveURL(/#telemetri$/);
    await expect(page.getByRole('region', { name: 'Organ incelemesi' })).toContainText('Beyin');
    await expect(page.getByRole('link', { name: /Parkinson/i }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Kamerayı sıfırla' }).click();
    await expect(lens).toHaveAttribute('data-pan', '0');
    await expect(lens).toHaveAttribute('data-zoom', '1');
  });
}

test('organ üzerindeki sürükleme seçim yapmadan kamerayı döndürür', async ({ page }) => {
  await page.goto('./#atlas');
  const canvas = page.locator('.lens canvas');
  const position = await screenPoint(canvas, heart);
  const bounds = (await canvas.boundingBox())!;
  const x = bounds.x + position.x;
  const y = bounds.y + position.y;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 65, y + 8, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator('.lens')).not.toHaveAttribute('data-angle', '0');
  await expect(page).toHaveURL(/#atlas$/);
  await expect(page.getByRole('heading', { name: 'Organ haritası', exact: true })).toBeVisible();
});

test('klavyeyle seçilen beyin mevcut inme modeline bağlanır', async ({ page }) => {
  await page.goto('./#atlas');
  const system = page.getByRole('combobox', { name: 'Sistem', exact: true });
  await system.focus();
  await system.press('Home');
  const nervousIndex = await system.getByRole('option', { name: 'Sinir', exact: true }).evaluate(option => (option as HTMLOptionElement).index);
  for (let index = 0; index < nervousIndex; index++) {
    await system.press('ArrowDown');
  }
  await system.press('Enter');
  await expect(system).toHaveValue('Sinir');
  const organ = page.getByRole('combobox', { name: 'Organ veya bölge' });
  await organ.focus();
  await organ.press('Home');
  await organ.press('ArrowDown');
  await organ.press('Enter');
  await expect(organ).toHaveValue('brain');
  const stroke = page.getByRole('navigation', { name: 'Beyin ile ilişkili hastalıklar' }).getByRole('link', { name: 'Akut iskemik inme' });
  await stroke.press('Enter');
  await expect(page).toHaveURL(/#atlas\/stroke$/);
  await expect(page.locator('.scanner iframe')).toBeVisible();
});

test('dört sistemin yirmi vakası kendi bağlantısını ve ilgili yapılarını açar', async ({ page }) => {
  test.slow();
  await page.goto('./#atlas');
  const picker = page.getByRole('combobox', { name: 'Organ veya bölge' });
  const panel = page.getByRole('region', { name: 'Organ incelemesi' });
  const routes = [
    ['lungs', 'pneumonia', 'Alveoli'], ['lungs', 'emphysema', 'Septa interalveolaria'],
    ['lungs', 'pulmonary-embolism', 'Truncus pulmonalis'], ['airways', 'asthma', 'Bronchiolus'],
    ['pleura', 'pneumothorax', 'Cavitas pleuralis'], ['esophagus', 'gerd', 'sfinkter'],
    ['stomach', 'gastritis-ulcer', 'Lamina muscularis mucosae'], ['gallbladder', 'gallstones', 'Ductus choledochus'],
    ['liver', 'fatty-liver', 'Hepatocytus'], ['intestines', 'ibs', 'Plexus myentericus'],
    ['intestines', 'bowel-obstruction', 'Paralitik ileus'], ['kidneys', 'kidney-stone', 'Pelvis renalis'],
    ['kidneys', 'polycystic-kidney', 'kistler'], ['kidneys', 'chronic-kidney-disease', 'Glomerulus'],
    ['bladder', 'uti', 'piyelonefrit'], ['bladder', 'vesicoureteral-reflux', 'Pars intramuralis ureteris'],
    ['brain', 'epilepsy', 'Cortex cerebri'], ['brain', 'parkinson', 'Substantia nigra'],
    ['spinal-cord', 'multiple-sclerosis', 'Miyelin'], ['nerves', 'radiculopathy', 'L5 kökü'],
  ];
  for (const [organ, id, structure] of routes) {
    await picker.selectOption(organ);
    const target = '#atlas/organ/' + organ + '/' + id;
    const link = panel.locator('.organ-case-list a[href="' + target + '"]');
    await link.click();
    await expect(link).toHaveAttribute('aria-current', 'page');
    await expect(page).toHaveURL(url => url.hash === target);
    const scanner = page.locator('.scanner');
    const iframe = scanner.locator('iframe');
    await expect(iframe).toHaveAttribute('src', new RegExp(id + '(?:\\.html|/index\\.html)\\?inline=1'));
    await expect(scanner.frameLocator('iframe').locator('canvas').first()).toBeVisible();
    await scanner.getByRole('button', { name: 'Sessiz kayıt' }).click();
    const video = scanner.locator('video');
    await expect.poll(() => video.evaluate(el => el.readyState)).toBeGreaterThan(0);
    expect(await video.evaluate(el => el.videoWidth)).toBeGreaterThan(0);
    await expect(panel.getByRole('heading', { name: 'Bu vakadaki yapılar' })).toBeVisible();
    await expect(panel.locator('.organ-structures')).toContainText(structure);
    const clinical = page.getByRole('article', { name: (await link.innerText()).trim(), exact: true })
      .getByRole('region', { name: 'Klinik değerlendirme' });
    await expect(clinical.locator('dt')).toHaveText([
      'Nedenler ve risk etkenleri', 'Hastalık nasıl gelişir?', 'Belirtiler ve muayene bulguları',
      'Tanıya nasıl gidilir?', 'Seyir ve komplikasyonlar',
    ]);
    await expect(clinical.locator('dd')).toHaveCount(5);
    for (const paragraph of await clinical.locator('dd').allTextContents()) expect(paragraph.length).toBeGreaterThan(100);
    expect(await clinical.locator('a[href^="https://"]').count()).toBeGreaterThanOrEqual(2);
  }
  await panel.locator('.organ-related').getByRole('link', { name: 'Omurilik', exact: true }).click();
  await expect(picker).toHaveValue('spinal-cord');
  await expect(page).toHaveURL(/#atlas\/organ\/spinal-cord\/radiculopathy$/);
  await expect(panel.locator('.organ-structures')).toContainText('C6 kökü');
  await panel.getByRole('button', { name: 'Klinik değerlendirmeyi oku' }).click();
  await expect(page.getByRole('heading', { name: 'Klinik değerlendirme' })).toBeFocused();
  await expect(page.locator('.clinical-reading')).toContainText('kauda ekuina');
});

test('kalp odağında dış yüzey, iç kesit ve temsili atım ayrı denetlenir', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#atlas/organ/heart');
  await page.getByRole('button', { name: 'Kalp odağına yaklaş' }).click();
  const cut = page.getByRole('button', { name: 'Kalp iç kesiti' });
  await expect(cut).toHaveAttribute('aria-pressed', 'false');
  await cut.click();
  await expect(cut).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Temsili atımı oynat' }).click();
  await page.getByRole('button', { name: 'Temsili atımı duraklat' }).click();
  await page.getByRole('button', { name: 'Tüm vücudu göster' }).click();
  await page.getByRole('button', { name: 'Kalp odağına yaklaş' }).click();
  await expect(cut).toHaveAttribute('aria-pressed', 'false');
});

test('WebGL bulunmadığında ülser ile reflünün iki kaydı hologram alanında seçilebilir', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
  for (const [route, alternate] of [
    ['stomach/gastritis-ulcer', 'Ülser'],
    ['bladder/vesicoureteral-reflux', 'Üst sisteme ulaşan'],
  ]) {
    await page.goto('./#atlas/organ/' + route);
    const scanner = page.locator('.scanner');
    const video = scanner.locator('video');
    await expect(video).toBeVisible();
    const first = await video.getAttribute('src');
    await scanner.getByRole('button', { name: alternate, exact: true }).click();
    await expect(video).not.toHaveAttribute('src', first!);
    await expect.poll(() => video.evaluate(el => el.videoWidth)).toBeGreaterThan(0);
    await expect(page.locator('.clinical-reading dd')).toHaveCount(5);
  }
});
