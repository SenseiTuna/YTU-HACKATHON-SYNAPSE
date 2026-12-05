import assert from 'node:assert/strict';
import { extname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect } from '@playwright/test';
import { chromium } from 'playwright';

// Run from the repository root after packaging model.html and building dist.
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args: ['--enable-unsafe-swiftshader'],
});
const origin = 'https://preview.test';
const mime = {
  '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webm': 'video/webm',
};
const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const range = (scope, name) => scope.getByRole('slider', { name, exact: true });
const specimens = scope => scope.locator('.parkinson-specimens');

async function openAtlas(page) {
  const mount = '/v2/';
  await page.route(`${origin}${mount}**`, async route => {
    const path = new URL(route.request().url()).pathname;
    const local = resolve('dist', decodeURIComponent(path.slice(mount.length) || 'index.html'));
    await route.fulfill({ path: local, contentType: mime[extname(local)] ?? 'application/octet-stream' });
  });
  await page.goto(`${origin}${mount}#atlas/organ/brain/parkinson`);
  const iframe = page.locator('iframe.case-model-frame');
  await expect(iframe).toHaveAttribute('src', /^(\.\/)?parkinson\.html\?inline=1$/);
  assert.equal(await iframe.evaluate(element => new URL(element.src).pathname), '/v2/parkinson.html');
  return page.frameLocator('iframe.case-model-frame');
}

async function matchedPanels(scope) {
  const canvases = scope.locator('canvas');
  await expect(canvases).toHaveCount(2);
  await expect(canvases.nth(1)).toBeVisible();
  const [healthy, affected] = await Promise.all([canvases.nth(0).boundingBox(), canvases.nth(1).boundingBox()]);
  assert.ok(healthy && affected);
  assert.ok(Math.abs(healthy.width - affected.width) <= 1 && Math.abs(healthy.height - affected.height) <= 1);
  const phone = await scope.locator('html').evaluate(() => innerWidth <= 560);
  const aligned = phone
    ? affected.y > healthy.y && Math.abs(healthy.x - affected.x) <= 1
    : affected.x > healthy.x && Math.abs(healthy.y - affected.y) <= 1;
  assert.ok(aligned, `Unexpected panel alignment: ${JSON.stringify({ phone, healthy, affected })}`);
  assert.ok(await scope.locator('html').evaluate(root => root.scrollWidth <= innerWidth));
}

async function restart(scope) {
  const grid = specimens(scope);
  await button(scope, 'Yeniden başlat').click();
  await expect(grid).toHaveAttribute('data-view', 'overview');
  await expect(grid).toHaveAttribute('data-loss', '0');
  await expect(grid).toHaveAttribute('data-phase', '0');
  await expect(grid).toHaveAttribute('data-playing', 'false');
}

async function manualControls(scope) {
  const grid = specimens(scope);
  const loss = range(scope, 'Uzun dönem hücre kaybı');
  const phase = range(scope, 'İmpuls evresi');
  await expect(grid).toHaveAttribute('data-view', 'overview');
  await button(scope, 'Sinir yolu').click();
  await expect(grid).toHaveAttribute('data-view', 'pathway');
  await button(scope, 'Kaynak').click();
  await expect(grid).toHaveAttribute('data-phase', '0');
  await loss.press('End');
  await expect(grid).toHaveAttribute('data-loss', '1');
  await expect(grid).toHaveAttribute('data-phase', '0');
  await button(scope, 'İletim').click();
  assert.ok(Number(await phase.inputValue()) > Number(await phase.getAttribute('min')));
  assert.ok(Number(await phase.inputValue()) < Number(await phase.getAttribute('max')));
  await expect(grid).toHaveAttribute('data-loss', '1');
  await button(scope, 'Salınım').click();
  await expect(grid).toHaveAttribute('data-view', 'terminal');
  await expect(grid).toHaveAttribute('data-loss', '1');
  await phase.press('End');
  await expect(phase).toHaveValue(await phase.getAttribute('max'));
  await phase.press('Home');
  await expect(phase).toHaveValue(await phase.getAttribute('min'));
  await expect(grid).toHaveAttribute('data-loss', '1');
  await loss.press('Home');
  await expect(grid).toHaveAttribute('data-loss', '0');

  await button(scope, 'Sinir ucu').click();
  await expect(grid).toHaveAttribute('data-view', 'terminal');
  await button(scope, 'Koronal görünüm').click();
  await expect(grid).toHaveAttribute('data-view', 'overview');
  for (const name of ['Parçacıklar', 'Etiketler']) {
    const toggle = button(scope, name);
    const pressed = await toggle.getAttribute('aria-pressed');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', pressed === 'true' ? 'false' : 'true');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', pressed);
  }
  await button(scope, 'Sola döndür').click();
  await button(scope, 'Yakınlaştır').click();
  await button(scope, 'Kamerayı sıfırla').click();
  await restart(scope);
}

async function standardPlayback(scope, page) {
  const grid = specimens(scope);
  const play = button(scope, 'Oynat');
  const pause = button(scope, 'Duraklat');
  await play.click();
  await expect(pause).toBeVisible();
  await pause.click();
  await expect(play).toBeVisible();
  await play.click();
  await expect(grid).toHaveAttribute('data-view', 'pathway', { timeout: 5000 });
  await expect(grid).toHaveAttribute('data-view', 'terminal', { timeout: 8000 });
  await expect(grid).toHaveAttribute('data-loss', '0');
  await expect.poll(async () => Number(await grid.getAttribute('data-loss')), { timeout: 9000 }).toBeGreaterThan(0.08);
  await expect(grid).toHaveAttribute('data-view', 'pathway');
  await expect(grid).toHaveAttribute('data-phase', '0');
  await expect(grid).toHaveAttribute('data-loss', '1', { timeout: 9000 });
  await expect(grid).toHaveAttribute('data-playing', 'false', { timeout: 9000 });
  const heldPhase = await grid.getAttribute('data-phase');
  await expect(grid).toHaveAttribute('data-view', 'terminal');
  await page.waitForTimeout(350);
  await expect(grid).toHaveAttribute('data-phase', heldPhase);
  await expect(grid).toHaveAttribute('data-loss', '1');

  await button(scope, 'İmpulsu oynat').click();
  await expect(grid).not.toHaveAttribute('data-phase', heldPhase);
  await expect(grid).toHaveAttribute('data-loss', '1');
  await button(scope, 'İmpulsu duraklat').click();
  await expect(grid).toHaveAttribute('data-impulsing', 'false');
  await restart(scope);
}

async function reducedPlayback(scope) {
  const play = button(scope, 'Oynat');
  const grid = specimens(scope);
  for (let step = 0; step < 14; step++) {
    const before = await grid.evaluate(element => ({ ...element.dataset }));
    if (before.loss === '1' && before.view === 'terminal') break;
    await play.click();
    await expect(grid).toHaveAttribute('data-playing', 'false');
    assert.notDeepEqual(await grid.evaluate(element => ({ ...element.dataset })), before, 'Reduced-motion step did not advance');
  }
  await expect(grid).toHaveAttribute('data-loss', '1');
  await expect(grid).toHaveAttribute('data-view', 'terminal');
  await restart(scope);
}

async function recording(page, phone) {
  const scanner = page.locator('.scanner');
  await button(scanner, 'Sessiz kayıt').click();
  const video = scanner.locator('video');
  await expect(video).toBeVisible();
  await expect.poll(() => video.evaluate(element => element.duration)).toBe(15);
  if (!phone) {
    await video.evaluate(element => {
      element.playbackRate = 4;
      return element.play();
    });
    await expect.poll(() => video.evaluate(element => element.ended), { timeout: 8000 }).toBe(true);
    const media = await video.evaluate(element => ({
      width: element.videoWidth, height: element.videoHeight,
      audioBytes: element.webkitAudioDecodedByteCount,
      frames: element.getVideoPlaybackQuality().totalVideoFrames,
    }));
    assert.deepEqual([media.width, media.height, media.audioBytes], [1200, 720, 0]);
    assert.ok(media.frames > 130, `${media.frames} frames played`);
  }
  await button(scanner, '3B modele dön').click();
  await expect(scanner.frameLocator('iframe').locator('canvas')).toHaveCount(2);
}

try {
  for (const width of [1280, 390]) {
    const phone = width === 390;
    const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: phone ? 'reduce' : 'no-preference',
      isMobile: phone, hasTouch: phone });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith(origin) && response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
    });
    const scope = await openAtlas(page);
    await matchedPanels(scope);
    await manualControls(scope);
    if (phone) await reducedPlayback(scope);
    else await standardPlayback(scope, page);
    await recording(page, phone);
    assert.deepEqual(errors, []);
    console.log(`${width}px actual /v2/ atlas: matched panels, independent impulse and loss, recording and ${phone ? 'reduced-motion steps' : 'held playback'}`);
    await page.close();
  }

  const page = await browser.newPage({ viewport: { width: 1280, height: 844 }, reducedMotion: 'reduce' });
  const requests = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url())) requests.push(request.url());
  });
  await page.goto(pathToFileURL(resolve('teslim/parkinson/model.html')).href);
  await matchedPanels(page);
  await manualControls(page);
  await reducedPlayback(page);
  assert.deepEqual(requests, []);
  assert.deepEqual(errors, []);
  console.log('Offline model.html: working controls and no outside requests');
} finally {
  await browser.close();
}
