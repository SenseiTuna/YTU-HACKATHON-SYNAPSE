import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';
import { createServer } from 'vite';

// node tests/pneumonia/browser.mjs [--capture]. A local FFmpeg with libvpx is
// required for capture. FFMPEG and PLAYWRIGHT_CHROMIUM_EXECUTABLE may be set.
const root = fileURLToPath(new URL('../../', import.meta.url));
const delivery = path.join(root, 'public/evidence/pneumonia');
const qa = path.join(root, '.qa', 'pneumonia');
const reviewer = process.env.REVIEW_DIR || path.join(qa, 'review');
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
const settle = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
function ff(args) {
  execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
    stdio: 'inherit'
  });
}
async function checkViewport(browser, url, width, height) {
  const phone = width < 500;
  const page = await browser.newPage({
    viewport: {
      width,
      height
    },
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: 'reduce',
    deviceScaleFactor: 1
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(url, {
      waitUntil: 'networkidle'
    });
    const stage = page.locator('.stage');
    const button = name => page.getByRole('button', {
      name,
      exact: true
    });
    const state = () => stage.evaluate(el => ({
      view: el.dataset.view,
      mode: el.dataset.playback,
      phase: +el.dataset.phase,
      disease: +el.dataset.disease,
      perfusion: +el.dataset.perfusion,
      yaw: +el.dataset.yaw,
      zoom: +el.dataset.zoom
    }));
    const changeRange = async (label, value) => {
      const input = page.getByRole('slider', {
        name: label
      });
      await input.evaluate((el, v) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, String(v));
        el.dispatchEvent(new Event('input', {
          bubbles: true
        }));
        el.dispatchEvent(new Event('change', {
          bubbles: true
        }));
      }, value);
      await settle(page);
    };
    await stage.locator('canvas[data-engine]').waitFor();
    assert.equal((await state()).view, 'organ');
    assert.equal((await state()).mode, 'paused');
    const initial = await state();
    await page.waitForTimeout(250);
    assert.deepEqual(await state(), initial, 'Reduced motion must leave the opening frame still');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({
      path: path.join(qa, width + '-organ.png'),
      fullPage: true
    });
    await button('Alveol kesiti').click();
    await settle(page);
    assert.equal((await state()).view, 'micro');
    await page.screenshot({
      path: path.join(qa, width + '-micro.png'),
      fullPage: true
    });
    await changeRange('Konsolidasyon', .64);
    await changeRange('Soluk evresi', .5);
    const set = await state();
    assert(Math.abs(set.phase - .5) < .011 && Math.abs(set.disease - .64) < .011);
    await button('Oynat').click();
    await expect.poll(async () => (await state()).perfusion).not.toBe(set.perfusion);
    await button('Duraklat').click();
    const paused = await state();
    assert.notEqual(paused.phase, set.phase);
    assert.equal(paused.disease, set.disease);
    await page.waitForTimeout(250);
    assert.deepEqual(await state(), paused);
    await changeRange('Soluk evresi', .96);
    await button('Oynat').click();
    await expect.poll(async () => (await state()).phase, {
      timeout: 8000
    }).toBeLessThan(.5);
    await button('Duraklat').click();
    await button('Konsolidasyonu izle').click();
    await expect.poll(async () => (await state()).mode).toBe('formation');
    const formationPhase = (await state()).phase;
    await expect.poll(async () => (await state()).disease, {
      timeout: 25000
    }).toBe(1);
    await expect.poll(async () => (await state()).mode).toBe('paused');
    assert.equal((await state()).phase, formationPhase);
    await page.waitForTimeout(300);
    assert.equal((await state()).disease, 1);
    await button('Yeniden başlat').click();
    await expect.poll(async () => (await state()).disease).toBeLessThan(.8);
    if ((await state()).mode !== 'paused') await button('Duraklat').click();
    const box = await stage.locator('canvas[data-engine]').boundingBox();
    assert(box.width >= 240 && box.height >= 160);
    await stage.scrollIntoViewIfNeeded();
    const bounds = await stage.boundingBox();
    const x = bounds.x + bounds.width / 2,
      y = bounds.y + bounds.height / 2;
    const home = await state();
    if (phone) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{
          x,
          y
        }]
      });
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{
          x: x + 32,
          y: y + 12
        }]
      });
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: []
      });
      await cdp.detach();
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 32, y + 12, {
        steps: 4
      });
      await page.mouse.up();
    }
    await expect.poll(async () => (await state()).yaw).not.toBe(home.yaw);
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, -120);
    await expect.poll(async () => (await state()).zoom).not.toBe(home.zoom);
    const labels = page.getByRole('checkbox', {
      name: 'Etiketler'
    });
    await labels.check();
    await expect(labels).toBeChecked();
    const overlay=stage.getByRole('img',{name:'Anatomi etiketleri'});
    const dots=overlay.locator('circle');
    await expect(overlay).toContainText('Bronchiolus respiratorius');
    await expect(overlay).toContainText('(respiratuvar bronşiyol)');
    await expect(overlay).toContainText('Alveoli pulmonis');
    await expect(dots).toHaveCount(3);
    await expect(dots.first()).toHaveAttribute('cx', /\d/);
    const lastPosition=await dots.first().getAttribute('cx');
    await stage.press('ArrowRight');
    await expect.poll(() => dots.first().getAttribute('cx')).not.toBe(lastPosition);
    await button('Akciğerler').click();
    assert.equal((await state()).view, 'organ');
    await expect(overlay).toContainText('Pulmo dexter');
    await expect(overlay).toContainText('(sağ akciğer)');
    await expect(overlay).toContainText('Lobus inferior');
    await expect(dots).toHaveCount(2);
    await labels.uncheck();
    await expect(overlay).toHaveCount(0);
    await page.goto(url + '?inline=1', {
      waitUntil: 'networkidle'
    });
    await page.locator('.stage canvas[data-engine]').waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    return {
      width,
      height,
      canvas: [box.width, box.height],
      loop: true,
      formationEndpoint: true,
      restart: true,
      drag: true,
      wheel: true,
      inline: true,
      errors
    };
  } finally {
    await page.close();
  }
}
async function capture(browser, url) {
  const size = {
    width: 1000,
    height: 600
  };
  const fps = 16;
  const page = await browser.newPage({
    viewport: size,
    reducedMotion: 'reduce',
    deviceScaleFactor: 1
  });
  const work = await mkdtemp(path.join(tmpdir(), 'vitruvian-render-'));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await Promise.all([delivery, reviewer].map(folder => mkdir(folder, {
      recursive: true
    })));
    await page.goto(url + '?blind=1&view=organ&phase=0&disease=1', {
      waitUntil: 'networkidle'
    });
    await page.locator('.stage canvas[data-engine]').waitFor();
    assert.equal((await page.locator('body').innerText()).trim(), '');
    assert.equal(await page.locator('audio,video').count(), 0);
    async function frame(view, phase, disease, perfusion) {
      await page.evaluate(detail => window.dispatchEvent(new CustomEvent('vitruvian-frame', {
        detail
      })), {
        view,
        phase,
        disease,
        perfusion
      });
      await settle(page);
      assert.equal(await page.locator('.stage').getAttribute('data-view'), view);
    }
    // Check actual screenshot pixels in both halves before taking a new shot.
    async function waitForDrawing() {
      await expect.poll(async () => {
        const shot = (await page.screenshot()).toString('base64');
        return page.evaluate(async png => {
          const image = new Image();
          image.src = 'data:image/png;base64,' + png;
          await image.decode();
          const canvas = document.createElement('canvas');
          canvas.width = 120;
          canvas.height = 72;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(image, 0, 0, 120, 72);
          const {
              data
            } = ctx.getImageData(0, 0, 120, 72),
            count = [0, 0];
          for (let y = 0; y < 72; y++) for (let x = 0; x < 120; x++) {
            const i = (y * 120 + x) * 4;
            if (Math.max(data[i], data[i + 1], data[i + 2]) > 80) count[Number(x >= 60)]++;
          }
          return Math.min(...count);
        }, shot);
      }, {
        timeout: 20000
      }).toBeGreaterThan(25);
    }
    const matched = [];
    for (const [name, disease] of [['healthy', 0], ['affected', 1]]) {
      await frame('micro', .5, disease, .36);
      await waitForDrawing();
      const png = await page.screenshot({
        path: path.join(delivery, name + '.png')
      });
      matched.push(png.toString('base64'));
    }
    // Same camera, breath and blood phase. The unselected cluster is the internal control.
    const changedPixels = await page.evaluate(async pair => {
      const canvas = document.createElement('canvas');
      canvas.width = 500;
      canvas.height = 300;
      const ctx = canvas.getContext('2d', {
        willReadFrequently: true
      });
      const buffers = [];
      for (const source of pair) {
        const image = new Image();
        image.src = 'data:image/png;base64,' + source;
        await image.decode();
        ctx.drawImage(image, 0, 0, 500, 300);
        buffers.push(ctx.getImageData(0, 0, 500, 300).data);
      }
      const result = [0, 0];
      for (let y = 0; y < 300; y++) for (let x = 0; x < 500; x++) {
        const i = (y * 500 + x) * 4;
        const distance = Math.abs(buffers[0][i] - buffers[1][i]) + Math.abs(buffers[0][i + 1] - buffers[1][i + 1]) + Math.abs(buffers[0][i + 2] - buffers[1][i + 2]);
        if (distance > 40) result[Number(x >= 250)]++;
      }
      return result;
    }, matched);
    assert(changedPixels[1] > 150 && changedPixels[0] < .15 * changedPixels[1], 'The change must be localized to the chosen cluster: ' + JSON.stringify(changedPixels));
    ff(['-i', path.join(delivery, 'healthy.png'), '-i', path.join(delivery, 'affected.png'), '-filter_complex', 'hstack=inputs=2', '-frames:v', '1', path.join(delivery, 'comparison.png')]);
    let index = 0,
      lastView = '';
    const file = i => path.join(work, 'frame-' + String(i).padStart(4, '0') + '.jpg');
    async function shot(view, phase, disease, perfusion, hold = 1) {
      await frame(view, phase, disease, perfusion);
      if (view !== lastView) await waitForDrawing();
      lastView = view;
      const source = file(index++);
      await page.screenshot({
        path: source,
        type: 'jpeg',
        quality: 95
      });
      for (let i = 1; i < hold; i++) await copyFile(source, file(index++));
    }
    // Overview -> normally ventilated section -> accelerated local consolidation
    // at a fixed breath -> complete respiratory cycle with the local material retained.
    await shot('organ', 0, 1, 0, 24);
    await shot('micro', 0, 0, 0, 12);
    const formationFrames = 6 * fps,
      breathFrames = 5 * fps;
    const bloodPhase = elapsedFrames => elapsedFrames / (2.4 * fps) % 1;
    for (let i = 1; i <= formationFrames; i++) await shot('micro', 0, i / formationFrames, bloodPhase(i));
    for (let i = 0; i <= breathFrames; i++) await shot('micro', i / breathFrames, 1, bloodPhase(formationFrames + i));
    for (let i = 1; i <= 20; i++) await shot('micro', 1, 1, bloodPhase(formationFrames + breathFrames + i));
    const clip = path.join(delivery, 'silent.webm');
    ff(['-framerate', String(fps), '-i', path.join(work, 'frame-%04d.jpg'), '-an', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '28', '-row-mt', '1', '-threads', '3', '-speed', '4', '-pix_fmt', 'yuv420p', clip]);
    await copyFile(clip, path.join(reviewer, 'sequence.webm'));
    // Review frames are decoded from the delivered video itself.
    const keyframes = [8, 29, 50, 80, 103, 130, 143, 152, 164, 172, 180, 196, 210, 225, 229, 232];
    const select = keyframes.map(n => 'eq(n\\,' + n + ')').join('+');
    ff(['-i', clip, '-vf', 'select=' + select, '-vsync', '0', path.join(reviewer, '%02d.png')]);
    assert.deepEqual(errors, []);
    return {
      ...size,
      fps,
      frames: index,
      seconds: index / fps,
      changedPixels,
      reviewFrames: keyframes,
      reviewer
    };
  } finally {
    await page.close();
    assert.equal(path.dirname(path.resolve(work)), path.resolve(tmpdir()));
    assert(path.basename(work).startsWith('vitruvian-render-'));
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
    port: 5239
  },
  logLevel: 'error'
});
let browser;
try {
  await server?.listen();
  const url = process.env.CASE_URL || server.resolvedUrls.local[0] + 'pneumonia.html';
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    args: ['--enable-unsafe-swiftshader', '--mute-audio']
  });
  if (process.argv.includes('--capture')) console.log(JSON.stringify(await capture(browser, url)));else {
    const reports = [];
    for (const [width, height] of [[1366, 900], [390, 844]]) reports.push(await checkViewport(browser, url, width, height));
    await writeFile(path.join(qa, 'checks.json'), JSON.stringify(reports, null, 2) + '\n');
    console.log(JSON.stringify(reports));
  }
} finally {
  await browser?.close();
  await server?.close();
}
