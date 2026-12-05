import assert from 'node:assert/strict';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

// Run from the repository root after packaging the offline entry.
const output = resolve('teslim/parkinson');
const frames = resolve('.qa/parkinson-frames');
const review = process.env.PARKINSON_REVIEW_DIR;
await mkdir(frames, { recursive: true });
if (review) await mkdir(review, { recursive: true });

const model = pathToFileURL(resolve(output, 'model.html'));
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args: ['--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1200, height: 720 }, reducedMotion: 'reduce' });
const errors = [];
const network = [];
page.on('pageerror', error => errors.push(error.message));
page.on('request', request => {
  if (/^https?:/.test(request.url())) network.push(request.url());
});

const settle = () => page.evaluate(() => new Promise(done => {
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)));
}));

async function setFrame(detail) {
  await page.evaluate(frame => window.dispatchEvent(new CustomEvent('parkinson-frame', { detail: frame })), detail);
  await page.waitForFunction(frame => {
    const grid = document.querySelector('.parkinson-specimens');
    return grid && Object.entries(frame).every(([key, value]) => typeof value === 'number'
      ? Math.abs(Number(grid.dataset[key]) - value) < 0.000001
      : grid.dataset[key] === String(value));
  }, detail);
  await settle();
}

async function load(variant) {
  model.searchParams.set('capture', variant);
  await page.goto(model.href);
  await page.locator('canvas').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await settle();
  assert.equal(await page.locator('canvas').count(), variant === 'pair' ? 2 : 1);
  assert.equal((await page.locator('body').innerText()).trim(), '');
}

const overview = { view: 'overview', loss: 0, phase: 0, particles: true };
const source = { ...overview, view: 'pathway' };
const signal = { ...source, phase: 0.38 };
const release = { ...source, view: 'terminal', phase: 0.86 };
const partialLoss = { ...source, loss: 0.55 };
const depleted = { ...source, loss: 1 };
const reducedRelease = { ...release, loss: 1 };

function hasAnatomy(image) {
  return page.evaluate(async base64 => {
    const specimen = new Image();
    specimen.src = `data:image/png;base64,${base64}`;
    await specimen.decode();
    const panels = document.querySelectorAll('.parkinson-specimen');
    const sample = document.createElement('canvas');
    sample.width = sample.height = 48;
    const painter = sample.getContext('2d');
    return panels.length > 0 && [...panels].every(panel => {
      const bounds = panel.getBoundingClientRect();
      painter.clearRect(0, 0, 48, 48);
      painter.drawImage(specimen, bounds.x, bounds.y, bounds.width, bounds.height, 0, 0, 48, 48);
      const { data } = painter.getImageData(0, 0, 48, 48);
      let sum = 0;
      let squareSum = 0;
      for (let index = 0; index < data.length; index += 4) {
        const luminance = (data[index] + data[index + 1] + data[index + 2]) / 3;
        sum += luminance;
        squareSum += luminance ** 2;
      }
      const count = data.length / 4;
      return squareSum / count - (sum / count) ** 2 > 16;
    });
  }, image.toString('base64'));
}

async function still(frame, filename, number) {
  if (!filename && !review) return;
  const path = filename ? resolve(output, filename) : resolve(review, `${number}.png`);
  for (let attempt = 0; attempt < 4; attempt++) {
    await setFrame(frame);
    const picture = await page.screenshot();
    if (await hasAnatomy(picture)) {
      await writeFile(path, picture);
      if (filename && number && review) await copyFile(path, resolve(review, `${number}.png`));
      return;
    }
  }
  throw new Error(`Blank specimen in ${path}`);
}

try {
  await load('pair');
  await still(overview, undefined, '01');
  await still(source, undefined, '02');
  await still(signal, undefined, '03');
  await still(release, undefined, '04');
  await still(partialLoss, undefined, '05');
  await still(depleted, 'karsilastirma.png', '06');
  await still(reducedRelease, 'salinim.png', '07');

  // Sample the same timeline and following camera the live Play button drives.
  for (let index = 0; index < 180; index++) {
    await setFrame({ timeMs: index * 1000 / 12, particles: true });
    const image = await page.screenshot({ type: 'jpeg', quality: 96 });
    await writeFile(resolve(frames, `${String(index).padStart(3, '0')}.jpg`), image);
  }

  await load('healthy');
  await still({ ...depleted, particles: false }, 'saglikli.png', '08');
  await load('diseased');
  await still({ ...depleted, particles: false }, 'parkinson.png', '09');

  await page.setViewportSize({ width: 390, height: 844 });
  await load('pair');
  await still(depleted, 'telefon.png', '10');
  await still(reducedRelease, 'telefon-salinim.png', '11');

  assert.deepEqual(errors, []);
  assert.deepEqual(network, []);
  console.log('Offline Chromium capture: matched stills, 390 px phone, 180 video frames');
} finally {
  await browser.close();
}
