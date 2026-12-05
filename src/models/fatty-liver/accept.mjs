import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect } from '@playwright/test';
import { chromium } from 'playwright';

// Run from the repository root after building dist and the offline package.
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args: ['--enable-unsafe-swiftshader'],
});
const origin = 'https://preview.test';
const mime = {
  '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2',
};
const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const stage = scope => scope.getByRole('slider', { name: 'Yağ damlası', exact: true });
const specimens = scope => scope.locator('.liver-specimens');

async function loadAtV2(page) {
  await page.route(`${origin}/**`, async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/v2/') {
      await route.fulfill({ contentType: 'text/html', body: `<!doctype html><meta name="viewport" content="width=device-width">
        <style>*{margin:0}iframe{display:block;border:0;width:100%;height:100vh}</style>
        <iframe title="Model" src="./fatty-liver.html?inline=1"></iframe>` });
      return;
    }
    assert.ok(path.startsWith('/v2/'), path);
    const local = resolve('dist', decodeURIComponent(path.slice('/v2/'.length)));
    await route.fulfill({ body: await readFile(local), contentType: mime[extname(local)] ?? 'application/octet-stream' });
  });
  await page.goto(`${origin}/v2/`);
  return page.frameLocator('iframe');
}

async function assertMatchedPanels(scope, width) {
  const canvases = scope.locator('canvas');
  await expect(canvases).toHaveCount(2);
  await expect(canvases.nth(1)).toBeVisible();
  const [healthy, steatotic] = await Promise.all([canvases.nth(0).boundingBox(), canvases.nth(1).boundingBox()]);
  assert.ok(Math.abs(healthy.width - steatotic.width) <= 1 && Math.abs(healthy.height - steatotic.height) <= 1);
  assert.ok(width > 620 ? steatotic.x > healthy.x && healthy.y === steatotic.y : steatotic.y > healthy.y && healthy.x === steatotic.x);
  assert.ok(await scope.locator('html').evaluate(root => root.scrollWidth <= innerWidth));
}

async function manualControls(scope) {
  await expect(button(scope, 'Karaciğer')).toHaveAttribute('aria-pressed', 'true');
  await button(scope, 'Lobül').click();
  await expect(button(scope, 'Lobül')).toHaveAttribute('aria-pressed', 'true');
  await button(scope, 'Hepatosit').click();
  await expect(button(scope, 'Hepatosit')).toHaveAttribute('aria-pressed', 'true');
  const slider = stage(scope);
  await expect(slider).toBeEnabled();
  await slider.focus();
  await slider.press('End');
  await expect(slider).toHaveValue(await slider.getAttribute('max'));
  await slider.press('Home');
  await expect(slider).toHaveValue(await slider.getAttribute('min'));
  await button(scope, 'Sola döndür').click();
  await button(scope, 'Yakınlaştır').click();
  await button(scope, 'Kamerayı sıfırla').click();
  const labels = button(scope, 'Etiketler');
  const previous = await labels.getAttribute('aria-pressed');
  await labels.click();
  await expect(labels).toHaveAttribute('aria-pressed', previous === 'true' ? 'false' : 'true');
  await labels.click();
  await expect(labels).toHaveAttribute('aria-pressed', previous);
  await button(scope, 'Yeniden başlat').click();
  await expect(button(scope, 'Karaciğer')).toHaveAttribute('aria-pressed', 'true');
  await expect(slider).toHaveValue(await slider.getAttribute('min'));
}

async function fullPlayback(scope, page) {
  const play = button(scope, 'Oynat');
  const pause = button(scope, 'Duraklat');
  await play.click();
  await expect(pause).toBeVisible();
  await pause.click();
  await expect(play).toBeVisible();
  await play.click();
  const slider = stage(scope);
  await expect(button(scope, 'Hepatosit')).toHaveAttribute('aria-pressed', 'true', { timeout: 10000 });
  await expect(slider).toHaveValue(await slider.getAttribute('max'), { timeout: 10000 });
  await expect(button(scope, 'Hepatosit')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(scope, 'Lobül')).toHaveAttribute('aria-pressed', 'true', { timeout: 10000 });
  await expect(play).toBeVisible({ timeout: 10000 });
  await page.waitForTimeout(350);
  await expect(button(scope, 'Lobül')).toHaveAttribute('aria-pressed', 'true');
  await expect(specimens(scope)).toHaveAttribute('data-marked', 'true');
  await expect(slider).toHaveValue(await slider.getAttribute('max'));
  await button(scope, 'Hepatosit').click();
  await expect(slider).toHaveValue(await slider.getAttribute('max'));
  await button(scope, 'Yeniden başlat').click();
  await expect(button(scope, 'Karaciğer')).toHaveAttribute('aria-pressed', 'true');
  await expect(slider).toHaveValue(await slider.getAttribute('min'));
}

async function reducedPlayback(scope) {
  const play = button(scope, 'Oynat');
  const slider = stage(scope);
  await play.click();
  await expect(button(scope, 'Lobül')).toHaveAttribute('aria-pressed', 'true');
  await play.click();
  await expect(button(scope, 'Hepatosit')).toHaveAttribute('aria-pressed', 'true');
  await play.click();
  assert.ok(Number(await slider.inputValue()) > 0);
  await play.click();
  await expect(slider).toHaveValue(await slider.getAttribute('max'));
  await expect(button(scope, 'Hepatosit')).toHaveAttribute('aria-pressed', 'true');
  await play.click();
  await expect(button(scope, 'Lobül')).toHaveAttribute('aria-pressed', 'true');
  await expect(specimens(scope)).toHaveAttribute('data-marked', 'true');
  await expect(specimens(scope)).toHaveAttribute('data-playing', 'false');
}

try {
  for (const width of [1280, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: width === 390 ? 'reduce' : 'no-preference',
      isMobile: width === 390, hasTouch: width === 390 });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const frame = await loadAtV2(page);
    await assertMatchedPanels(frame, width);
    await manualControls(frame);
    if (width === 1280) await fullPlayback(frame, page);
    else await reducedPlayback(frame);
    assert.deepEqual(errors, []);
    console.log(`${width}px /v2/ iframe: linked panels, manual scales, keyboard stage, camera, labels, restart, ${width === 1280 ? 'playback and held end' : 'reduced-motion steps'}`);
    await page.close();
  }

  const page = await browser.newPage({ viewport: { width: 1280, height: 844 }, reducedMotion: 'reduce' });
  const network = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url())) network.push(request.url());
  });
  await page.goto(pathToFileURL(resolve('teslim/fatty-liver/model.html')).href);
  await assertMatchedPanels(page, 1280);
  await manualControls(page);
  assert.deepEqual(network, []);
  assert.deepEqual(errors, []);
  console.log('Offline model.html: working controls and no network requests');
} finally {
  await browser.close();
}
