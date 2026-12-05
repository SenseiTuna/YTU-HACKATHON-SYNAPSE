import assert from 'node:assert/strict';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

// Run from the repository root after packaging the offline entry.
const output = resolve('teslim/kidney-stone');
const frames = resolve('.qa/renal-frames');
const review = process.env.KIDNEY_REVIEW_DIR;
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
  await page.evaluate(frame => window.dispatchEvent(new CustomEvent('renal-frame', { detail: frame })), detail);
  await page.waitForFunction(frame => {
    const grid = document.querySelector('.renal-specimens');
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

const overview = { view: 'overview', movement: 0, dilation: 0, flow: 0.18, particles: true };
const calyx = { ...overview, view: 'section' };
const travelling = { ...calyx, movement: 0.82 };
const impacted = { ...calyx, movement: 1 };
const swelling = { ...impacted, dilation: 0.58 };
const late = { ...impacted, dilation: 1 };

function hasAnatomy(image) {
  return page.evaluate(async base64 => {
    const specimen = new Image();
    specimen.src = `data:image/png;base64,${base64}`;
    await specimen.decode();
    const panels = document.querySelectorAll('.renal-specimen');
    const sample = document.createElement('canvas');
    sample.width = sample.height = 48;
    const painter = sample.getContext('2d');
    return [...panels].every(panel => {
      const bounds = panel.getBoundingClientRect();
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
      return squareSum / count - (sum / count) ** 2 > 25;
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

const end = { ...late, flow: 0.43 };
const flowAt = index => (index % 24) / 24;
function movieFrame(index) {
  if (index < 14) return overview;
  if (index < 29) return { ...calyx, flow: flowAt(index) };
  if (index < 60) return { ...calyx, movement: (index - 28) / 32, flow: flowAt(index) };
  if (index < 78) return { ...impacted, flow: flowAt(index) };
  if (index < 120) return { ...impacted, dilation: (index - 77) / 42, flow: flowAt(index) };
  if (index < 126) return { ...late, flow: flowAt(index) };
  return end;
}

try {
  await load('pair');
  await still(overview, undefined, '01');
  await still(calyx, 'kalikste-serbest.png', '02');
  await still(travelling, undefined, '03');
  await still(impacted, undefined, '04');
  await still(swelling, undefined, '05');
  await still(late, 'karsilastirma.png', '06');

  // The flow phase continues during the impaction pause and the independent dilation.
  // Only the last frames repeat the whole scene, including both sets of flow particles.
  let previous;
  let image;
  for (let index = 0; index < 144; index++) {
    const frame = movieFrame(index);
    if (frame !== previous) {
      await setFrame(frame);
      image = await page.screenshot({ type: 'jpeg', quality: 96 });
      previous = frame;
    }
    await writeFile(resolve(frames, `${String(index).padStart(3, '0')}.jpg`), image);
  }

  await load('healthy');
  await still({ ...late, particles: false }, 'saglikli.png', '07');
  await load('diseased');
  await still({ ...late, particles: false }, 'tikaniklik.png', '08');
  await still({ ...impacted, particles: false }, 'takilma.png');
  await still({ ...swelling, particles: false }, 'genisleme.png');

  await page.setViewportSize({ width: 390, height: 844 });
  await load('pair');
  await still(late, 'telefon.png', '09');

  assert.deepEqual(errors, []);
  assert.deepEqual(network, []);
  console.log('Offline Chromium capture: matched stills, calyx and obstruction stages, 390 px phone, 144 video frames');
} finally {
  await browser.close();
}
