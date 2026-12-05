import assert from 'node:assert/strict';
import { extname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect } from '@playwright/test';
import { chromium } from 'playwright';

// Run from the repository root after building dist and packaging model.html.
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
const specimens = scope => scope.locator('.renal-specimens');

async function openAtlas(page) {
  const mount = '/v2/';
  await page.route(`${origin}${mount}**`, async route => {
    const path = new URL(route.request().url()).pathname;
    const local = resolve('dist', decodeURIComponent(path.slice(mount.length) || 'index.html'));
    await route.fulfill({ path: local, contentType: mime[extname(local)] ?? 'application/octet-stream' });
  });
  await page.goto(`${origin}${mount}#atlas/organ/kidneys/kidney-stone`);
  const iframe = page.locator('iframe.case-model-frame');
  await expect(iframe).toHaveAttribute('src', /^(\.\/)?kidney-stone\.html\?inline=1$/);
  assert.equal(await iframe.evaluate(element => new URL(element.src).pathname), '/v2/kidney-stone.html');
  return page.frameLocator('iframe.case-model-frame');
}

async function matchedPanels(scope, phone) {
  const canvases = scope.locator('canvas');
  await expect(canvases).toHaveCount(2);
  await expect(canvases.nth(1)).toBeVisible();
  const [healthy, affected] = await Promise.all([canvases.nth(0).boundingBox(), canvases.nth(1).boundingBox()]);
  assert.ok(healthy && affected);
  assert.ok(Math.abs(healthy.width - affected.width) <= 1 && Math.abs(healthy.height - affected.height) <= 1);
  const stacked = affected.y > healthy.y && Math.abs(healthy.x - affected.x) <= 1;
  const adjacent = affected.x > healthy.x && Math.abs(healthy.y - affected.y) <= 1;
  const narrow = await scope.locator('html').evaluate(() => innerWidth <= 620);
  const aligned = phone ? stacked : adjacent || (narrow && stacked);
  assert.ok(aligned, `Unexpected panel alignment: ${JSON.stringify({ phone, healthy, affected })}`);
  assert.ok(await scope.locator('html').evaluate(root => root.scrollWidth <= innerWidth));
}

async function manualControls(scope) {
  const grid = specimens(scope);
  const movement = range(scope, 'Taşın konumu');
  const dilation = range(scope, 'Üst yolun genişlemesi');
  await expect(grid).toHaveAttribute('data-view', 'overview');
  await button(scope, 'Koronal kesit').click();
  await expect(grid).toHaveAttribute('data-view', 'section');
  await button(scope, 'Kalikste serbest').click();
  await expect(grid).toHaveAttribute('data-movement', '0');
  await expect(grid).toHaveAttribute('data-dilation', '0');
  await expect(dilation).toBeDisabled();
  await button(scope, 'Üretere ilerliyor').click();
  assert.ok(Number(await movement.inputValue()) > Number(await movement.getAttribute('min')));
  assert.ok(Number(await movement.inputValue()) < Number(await movement.getAttribute('max')));
  await expect(dilation).toBeDisabled();
  await button(scope, 'Üreterde takılı').click();
  await expect(grid).toHaveAttribute('data-movement', '1');
  await expect(dilation).toBeEnabled();
  await dilation.press('End');
  await expect(grid).toHaveAttribute('data-dilation', '1');
  await expect(grid).toHaveAttribute('data-movement', '1');
  await dilation.press('Home');
  await expect(grid).toHaveAttribute('data-dilation', '0');
  await dilation.press('End');
  await movement.press('Home');
  await expect(grid).toHaveAttribute('data-dilation', '0');
  await expect(dilation).toBeDisabled();

  const flow = range(scope, 'Akış evresi');
  await flow.press('End');
  await expect(flow).toHaveValue(await flow.getAttribute('max'));
  await flow.press('Home');
  await expect(flow).toHaveValue(await flow.getAttribute('min'));
  await expect(grid).toHaveAttribute('data-movement', '0');
  await expect(grid).toHaveAttribute('data-dilation', '0');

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
  await button(scope, 'Genel görünüm').click();
  await expect(grid).toHaveAttribute('data-view', 'overview');
  await restart(scope);
}

async function restart(scope) {
  const grid = specimens(scope);
  await button(scope, 'Yeniden başlat').click();
  await expect(grid).toHaveAttribute('data-view', 'overview');
  await expect(grid).toHaveAttribute('data-movement', '0');
  await expect(grid).toHaveAttribute('data-dilation', '0');
  await expect(grid).toHaveAttribute('data-playing', 'false');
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
  await expect(grid).toHaveAttribute('data-view', 'section', { timeout: 5000 });
  await expect(grid).toHaveAttribute('data-movement', '1', { timeout: 9000 });
  await expect(grid).toHaveAttribute('data-dilation', '0');
  await expect(grid).toHaveAttribute('data-dilation', '1', { timeout: 9000 });
  await expect(grid).toHaveAttribute('data-playing', 'false', { timeout: 5000 });
  const heldFlow = await grid.getAttribute('data-flow');
  await page.waitForTimeout(350);
  await expect(grid).toHaveAttribute('data-dilation', '1');
  await expect(grid).toHaveAttribute('data-movement', '1');
  await expect(grid).toHaveAttribute('data-flow', heldFlow);

  await button(scope, 'Akışı oynat').click();
  await expect(grid).not.toHaveAttribute('data-flow', heldFlow);
  await expect(grid).toHaveAttribute('data-dilation', '1');
  await expect(grid).toHaveAttribute('data-movement', '1');
  await button(scope, 'Akışı duraklat').click();
  await expect(grid).toHaveAttribute('data-flowing', 'false');
  await restart(scope);
}

async function reducedPlayback(scope) {
  const play = button(scope, 'Oynat');
  const grid = specimens(scope);
  for (let step = 0; step < 8 && await grid.getAttribute('data-dilation') !== '1'; step++) {
    const before = await grid.evaluate(element => ({ ...element.dataset }));
    await play.click();
    await expect(grid).toHaveAttribute('data-playing', 'false');
    const next = await grid.evaluate(element => ({ ...element.dataset }));
    assert.notDeepEqual(next, before, 'Reduced-motion step did not advance');
  }
  await expect(grid).toHaveAttribute('data-dilation', '1');
  await expect(grid).toHaveAttribute('data-movement', '1');
  await restart(scope);
}

async function recording(page, phone) {
  const scanner = page.locator('.scanner');
  await button(scanner, 'Sessiz kayıt').click();
  const video = scanner.locator('video');
  await expect(video).toBeVisible();
  await expect.poll(() => video.evaluate(element => element.duration)).toBe(12);
  if (!phone) {
    await video.evaluate(element => {
      element.playbackRate = 4;
      return element.play();
    });
    await expect.poll(() => video.evaluate(element => element.ended)).toBe(true);
    const media = await video.evaluate(element => ({
      width: element.videoWidth, height: element.videoHeight,
      audioBytes: element.webkitAudioDecodedByteCount,
      frames: element.getVideoPlaybackQuality().totalVideoFrames,
    }));
    assert.deepEqual([media.width, media.height, media.audioBytes], [1200, 720, 0]);
    assert.ok(media.frames > 100, `${media.frames} frames played`);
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
    await matchedPanels(scope, phone);
    await restart(scope);
    await manualControls(scope);
    if (phone) await reducedPlayback(scope);
    else await standardPlayback(scope, page);
    await recording(page, phone);
    assert.deepEqual(errors, []);
    console.log(`${width}px actual /v2/ atlas: matched panels, independent stone/dilation/flow, controls and ${phone ? 'reduced-motion replay' : 'held playback'}`);
    await page.close();
  }

  const page = await browser.newPage({ viewport: { width: 1280, height: 844 }, reducedMotion: 'reduce' });
  const requests = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url())) requests.push(request.url());
  });
  await page.goto(pathToFileURL(resolve('teslim/kidney-stone/model.html')).href);
  await matchedPanels(page, false);
  await manualControls(page);
  await reducedPlayback(page);
  assert.deepEqual(requests, []);
  assert.deepEqual(errors, []);
  console.log('Offline model.html: working controls and no outside requests');
} finally {
  await browser.close();
}
