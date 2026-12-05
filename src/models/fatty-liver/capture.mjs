import assert from 'node:assert/strict';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

// Run from the repository root after package.mjs.
const output = resolve('teslim/fatty-liver');
const frames = resolve('.qa/liver-frames');
const review = process.env.LIVER_REVIEW_DIR;
await mkdir(frames, { recursive: true });
if (review) await mkdir(review, { recursive: true });

const model = pathToFileURL(resolve(output, 'model.html'));
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args: ['--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1200, height: 680 }, reducedMotion: 'reduce' });
const errors = [];
const network = [];
page.on('pageerror', error => errors.push(error.message));
page.on('request', request => {
  if (/^https?:/.test(request.url())) network.push(request.url());
});

const settle = () => page.evaluate(() => new Promise(resolveFrame => {
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolveFrame)));
}));

async function setFrame(detail) {
  await page.evaluate(frame => window.dispatchEvent(new CustomEvent('liver-frame', { detail: frame })), detail);
  await settle();
}

async function load(variant) {
  model.searchParams.set('capture', variant);
  await page.goto(model.href);
  await page.locator('canvas').first().waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll('canvas')].every(canvas => canvas.width > 1 && canvas.height > 1));
  await page.evaluate(() => document.fonts.ready);
  await settle();
  assert.equal(await page.locator('canvas').count(), variant === 'pair' ? 2 : 1);
  assert.equal((await page.locator('body').innerText()).trim(), '');
}

const scene = (scale, stage = 0, marked = false) => ({ scale, stage, marked });
const endpoints = {
  organ: scene('organ'),
  lobule: scene('lobule', 0, true),
  start: scene('cell', 0, true),
  middle: scene('cell', 0.55, true),
  end: scene('cell', 1, true),
  return: scene('lobule', 1, true),
};

async function reviewStill(number, frame) {
  if (!review) return;
  await setFrame(frame);
  await page.screenshot({ path: resolve(review, `${number}.png`) });
}

function movieFrame(index) {
  if (index < 18) return endpoints.organ;
  if (index < 38) return endpoints.lobule;
  if (index < 46) return endpoints.start;
  if (index < 86) return scene('cell', (index - 45) / 40, true);
  if (index < 108) return endpoints.end;
  return endpoints.return;
}

try {
  await load('pair');
  for (const [number, key] of [['01', 'organ'], ['02', 'lobule'], ['03', 'start'], ['04', 'middle'], ['05', 'end'], ['06', 'return']]) {
    await reviewStill(number, endpoints[key]);
  }
  await setFrame(endpoints.end);
  await page.screenshot({ path: resolve(output, 'karsilastirma.png') });

  // The clip advances disease only while both panels remain at the same cell scale.
  // Reuse a captured frame when the timeline calls for a deliberate hold.
  let previous;
  let image;
  for (let index = 0; index < 132; index++) {
    const frame = movieFrame(index);
    if (frame !== previous) {
      await setFrame(frame);
      image = await page.screenshot({ type: 'jpeg', quality: 96 });
      previous = frame;
    }
    await writeFile(resolve(frames, `${String(index).padStart(3, '0')}.jpg`), image);
  }

  for (const [variant, name, number] of [['healthy', 'saglikli', '07'], ['diseased', 'yaglanma', '08']]) {
    await load(variant);
    await setFrame(endpoints.end);
    const still = resolve(output, `${name}.png`);
    await page.screenshot({ path: still });
    if (review) await copyFile(still, resolve(review, `${number}.png`));
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await load('pair');
  await setFrame(endpoints.end);
  const phone = resolve(output, 'telefon.png');
  await page.screenshot({ path: phone });
  if (review) await copyFile(phone, resolve(review, '09.png'));

  assert.deepEqual(errors, []);
  assert.deepEqual(network, []);
  console.log('Offline Chromium capture: paired and individual stills, 390 px phone comparison, 132 video frames');
} finally {
  await browser.close();
}
