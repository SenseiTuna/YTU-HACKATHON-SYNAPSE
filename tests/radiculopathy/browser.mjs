import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';
import { build, preview } from 'vite';

// node tests/radiculopathy/browser.mjs [--capture]. Capture needs FFmpeg with
// libvpx-vp9 on PATH or in FFMPEG. An installed Chrome can be selected through
// PLAYWRIGHT_CHROMIUM_EXECUTABLE. CASE_URL may point at an existing production entry.
const root = fileURLToPath(new URL('../../', import.meta.url));
const evidence = path.join(root, 'public', 'evidence', 'radiculopathy');
const reports = path.join(root, '.qa', 'radiculopathy');
const review = process.env.REVIEW_DIR || path.join(reports, 'review');
const regions = {
  lumbar: 'Bel (L4–L5)',
  cervical: 'Boyun (C5–C6)'
};
const views = {
  sagittal: 'Sagittal',
  axial: 'Aksiyel',
  distribution: 'Dağılım'
};
const variants = {
  healthy: 'Sağlıklı',
  affected: 'Hernili'
};
const dimensions = {
  width: 1000,
  height: 620
};
const near = (left, right, tolerance = .012) => Math.abs(left - right) < tolerance;
const settle = page => page.evaluate(() => new Promise(resolve => {
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}));
async function checkProfile(browser, url, width, height) {
  const phone = width < 500;
  const page = await browser.newPage({
    viewport: {
      width,
      height
    },
    deviceScaleFactor: 1,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: 'reduce'
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const stage = page.locator('.stage');
  const canvas = stage.locator('canvas[data-engine]');
  const button = name => page.getByRole('button', {
    name,
    exact: true
  });
  const state = () => stage.evaluate(el => ({
    region: el.dataset.region,
    view: el.dataset.view,
    variant: el.dataset.variant,
    phase: +el.dataset.phase,
    progress: +el.dataset.progress,
    playback: el.dataset.playback,
    yaw: +el.dataset.yaw,
    zoom: +el.dataset.zoom
  }));
  async function scrub(value) {
    await page.getByRole('slider', {
      name: 'Çekim evresi'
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
  async function turn() {
    await canvas.scrollIntoViewIfNeeded();
    const rect = await canvas.boundingBox();
    assert(rect.width >= 240 && rect.height >= 150);
    const x = rect.x + rect.width / 2,
      y = rect.y + rect.height / 2;
    if (phone) {
      const devtools = await page.context().newCDPSession(page);
      await devtools.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{
          x,
          y
        }]
      });
      await devtools.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{
          x: x + 29,
          y: y + 13
        }]
      });
      await devtools.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: []
      });
      await devtools.detach();
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 29, y + 13, {
        steps: 4
      });
      await page.mouse.up();
    }
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, -110);
  }
  try {
    await page.goto(url, {
      waitUntil: 'networkidle'
    });
    await canvas.waitFor();
    const initial = await state();
    assert.equal(initial.region, 'lumbar');
    assert.equal(initial.view, 'sagittal');
    assert.equal(initial.playback, 'paused');
    await page.waitForTimeout(250);
    assert.deepEqual(await state(), initial);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    for (const [region, label] of Object.entries(regions)) {
      await button(label).click();
      await expect(stage).toHaveAttribute('data-region', region);
      await expect(stage).toHaveAttribute('data-view', 'sagittal');
      await settle(page);
      await page.screenshot({
        path: path.join(reports, width + '-' + region + '-sagittal.png'),
        fullPage: true
      });
      await button(views.axial).click();
      await scrub(.52);
      const chosen = await state();
      assert.equal(chosen.view, 'axial');
      assert(near(chosen.progress, .52));
      assert.equal(chosen.playback, 'paused');
      await turn();
      await expect.poll(async () => (await state()).yaw).not.toBe(chosen.yaw);
      await expect.poll(async () => (await state()).zoom).not.toBe(chosen.zoom);
      const pose = await state();
      for (const [variant, title] of Object.entries(variants)) {
        await button(title).click();
        const matched = await state();
        assert.equal(matched.view, 'axial');
        assert.equal(matched.variant, variant);
        assert.equal(matched.region, region);
        assert.equal(matched.phase, chosen.phase);
        assert.equal(matched.yaw, pose.yaw);
        assert.equal(matched.zoom, pose.zoom);
      }
      await button('Kamerayı sıfırla').click();
      const reset = await state();
      assert.equal(reset.yaw, 0);
      assert.equal(reset.zoom, 1);
      const labels = page.getByRole('checkbox', {
        name: 'Etiketler'
      });
      await labels.check();
      await expect(labels).toBeChecked();
      const overlay = stage.getByRole('img', { name: 'Anatomik yapılar' });
      for (const term of ['Anulus fibrosus', '(fibröz halka)', 'Nucleus pulposus',
        '(jelatinöz çekirdek)', 'Foramen intervertebrale', '(omurlar arası delik)',
        region === 'lumbar' ? 'Radix L5' : 'Radix C6']) {
        await expect(overlay).toContainText(term);
      }
      if (region === 'lumbar') await expect(overlay).toContainText('Radix L4');
      const anchor = overlay.locator('circle').first();
      await expect(anchor).toHaveAttribute('cx', /\d/);
      const projected = await anchor.getAttribute('cx');
      await stage.press('ArrowRight');
      await expect.poll(() => anchor.getAttribute('cx')).not.toBe(projected);
      await button(views.distribution).click();
      await expect(overlay).toContainText(region === 'lumbar' ? '(ayak sırtı)' : '(başparmak)');
      await button(views.sagittal).click();
      await expect(overlay).toContainText('Discus intervertebralis');
      await expect(overlay).toContainText('(omurlar arası disk)');
      await labels.uncheck();
      await expect(labels).not.toBeChecked();
      await expect(overlay).toHaveCount(0);
      await button(views.axial).click();
      await settle(page);
      await page.screenshot({
        path: path.join(reports, width + '-' + region + '-axial.png'),
        fullPage: true
      });
      // Run the entry, cross both view boundaries, hold the end, then repeat.
      await button('Yeniden başlat').click();
      await expect(stage).toHaveAttribute('data-view', 'sagittal');
      await expect(stage).toHaveAttribute('data-playback', 'playing');
      await button('Duraklat').click();
      const paused = await state();
      await page.waitForTimeout(220);
      assert.deepEqual(await state(), paused);
      await button('Oynat').click();
      await expect(stage).toHaveAttribute('data-view', 'axial', {
        timeout: 20000
      });
      await expect(stage).toHaveAttribute('data-view', 'distribution', {
        timeout: 20000
      });
      await expect(stage).toHaveAttribute('data-playback', 'paused', {
        timeout: 20000
      });
      const end = await state();
      assert.equal(end.region, region);
      assert.equal(end.phase, 1);
      assert.equal(end.progress, 1);
      await page.waitForTimeout(250);
      assert.deepEqual(await state(), end);
      await page.screenshot({
        path: path.join(reports, width + '-' + region + '-distribution.png'),
        fullPage: true
      });
      await button('Yeniden başlat').click();
      await expect(stage).toHaveAttribute('data-view', 'sagittal');
      assert((await state()).progress < .2);
      assert.equal((await state()).region, region);
      await button('Duraklat').click();
    }
    await page.goto(url + '?inline=1&region=cervical', {
      waitUntil: 'networkidle'
    });
    await canvas.waitFor();
    assert.equal((await state()).region, 'cervical');
    assert.equal(await page.locator('header').count(), 0);
    await button(views.distribution).click();
    assert.equal((await state()).view, 'distribution');
    await page.emulateMedia({
      reducedMotion: 'no-preference'
    });
    await button('Yeniden başlat').click();
    await expect(stage).toHaveAttribute('data-playback', 'playing');
    await page.emulateMedia({
      reducedMotion: 'reduce'
    });
    await expect(stage).toHaveAttribute('data-playback', 'paused');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    return {
      width,
      height,
      regions: Object.keys(regions),
      reducedMotion: true,
      matchedPose: true,
      fullTours: true,
      endpointsHeld: true,
      restarts: true,
      drag: true,
      wheel: true,
      inline: true,
      errors
    };
  } finally {
    await page.close();
  }
}
async function nonempty(page) {
  await expect.poll(async () => {
    const source = (await page.screenshot()).toString('base64');
    return page.evaluate(async png => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + png;
      await image.decode();
      const target = document.createElement('canvas');
      target.width = 100;
      target.height = 62;
      const ctx = target.getContext('2d');
      ctx.drawImage(image, 0, 0, 100, 62);
      const data = ctx.getImageData(0, 0, 100, 62).data;
      let count = 0;
      for (let i = 0; i < data.length; i += 4) if (Math.max(data[i], data[i + 1], data[i + 2]) > 80) count++;
      return count;
    }, source);
  }, {
    timeout: 25000
  }).toBeGreaterThan(65);
}
async function differences(page, pair) {
  return page.evaluate(async images => {
    const target = document.createElement('canvas');
    target.width = 500;
    target.height = 310;
    const ctx = target.getContext('2d', {
      willReadFrequently: true
    });
    const buffers = [];
    for (const source of images) {
      const image = new Image();
      image.src = 'data:image/png;base64,' + source;
      await image.decode();
      ctx.drawImage(image, 0, 0, target.width, target.height);
      buffers.push(ctx.getImageData(0, 0, target.width, target.height).data);
    }
    let changed = 0,
      farLeft = 0,
      right = 0,
      sumX = 0,
      sumY = 0, top = target.height, bottom = -1;
    for (let y = 0; y < target.height; y++) for (let x = 0; x < target.width; x++) {
      const i = (y * target.width + x) * 4;
      const d = Math.abs(buffers[0][i] - buffers[1][i]) + Math.abs(buffers[0][i + 1] - buffers[1][i + 1]) + Math.abs(buffers[0][i + 2] - buffers[1][i + 2]);
      if (d < 33) continue;
      changed++;
      sumX += x;
      sumY += y;
      top = Math.min(top,y);
      bottom = Math.max(bottom,y);
      if (x < .42 * target.width) farLeft++;
      if (x >= .50 * target.width) right++;
    }
    return {
      changed,
      farLeft,
      right,
      height: (bottom-top+1)/target.height,
      centerX: sumX / (changed * target.width),
      centerY: sumY / (changed * target.height)
    };
  }, pair);
}
async function sheet(page, tiles) {
  return page.evaluate(async images => {
    const panelWidth = 600,
      panelHeight = 372,
      caption = 36;
    const target = document.createElement('canvas');
    target.width = panelWidth * 2;
    target.height = (panelHeight + caption) * 2;
    const ctx = target.getContext('2d');
    ctx.fillStyle = '#0b161e';
    ctx.fillRect(0, 0, target.width, target.height);
    ctx.fillStyle = '#e3ece9';
    ctx.font = '18px system-ui';
    ctx.textBaseline = 'middle';
    for (const [index, tile] of images.entries()) {
      const image = new Image();
      image.src = 'data:image/png;base64,' + tile.png;
      await image.decode();
      const x = index % 2 * panelWidth,
        y = Math.floor(index / 2) * (panelHeight + caption);
      ctx.drawImage(image, x, y, panelWidth, panelHeight);
      ctx.fillText(tile.title, x + 16, y + panelHeight + caption / 2);
    }
    return target.toDataURL('image/png').split(',')[1];
  }, tiles);
}
// On the unrotated axial registration, measure the visible interface between
// the cool disc margin and the warm exiting root in the patient-left foramen.
// Compare each column against its healthy partner to exclude stationary bone.
async function cervicalApposition(page, pair) {
  return page.evaluate(async images => {
    const columns = [];
    for (const source of images) {
      const image = new Image();
      image.src = 'data:image/png;base64,' + source;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 1000;
      canvas.height = 620;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0, 1000, 620);
      const data = ctx.getImageData(0, 0, 1000, 620).data;
      const gaps = [];
      for (let x = 630; x < 720; x++) {
        let disc = -Infinity, gap = Infinity;
        for (let y = 320; y < 412; y++) {
          const i = (y * 1000 + x) * 4;
          const [r, g, b] = data.subarray(i, i + 3);
          if (b - r > 13 && r > 100 && g - r > 7) disc = y;
          if (r - b > 22 && g - b > 10 && r > 140) {
            gap = y - disc - 1;
            break;
          }
        }
        gaps.push(gap);
      }
      columns.push(gaps);
    }
    let longest = 0, run = 0;
    for (let x = 0; x < columns[0].length; x++) {
      run = columns[0][x] > 4 && columns[1][x] <= 1 ? run + 1 : 0;
      longest = Math.max(longest, run);
    }
    return longest;
  }, pair);
}
function ffmpeg(args) {
  execFileSync(process.env.FFMPEG || 'ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
    stdio: 'inherit'
  });
}
async function capture(browser, url, work) {
  const fps = 16;
  const page = await browser.newPage({
    viewport: dimensions,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce'
  });
  const stage = page.locator('.stage');
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  let lastView = '';
  async function seek(region, view, variant, phase) {
    await page.evaluate(detail => window.dispatchEvent(new CustomEvent('vitruvian-frame', {
      detail
    })), {
      region,
      view,
      variant,
      phase
    });
    await settle(page);
    assert.equal(await stage.getAttribute('data-region'), region);
    assert.equal(await stage.getAttribute('data-view'), view);
    assert.equal(await stage.getAttribute('data-variant'), variant);
    assert(near(+(await stage.getAttribute('data-phase')), phase));
    assert.equal(+(await stage.getAttribute('data-yaw')), 0);
    assert.equal(+(await stage.getAttribute('data-zoom')), 1);
    if (lastView !== region + view + variant) await nonempty(page);
    lastView = region + view + variant;
  }
  try {
    await page.goto(url + '?blind=1&region=lumbar&view=sagittal&phase=0', {
      waitUntil: 'networkidle'
    });
    await stage.locator('canvas[data-engine]').waitFor();
    assert.equal((await page.locator('body').innerText()).trim(), '');
    assert.equal(await page.locator('audio,video').count(), 0);
    const tiles = [], axialChanges = {}, skinChanges = {};
    for (const [region, label] of Object.entries(regions)) {
      const matched = [];
      for (const [variant, title] of Object.entries(variants)) {
        await seek(region, 'axial', variant, 1);
        const image = await page.screenshot({
          path: path.join(work, region + '-' + variant + '.png')
        });
        await writeFile(path.join(reports, region + '-' + variant + '.png'), image);
        const png = image.toString('base64');
        matched.push(png);
        tiles.push({
          png,
          title: label + ', ' + title.toLocaleLowerCase('tr')
        });
      }
      const diff = await differences(page, matched);
      axialChanges[region] = diff;
      assert(diff.changed > 60 && diff.changed < 500 * 310 * .18, 'Change must be focal in the matched axial render');
      assert(diff.right > diff.changed * .68 && diff.farLeft < diff.changed * .10, 'The imposed left-sided lesion must be visible on the radiological right');
      if (region === 'cervical') {
        diff.apposedColumns = await cervicalApposition(page, matched);
        assert(diff.apposedColumns >= 12,
          'The cervical disc and exiting root must share a visible contact surface, got ' + diff.apposedColumns + 'px');
      }
      const limbs = [];
      for (const variant of Object.keys(variants)) {
        await seek(region, 'distribution', variant, 1);
        const still = await page.screenshot({path:path.join(reports,region+'-skin-'+variant+'.png')});
        limbs.push(still.toString('base64'));
      }
      const skin = await differences(page,limbs);
      assert(skin.changed > 100 && skin.height > .13, 'The final cutaneous field must be visible along the limb');
      skinChanges[region] = skin;
    }
    await writeFile(path.join(work, 'comparison.png'), Buffer.from(await sheet(page, tiles), 'base64'));
    let index = 0;
    const keyframes = [];
    const file = i => path.join(work, 'frame-' + String(i).padStart(4, '0') + '.jpg');
    async function shot(region, view, variant, phase, hold = 1, key = false) {
      await seek(region, view, variant, phase);
      if (key) keyframes.push(index);
      const first = file(index++);
      await page.screenshot({
        path: first,
        type: 'jpeg',
        quality: 95
      });
      for (let n = 1; n < hold; n++) await copyFile(first, file(index++));
    }
    for (const region of Object.keys(regions)) {
      await shot(region, 'sagittal', 'affected', 0, 9, true);
      for (const view of Object.keys(views)) {
        if (view === 'axial') await shot(region, 'axial', 'healthy', 1, 18, true);
        const frames = 3 * fps;
        for (let i = 1; i <= frames; i++) {
          const key = [.1, .45, .75, 1].some(f => i === Math.round(f * frames));
          await shot(region, view, 'affected', i / frames, 1, key);
        }
        if (view !== 'sagittal') await shot(region, view, 'affected', 1, view === 'axial' ? 10 : 18);
      }
    }
    const clip = path.join(work, 'silent.webm');
    ffmpeg(['-framerate', String(fps), '-i', path.join(work, 'frame-%04d.jpg'), '-an', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '26', '-row-mt', '1', '-threads', '3', '-speed', '4', '-pix_fmt', 'yuv420p', clip]);
    await mkdir(review, {
      recursive: true
    });
    await copyFile(clip, path.join(review, 'sequence.webm'));
    ffmpeg(['-i', clip, '-vf', 'select=' + keyframes.map(n => 'eq(n\\,' + n + ')').join('+'), '-vsync', '0', path.join(review, '%02d.png')]);
    await page.setViewportSize({
      width: 390,
      height: 844
    });
    let phone = 1;
    for (const region of Object.keys(regions)) for (const view of Object.keys(views)) {
      await seek(region, view, 'affected', 1);
      await page.screenshot({
        path: path.join(review, 'phone-0' + phone + '.png')
      });
      phone++;
    }
    assert.deepEqual(errors, []);
    await mkdir(evidence, {
      recursive: true
    });
    const names = ['comparison.png', 'silent.webm', ...Object.keys(regions).flatMap(region => Object.keys(variants).map(variant => region + '-' + variant + '.png'))];
    for (const name of names) await copyFile(path.join(work, name), path.join(evidence, name));
    return {
      ...dimensions,
      fps,
      frames: index,
      seconds: index / fps,
      axialChanges,
      skinChanges,
      keyframes,
      review
    };
  } finally {
    await page.close();
  }
}
await mkdir(reports, {
  recursive: true
});
const work = await mkdtemp(path.join(tmpdir(), 'vitruvian-radicular-'));
let server, browser;
try {
  let url = process.env.CASE_URL;
  if (!url) {
    const site = path.join(work, 'site');
    await build({
      root,
      logLevel: 'error',
      build: {
        outDir: site,
        emptyOutDir: false,
        copyPublicDir: false,
        rollupOptions: {
          input: path.join(root, 'radiculopathy.html')
        }
      }
    });
    server = await preview({
      root,
      logLevel: 'error',
      build: {
        outDir: site
      },
      preview: {
        host: '127.0.0.1',
        port: 5269
      }
    });
    url = server.resolvedUrls.local[0] + 'radiculopathy.html';
  }
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    args: ['--enable-unsafe-swiftshader', '--mute-audio']
  });
  if (process.argv.includes('--capture')) console.log(JSON.stringify(await capture(browser, url, work)));else {
    const results = [];
    for (const [width, height] of [[1366, 900], [390, 844]]) results.push(await checkProfile(browser, url, width, height));
    await writeFile(path.join(reports, 'checks.json'), JSON.stringify(results, null, 2) + '\n');
    console.log(JSON.stringify(results));
  }
} finally {
  await browser?.close();
  await server?.close();
  assert.equal(path.dirname(path.resolve(work)), path.resolve(tmpdir()));
  assert(path.basename(work).startsWith('vitruvian-radicular-'));
  await rm(work, {
    recursive: true,
    force: true
  });
}
