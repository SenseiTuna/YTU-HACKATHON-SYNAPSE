import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';
import { createServer } from 'vite';

// Run from this checkout with Node 22+ and Playwright Chromium.
// Use --capture for the PNGs and silent clip. Set FFMPEG or use an ffmpeg on PATH.
const root = fileURLToPath(new URL('../../', import.meta.url));
const qa = path.join(root, '.qa', 'ibs');
const evidence = path.join(root, 'public', 'evidence', 'ibs');
const review = process.env.REVIEW_DIR || path.join(qa, 'review');
const settle = page => page.evaluate(() => new Promise(resolve => {
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}));
const near = (a, b) => Math.abs(a - b) < .012;

// Track the ochre bolus in each half of the actual WebGL render. Coordinates
// are fractions of the image height, independent of device width and density.
async function boluses(page, stage) {
  const png = (await stage.locator('canvas').screenshot()).toString('base64');
  return page.evaluate(async src => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + src;
    await image.decode();
    const sample = document.createElement('canvas');
    sample.width = image.width;
    sample.height = image.height;
    const ctx = sample.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, sample.width, sample.height).data;
    const areas = [0, 0],
      sumY = [0, 0];
    for (let i = 0; i < pixels.length; i += 4) {
      const red = pixels[i],
        green = pixels[i + 1],
        blue = pixels[i + 2];
      if (red > 70 && red - green > 6 && green - blue > 10) {
        const x = i / 4 % sample.width;
        const side = Number(x >= sample.width / 2);
        areas[side]++;
        sumY[side] += Math.floor(i / 4 / sample.width);
      }
    }
    return {
      areas,
      centers: sumY.map((y, side) => y / (areas[side] * sample.height))
    };
  }, png);
}
async function check(browser, url, width, height) {
  const phone = width < 500;
  const page = await browser.newPage({
    viewport: {
      width,
      height
    },
    hasTouch: phone,
    isMobile: phone,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce'
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const stage = page.locator('.stage');
  const button = name => page.getByRole('button', {
    name,
    exact: true
  });
  const state = () => stage.evaluate(el => ({
    view: el.dataset.view,
    phase: +el.dataset.phase,
    motion: +el.dataset.motion,
    sensation: +el.dataset.sensation,
    playback: el.dataset.playback,
    yaw: +el.dataset.yaw,
    zoom: +el.dataset.zoom
  }));
  async function scrub(name, value) {
    await page.getByRole('slider', {
      name,
      exact: true
    }).evaluate((el, v) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, String(v));
      el.dispatchEvent(new Event('input', {
        bubbles: true
      }));
      el.dispatchEvent(new Event('change', {
        bubbles: true
      }));
    }, value);
    await settle(page);
  }
  try {
    await page.goto(url, {
      waitUntil: 'networkidle'
    });
    await stage.locator('canvas[data-engine]').waitFor();
    const start = await state();
    assert.equal(start.view, 'organ');
    assert.equal(start.playback, 'paused');
    await page.waitForTimeout(300);
    assert.deepEqual(await state(), start);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({
      path: path.join(qa, width + '-organ.png'),
      fullPage: true
    });
    await button('Hareket').click();
    await expect.poll(async () => Math.min(...(await boluses(page, stage)).areas)).toBeGreaterThan(25);
    const entry = await boluses(page, stage);
    assert(Math.abs(entry.centers[0] - entry.centers[1]) < .025, 'Boluses must start at the same level');
    assert(Math.abs(entry.areas[0] / entry.areas[1] - 1) < .15, 'Boluses must begin at matching scale');
    await scrub('Hareket evresi', .44);
    const motility = await state();
    assert(near(motility.phase, .44));
    const middle = await boluses(page, stage);
    assert(middle.centers[0] > middle.centers[1] + .08, 'Healthy bolus must lead at the matching phase');
    await button('Duyum').click();
    await scrub('Duyum evresi', .28);
    assert(near((await state()).motion, .44));
    await button('Hareket').click();
    assert(near((await state()).phase, .44));
    await page.screenshot({
      path: path.join(qa, width + '-motion.png'),
      fullPage: true
    });
    await button('Oynat').click();
    await expect.poll(async () => (await state()).phase).toBeGreaterThan(motility.phase);
    await button('Duraklat').click();
    const paused = await state();
    assert(near(paused.sensation, .28));
    await page.waitForTimeout(220);
    assert.deepEqual(await state(), paused);
    await button('Oynat').click();
    for (const [tab, clock, other] of [['Hareket', 'motion', 'sensation'], ['Duyum', 'sensation', 'motion']]) {
      if (clock === 'sensation') {
        await button(tab).click();
        assert(near((await state()).phase, .28));
        await button('Oynat').click();
      }
      const untouched = (await state())[other];
      await expect.poll(async () => (await state()).playback, {
        timeout: 25000
      }).toBe('paused');
      assert.equal((await state())[clock], 1);
      assert.equal((await state())[other], untouched);
      if (clock === 'motion') {
        const exit = await boluses(page, stage);
        assert(exit.centers.every((y, side) => y > entry.centers[side] + .2), 'Both boluses must reach the distal end');
        assert(Math.abs(exit.centers[0] - exit.centers[1]) < .025, 'Matched transit ends must line up');
      }
      await page.waitForTimeout(250);
      assert.equal((await state())[clock], 1);
      if (clock === 'sensation') await page.screenshot({
        path: path.join(qa, width + '-sensation.png'),
        fullPage: true
      });
      await button('Yeniden başlat').click();
      await expect.poll(async () => (await state())[clock]).toBeLessThan(.5);
      await expect.poll(async () => (await state()).playback).toBe('playing');
      await button('Duraklat').click();
    }
    const canvas = stage.locator('canvas[data-engine]');
    await canvas.scrollIntoViewIfNeeded();
    const bounds = await canvas.boundingBox();
    assert(bounds.width >= 240 && bounds.height >= 160);
    const x = bounds.x + bounds.width / 2,
      y = bounds.y + bounds.height / 2;
    const home = await state();
    if (phone) {
      const protocol = await page.context().newCDPSession(page);
      await protocol.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{
          x,
          y
        }]
      });
      await protocol.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{
          x: x + 30,
          y: y + 10
        }]
      });
      await protocol.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: []
      });
      await protocol.detach();
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 30, y + 10, {
        steps: 4
      });
      await page.mouse.up();
    }
    await expect.poll(async () => (await state()).yaw).not.toBe(home.yaw);
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, -115);
    await expect.poll(async () => (await state()).zoom).not.toBe(home.zoom);
    const labels = page.getByRole('checkbox', {
      name: 'Etiketler'
    });
    await labels.check();
    await expect(labels).toBeChecked();
    const overlay = stage.getByRole('img', {
      name: 'Anatomik yapılar'
    });
    await expect(overlay).toContainText('Enterik sinir ağı');
    await expect(overlay).toContainText('Duyusal iletim yolu');
    await button('Hareket').click();
    await expect(overlay).toContainText('Lumen');
    await expect(overlay).toContainText('(iç boşluk)');
    await expect(overlay).toContainText('Tunica muscularis');
    await expect(overlay).toContainText('(kas tabakası)');
    const dot = overlay.locator('circle').first();
    await expect(dot).toHaveAttribute('cx', /\d/);
    const previous = await dot.getAttribute('cx');
    await stage.press('ArrowRight');
    await expect.poll(() => dot.getAttribute('cx')).not.toBe(previous);
    await button('Kolon').click();
    await expect(overlay).toContainText('Colon');
    await expect(overlay).toContainText('(kalın bağırsak)');
    await labels.uncheck();
    await expect(labels).not.toBeChecked();
    await expect(overlay).toHaveCount(0);
    assert.equal((await state()).view, 'organ');
    await page.goto(url + '?inline=1', {
      waitUntil: 'networkidle'
    });
    await stage.locator('canvas[data-engine]').waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    return {
      width,
      height,
      canvas: [bounds.width, bounds.height],
      independentClocks: true,
      endpointsHeld: true,
      restarts: true,
      paused: true,
      rotation: true,
      zoom: true,
      inline: true,
      errors
    };
  } finally {
    await page.close();
  }
}
function ffmpeg(args) {
  execFileSync(process.env.FFMPEG || 'ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
    stdio: 'inherit'
  });
}
async function capture(browser, url) {
  const width = 1000,
    height = 620,
    fps = 16;
  const page = await browser.newPage({
    viewport: {
      width,
      height
    },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce'
  });
  const work = await mkdtemp(path.join(tmpdir(), 'vitruvian-frames-'));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await Promise.all([evidence, review].map(dir => mkdir(dir, {
      recursive: true
    })));
    await page.goto(url + '?blind=1&view=organ&phase=0&variant=pair', {
      waitUntil: 'networkidle'
    });
    const stage = page.locator('.stage');
    await stage.locator('canvas[data-engine]').first().waitFor();
    assert.equal((await page.locator('body').innerText()).trim(), '');
    assert.equal(await page.locator('audio,video').count(), 0);
    let lastLayout = '';
    async function frame(view, phase, variant = 'pair') {
      await page.evaluate(detail => window.dispatchEvent(new CustomEvent('vitruvian-frame', {
        detail
      })), {
        view,
        phase,
        variant
      });
      await settle(page);
      assert.equal(await stage.getAttribute('data-view'), view);
      assert.equal(await stage.getAttribute('data-variant'), variant);
      assert.equal(+(await stage.getAttribute('data-zoom')), 1);
      assert.equal(+(await stage.getAttribute('data-yaw')), 0);
      assert(near(+(await stage.getAttribute('data-phase')), phase));
      if (lastLayout !== view + variant) {
        // New Three canvases may exist in the DOM before the GPU presents them.
        await expect.poll(async () => {
          const screenshot = (await page.screenshot()).toString('base64');
          return page.evaluate(async png => {
            const image = new Image();
            image.src = 'data:image/png;base64,' + png;
            await image.decode();
            const sample = document.createElement('canvas');
            sample.width = 96;
            sample.height = 60;
            const ctx = sample.getContext('2d');
            ctx.drawImage(image, 0, 0, 96, 60);
            const pixels = ctx.getImageData(0, 0, 96, 60).data;
            const counts = [0, 0];
            for (let i = 0; i < pixels.length; i += 4) {
              if (Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) > 80) counts[Number(i / 4 % 96 >= 48)]++;
            }
            return Math.min(...counts);
          }, screenshot);
        }, {
          timeout: 20000
        }).toBeGreaterThan(25);
      }
      lastLayout = view + variant;
    }
    for (const [file, view, phase, variant] of [['healthy', 'motion', .58, 'healthy'], ['affected', 'motion', .58, 'affected'], ['comparison', 'motion', .58, 'pair'], ['sensation', 'sensation', .78, 'pair']]) {
      await frame(view, phase, variant);
      await page.screenshot({
        path: path.join(evidence, file + '.png')
      });
    }
    // Isolate the gut wall on the left of the single-specimen framing and the
    // separate central pathway on the right. Compare like-for-like browser pixels.
    const sensoryShots = [];
    for (const [phase, variant] of [[0, 'healthy'], [.78, 'healthy'], [.78, 'affected']]) {
      await frame('sensation', phase, variant);
      sensoryShots.push((await page.screenshot()).toString('base64'));
    }
    const sensoryPixels = await page.evaluate(async images => {
      const sample = document.createElement('canvas');
      sample.width = 500;
      sample.height = 310;
      const ctx = sample.getContext('2d', {
        willReadFrequently: true
      });
      const buffers = [];
      for (const source of images) {
        const image = new Image();
        image.src = 'data:image/png;base64,' + source;
        await image.decode();
        ctx.drawImage(image, 0, 0, sample.width, sample.height);
        buffers.push(ctx.getImageData(0, 0, sample.width, sample.height).data);
      }
      const results = {
        wallMoved: 0,
        wallDifference: 0,
        signalDifference: 0
      };
      const differs = (a, b, i) => [0, 1, 2].reduce((total, c) => total + Math.abs(buffers[a][i + c] - buffers[b][i + c]), 0) > 24;
      for (let y = 0; y < sample.height; y++) for (let x = 0; x < sample.width; x++) {
        const i = (y * sample.width + x) * 4;
        if (x < sample.width * .47 && y > sample.height * .38 && y < sample.height * .82) {
          if (differs(0, 1, i)) results.wallMoved++;
          if (differs(1, 2, i)) results.wallDifference++;
        }
        if (x > sample.width * .5 && differs(1, 2, i)) results.signalDifference++;
      }
      return results;
    }, sensoryShots);
    assert(sensoryPixels.wallMoved > 100, 'The stimulus must move the gut wall');
    assert(sensoryPixels.wallDifference < sensoryPixels.wallMoved * .025 + 4, 'Both sensory specimens must deform equally');
    assert(sensoryPixels.signalDifference > 25, 'The central response must differ at the same wall stretch');
    let index = 0;
    const keyframes = [];
    const dest = i => path.join(work, 'frame-' + String(i).padStart(4, '0') + '.jpg');
    async function shot(view, phase, {
      hold = 1,
      key = false
    } = {}) {
      await frame(view, phase);
      if (key) keyframes.push(index);
      const source = dest(index++);
      await page.screenshot({
        path: source,
        type: 'jpeg',
        quality: 95
      });
      for (let i = 1; i < hold; i++) await copyFile(source, dest(index++));
    }
    await shot('organ', 0, {
      hold: 22,
      key: true
    });
    for (const [view, duration] of [['motion', 5], ['sensation', 4]]) {
      await shot(view, 0, {
        hold: 10,
        key: true
      });
      const frames = duration * fps;
      const marks = new Set([.12, .26, .42, .55, .70, .84, 1].map(f => Math.round(f * frames)));
      for (let i = 1; i <= frames; i++) await shot(view, i / frames, {
        key: marks.has(i)
      });
      await shot(view, 1, {
        hold: 14
      });
    }
    const clip = path.join(evidence, 'silent.webm');
    ffmpeg(['-framerate', String(fps), '-i', path.join(work, 'frame-%04d.jpg'), '-an', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '27', '-row-mt', '1', '-threads', '3', '-speed', '4', '-pix_fmt', 'yuv420p', clip]);
    await copyFile(clip, path.join(review, 'sequence.webm'));
    const select = keyframes.map(n => 'eq(n\\,' + n + ')').join('+');
    ffmpeg(['-i', clip, '-vf', 'select=' + select, '-vsync', '0', path.join(review, '%02d.png')]);
    await page.setViewportSize({
      width: 390,
      height: 844
    });
    for (const [name, view, phase] of [['phone-01', 'motion', .58], ['phone-02', 'sensation', .78]]) {
      await frame(view, phase);
      await page.screenshot({
        path: path.join(review, name + '.png')
      });
    }
    assert.deepEqual(errors, []);
    return {
      width,
      height,
      fps,
      frames: index,
      seconds: index / fps,
      review,
      keyframes,
      sensoryPixels
    };
  } finally {
    await page.close();
    assert.equal(path.dirname(path.resolve(work)), path.resolve(tmpdir()));
    assert(path.basename(work).startsWith('vitruvian-frames-'));
    await rm(work, {
      recursive: true,
      force: true
    });
  }
}
await mkdir(qa, {
  recursive: true
});
const server = process.env.CASE_URL ? null : await createServer({
  root,
  server: {
    host: '127.0.0.1',
    port: 5249
  },
  logLevel: 'error'
});
let browser;
try {
  await server?.listen();
  const url = process.env.CASE_URL || server.resolvedUrls.local[0] + 'ibs.html';
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    args: ['--enable-unsafe-swiftshader', '--mute-audio']
  });
  if (process.argv.includes('--capture')) console.log(JSON.stringify(await capture(browser, url)));else {
    const profiles = [];
    for (const [w, h] of [[1366, 900], [390, 844]]) profiles.push(await check(browser, url, w, h));
    await writeFile(path.join(qa, 'checks.json'), JSON.stringify(profiles, null, 2) + '\n');
    console.log(JSON.stringify(profiles));
  }
} finally {
  await browser?.close();
  await server?.close();
}
