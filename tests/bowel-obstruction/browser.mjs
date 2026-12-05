import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';
import { build, preview } from 'vite';
const root = fileURLToPath(new URL('../../', import.meta.url));
const reportDir = path.join(root, '.qa', 'bowel-obstruction');
const output = path.join(root, 'public', 'evidence', 'bowel-obstruction');
const review = process.env.REVIEW_DIR || path.join(reportDir, 'review');
const titles = {
  healthy: 'Sağlıklı',
  mechanical: 'Mekanik tıkanıklık',
  ileus: 'Paralitik ileus'
};
const seconds = {
  transport: 5,
  accumulation: 6
};
const settle = page => page.evaluate(() => new Promise(resolve => {
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}));
const near = (left, right) => Math.abs(left - right) < .012;
async function check(browser, url, width, height) {
  const phone = width < 500;
  const page = await browser.newPage({
    viewport: {
      width,
      height
    },
    isMobile: phone,
    hasTouch: phone,
    deviceScaleFactor: 1,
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
    view: el.dataset.view,
    variant: el.dataset.variant,
    phase: +el.dataset.phase,
    accumulation: +el.dataset.accumulation,
    mode: el.dataset.playback,
    yaw: +el.dataset.yaw,
    zoom: +el.dataset.zoom
  }));
  async function scrub(name, value) {
    await page.getByRole('slider', {
      name,
      exact: true
    }).evaluate((element, v) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(element, String(v));
      element.dispatchEvent(new Event('input', {
        bubbles: true
      }));
      element.dispatchEvent(new Event('change', {
        bubbles: true
      }));
    }, value);
    await settle(page);
  }
  async function finish(clock) {
    await expect.poll(async () => (await state()).mode, {
      timeout: 30000
    }).toBe('paused');
    assert.equal((await state())[clock], 1);
    await page.waitForTimeout(220);
    assert.equal((await state())[clock], 1);
  }
  try {
    await page.goto(url, {
      waitUntil: 'networkidle'
    });
    await canvas.waitFor();
    const initial = await state();
    assert.equal(initial.view, 'organ');
    assert.equal(initial.mode, 'paused');
    await page.waitForTimeout(260);
    assert.deepEqual(await state(), initial);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({
      path: path.join(reportDir, width + '-organ.png'),
      fullPage: true
    });
    // All three variants share one transport phase. The accumulation clock only
    // controls the mechanical case and is preserved on leaving and returning.
    await button(titles.mechanical).click();
    await scrub('Gaz ve sıvı birikimi', .51);
    await scrub('Geçiş evresi', .34);
    assert(near((await state()).accumulation, .51));
    await button(titles.healthy).click();
    assert(near((await state()).phase, .34));
    await button(titles.mechanical).click();
    assert(near((await state()).accumulation, .51));
    for (const [variant, title] of Object.entries(titles)) {
      await button(title).click();
      await scrub('Geçiş evresi', .36);
      const before = await state();
      assert.equal(before.variant, variant);
      await button('Oynat').click();
      await expect.poll(async () => (await state()).phase).toBeGreaterThan(before.phase);
      await button('Duraklat').click();
      const paused = await state();
      await page.waitForTimeout(180);
      assert.deepEqual(await state(), paused);
      await button('Oynat').click();
      await finish('phase');
      assert.equal((await state()).accumulation, before.accumulation);
      await page.screenshot({
        path: path.join(reportDir, width + '-' + variant + '.png'),
        fullPage: true
      });
      await button('Yeniden başlat').click();
      await expect.poll(async () => (await state()).phase).toBeLessThan(.4);
      await expect.poll(async () => (await state()).mode).toBe('transport');
      await button('Duraklat').click();
    }
    await button(titles.mechanical).click();
    await scrub('Geçiş evresi', 1);
    await button('Birikimi izle').click();
    await expect.poll(async () => (await state()).mode).toBe('accumulation');
    await finish('accumulation');
    assert.equal((await state()).phase, 1);
    await button('Yeniden başlat').click();
    await expect.poll(async () => (await state()).accumulation).toBeLessThan(.4);
    assert.equal((await state()).phase, 1);
    await button('Duraklat').click();
    await canvas.scrollIntoViewIfNeeded();
    const bounds = await canvas.boundingBox();
    assert(bounds.width >= 240 && bounds.height >= 150);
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
          y: y + 14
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
      await page.mouse.move(x + 32, y + 14, {
        steps: 4
      });
      await page.mouse.up();
    }
    await expect.poll(async () => (await state()).yaw).not.toBe(home.yaw);
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, -110);
    await expect.poll(async () => (await state()).zoom).not.toBe(home.zoom);
    const rotated = await state();
    await button(titles.healthy).click();
    assert.equal((await state()).yaw, rotated.yaw);
    assert.equal((await state()).zoom, rotated.zoom);
    await button(titles.mechanical).click();
    const labels = page.getByRole('checkbox', {
      name: 'Etiketler'
    });
    await labels.check();
    await expect(labels).toBeChecked();
    const overlay=stage.getByRole('img',{name:'Anatomik yapılar'});
    await expect(overlay).toContainText('Yapışıklık bandı');
    await expect(overlay).toContainText('Lumen');
    await expect(overlay).toContainText('(iç boşluk)');
    const anchor=overlay.locator('circle').first();
    await expect(anchor).toHaveAttribute('cx', /\d/);
    const original=await anchor.getAttribute('cx');
    await stage.press('ArrowRight');
    await expect.poll(()=>anchor.getAttribute('cx')).not.toBe(original);
    await button(titles.ileus).click();
    await expect(overlay).not.toContainText('Yapışıklık bandı');
    await button('Karın').click();
    assert.equal((await state()).view, 'organ');
    await expect(overlay).toContainText('Intestinum tenue');
    await expect(overlay).toContainText('(ince bağırsak)');
    await expect(overlay).toContainText('Mesenterium');
    await expect(overlay).toContainText('(bağırsak askısı)');
    await labels.uncheck();
    await expect(overlay).toHaveCount(0);
    await page.goto(url + '?inline=1', {
      waitUntil: 'networkidle'
    });
    await canvas.waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    return {
      width,
      height,
      canvas: [bounds.width, bounds.height],
      variants: Object.keys(titles),
      endpointsHeld: true,
      independentClocks: true,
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

// Sample the two halves of a captured frame, not DOM presence. A WebGL canvas
// can have a bounding box while its first rendered model is still blank.
async function waitForPaint(page) {
  await expect.poll(async () => {
    const screenshot = (await page.screenshot()).toString('base64');
    return page.evaluate(async src => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + src;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 100;
      canvas.height = 62;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0, 100, 62);
      const data = ctx.getImageData(0, 0, 100, 62).data;
      const counts = [0, 0];
      for (let i = 0; i < data.length; i += 4) {
        if (Math.max(data[i], data[i + 1], data[i + 2]) > 80) counts[Number(i / 4 % 100 >= 50)]++;
      }
      return Math.min(...counts);
    }, screenshot);
  }, {
    timeout: 25000
  }).toBeGreaterThan(25);
}
async function contactSheet(page, shots) {
  return page.evaluate(async tiles => {
    const width = 600,
      height = 372,
      caption = 40;
    const sheet = document.createElement('canvas');
    sheet.width = width * tiles.length;
    sheet.height = height + caption;
    const ctx = sheet.getContext('2d');
    ctx.fillStyle = '#0b161e';
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    ctx.fillStyle = '#e3ece9';
    ctx.font = '18px system-ui';
    ctx.textBaseline = 'middle';
    for (const [index, tile] of tiles.entries()) {
      const image = new Image();
      image.src = 'data:image/png;base64,' + tile.png;
      await image.decode();
      ctx.drawImage(image, index * width, 0, width, height);
      ctx.fillText(tile.title, index * width + 16, height + caption / 2);
    }
    return sheet.toDataURL('image/png').split(',')[1];
  }, shots);
}
async function compareBurden(page, without, withBurden) {
  return page.evaluate(async pair => {
    const canvas = document.createElement('canvas');
    canvas.width = 500;
    canvas.height = 310;
    const ctx = canvas.getContext('2d', {
      willReadFrequently: true
    });
    const buffers = [];
    for (const source of pair) {
      const image = new Image();
      image.src = 'data:image/png;base64,' + source;
      await image.decode();
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      buffers.push(ctx.getImageData(0, 0, canvas.width, canvas.height).data);
    }
    const delta = {
      total: 0,
      upstream: 0,
      distal: 0
    };
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
      const i = (y * canvas.width + x) * 4;
      const magnitude = Math.abs(buffers[0][i] - buffers[1][i]) + Math.abs(buffers[0][i + 1] - buffers[1][i + 1]) + Math.abs(buffers[0][i + 2] - buffers[1][i + 2]);
      if (magnitude > 30) {
        delta.total++;
        if (x < .55 * canvas.width) delta.upstream++;
        if (x > .70 * canvas.width) delta.distal++;
      }
    }
    return delta;
  }, [without, withBurden]);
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
  const work = await mkdtemp(path.join(tmpdir(), 'vitruvian-render-'));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await Promise.all([review, output].map(dir => mkdir(dir, {
      recursive: true
    })));
    await page.goto(url + '?blind=1&view=organ&variant=mechanical&phase=0&accumulation=0', {
      waitUntil: 'networkidle'
    });
    const stage = page.locator('.stage');
    await stage.locator('canvas[data-engine]').waitFor();
    assert.equal((await page.locator('body').innerText()).trim(), '');
    assert.equal(await page.locator('audio,video').count(), 0);
    let layout = '';
    async function frame(view, variant, phase, accumulation) {
      await page.evaluate(detail => window.dispatchEvent(new CustomEvent('vitruvian-frame', {
        detail
      })), {
        view,
        variant,
        phase,
        accumulation
      });
      await settle(page);
      assert.equal(await stage.getAttribute('data-view'), view);
      assert.equal(await stage.getAttribute('data-variant'), variant);
      assert(near(+(await stage.getAttribute('data-phase')), phase));
      assert(near(+(await stage.getAttribute('data-accumulation')), accumulation));
      assert(Math.abs(+(await stage.getAttribute('data-yaw'))) < 1e-6);
      assert.equal(+(await stage.getAttribute('data-zoom')), 1);
      if (layout !== view + variant) await waitForPaint(page);
      layout = view + variant;
    }
    const tiles = [];
    const burdenPixels = {};
    for (const [variant, title] of Object.entries(titles)) {
      await frame('section', variant, .93, 0);
      const before = (await page.screenshot()).toString('base64');
      await frame('section', variant, .93, 1);
      const png = await page.screenshot({
        path: path.join(work, variant + '.png')
      });
      tiles.push({
        title,
        png: png.toString('base64')
      });
      const delta = await compareBurden(page, before, png.toString('base64'));
      burdenPixels[variant] = delta;
      if (variant === 'mechanical') {
        assert(delta.upstream > 250, 'Increasing the burden must alter the upstream bowel');
        assert(delta.distal < .1 * delta.upstream + 12, 'The downstream limb must remain relatively narrow');
      } else {
        assert(delta.total < 16, 'The mechanical burden must have no visible effect on this variant: ' + variant);
      }
    }
    const sheet = await contactSheet(page, tiles);
    await writeFile(path.join(work, 'comparison.png'), Buffer.from(sheet, 'base64'));
    async function contentAt(variant,phase){
      await frame('section',variant,phase,0);
      const snapshot=(await page.screenshot()).toString('base64');
      return page.evaluate(async png=>{
        const image=new Image();image.src='data:image/png;base64,'+png;await image.decode();
        const canvas=document.createElement('canvas');canvas.width=500;canvas.height=310;
        const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,500,310);
        const pixels=ctx.getImageData(0,0,500,310).data;
        const bins=Array.from({length:4},()=>({n:0,x:0,y:0}));
        for(let y=0;y<310;y++) for(let x=0;x<500;x++){
          const i=(y*500+x)*4, r=pixels[i],g=pixels[i+1],b=pixels[i+2];
          // The ochre contents differ in hue from the cool wall, liquid and gas.
          if(r<80 || r-g<8 || g-b<10) continue;
          const zone=x<500*.42?1:x<500*.63?2:3;
          for(const bin of [bins[0],bins[zone]]){
            bin.n++;bin.x+=x;bin.y+=y;
          }
        }
        return bins.map(({n,x,y})=>({n,x:n?x/n/500:0,y:n?y/n/310:0}));
      },snapshot);
    }
    const healthyStart=(await contentAt('healthy',0))[0], healthyEnd=(await contentAt('healthy',1))[0];
    assert(healthyStart.n>25 && healthyEnd.n>25 && healthyEnd.x>healthyStart.x+.25,
      'Healthy content must traverse the bowel and remain visible distally');
    const arriving=(await contentAt('mechanical',.66))[0], stopped=(await contentAt('mechanical',1))[0];
    assert(arriving.n>25 && Math.hypot(arriving.x-stopped.x,arriving.y-stopped.y)<.015,
      'Mechanical content must remain at the same point in the late transport phase');
    const resting=await contentAt('ileus',.18), later=await contentAt('ileus',.65);
    for(const zone of [1,2,3]){
      assert(resting[zone].n>15 && later[zone].n>15,'Ileus must show content in three separate limbs');
      assert(Math.hypot(resting[zone].x-later[zone].x,resting[zone].y-later[zone].y)<.04,
        'Ileus should retain content locally across the transport cycle');
    }
    let index = 0;
    const keyframes = [];
    const dest = i => path.join(work, 'frame-' + String(i).padStart(4, '0') + '.jpg');
    async function shot(view, variant, phase, accumulation, {
      hold = 1,
      key = false
    } = {}) {
      await frame(view, variant, phase, accumulation);
      if (key) keyframes.push(index);
      const source = dest(index++);
      await page.screenshot({
        path: source,
        type: 'jpeg',
        quality: 95
      });
      for (let i = 1; i < hold; i++) await copyFile(source, dest(index++));
    }
    async function showBandDepth() {
      // Brief real-camera orbit at fixed transport phase and burden. Return to
      // the matched frontal view before the independent accumulation sequence.
      const x = width / 2,
        y = height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      for (const step of [1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0]) {
        await page.mouse.move(x + 3.5 * step, y);
        await settle(page);
        if (step === 8) keyframes.push(index);
        const source = dest(index++);
        await page.screenshot({
          path: source,
          type: 'jpeg',
          quality: 95
        });
        if (step === 8) for (let i = 0; i < 8; i++) await copyFile(source, dest(index++));
      }
      await page.mouse.up();
      assert(Math.abs(+(await stage.getAttribute('data-yaw'))) < 1e-6);
    }
    await shot('organ', 'mechanical', 0, 0, {
      hold: 20,
      key: true
    });
    for (const variant of Object.keys(titles)) {
      await shot('section', variant, 0, 0, {
        hold: 8,
        key: true
      });
      const n = seconds.transport * fps;
      for (let i = 1; i <= n; i++) {
        const key = [.2, .42, .65, .85, 1].some(t => i === Math.round(n * t));
        await shot('section', variant, i / n, 0, {
          key
        });
      }
      await shot('section', variant, 1, 0, {
        hold: 10
      });
      if (variant === 'mechanical') {
        await showBandDepth();
        const length = seconds.accumulation * fps;
        for (let i = 1; i <= length; i++) {
          const key = [.16, .37, .66, 1].some(t => i === Math.round(length * t));
          await shot('section', variant, 1, i / length, {
            key
          });
        }
        await shot('section', variant, 1, 1, {
          hold: 15
        });
      }
    }
    const clip = path.join(work, 'silent.webm');
    ffmpeg(['-framerate', String(fps), '-i', path.join(work, 'frame-%04d.jpg'), '-an', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '27', '-row-mt', '1', '-threads', '3', '-speed', '4', '-pix_fmt', 'yuv420p', clip]);
    await copyFile(clip, path.join(review, 'sequence.webm'));
    ffmpeg(['-i', clip, '-vf', 'select=' + keyframes.map(n => 'eq(n\\,' + n + ')').join('+'), '-vsync', '0', path.join(review, '%02d.png')]);
    await page.setViewportSize({
      width: 390,
      height: 844
    });
    let number = 1;
    for (const variant of Object.keys(titles)) {
      await frame('section', variant, .93, 1);
      await page.screenshot({
        path: path.join(review, 'phone-0' + number + '.png')
      });
      number += 1;
    }
    assert.deepEqual(errors, []);
    for (const file of ['healthy.png', 'mechanical.png', 'ileus.png', 'comparison.png', 'silent.webm']) {
      await copyFile(path.join(work, file), path.join(output, file));
    }
    return {
      width,
      height,
      fps,
      frames: index,
      seconds: index / fps,
      keyframes,
      burdenPixels,
      review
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
await mkdir(reportDir, {
  recursive: true
});
const site = process.env.CASE_URL ? null : await mkdtemp(path.join(tmpdir(), 'vitruvian-site-'));
let browser, server;
try {
  if (site) {
    // Freeze one production entry. Live edits and dependency optimization must
    // never reset a finite clock halfway through a recorded take.
    await build({root, logLevel:'error', build:{outDir:site, emptyOutDir:false, copyPublicDir:false,
      rollupOptions:{input:path.join(root,'bowel-obstruction.html')}}});
    server=await preview({root,logLevel:'error',build:{outDir:site},
      preview:{host:'127.0.0.1',port:5259}});
  }
  const url = process.env.CASE_URL || server.resolvedUrls.local[0] + 'bowel-obstruction.html';
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    args: ['--enable-unsafe-swiftshader', '--mute-audio']
  });
  if (process.argv.includes('--capture')) console.log(JSON.stringify(await capture(browser, url)));else {
    const results = [];
    for (const [width, height] of [[1366, 900], [390, 844]]) results.push(await check(browser, url, width, height));
    await writeFile(path.join(reportDir, 'checks.json'), JSON.stringify(results, null, 2) + '\n');
    console.log(JSON.stringify(results));
  }
} finally {
  await browser?.close();
  await server?.close();
  if (site) {
    assert.equal(path.dirname(path.resolve(site)),path.resolve(tmpdir()));
    assert(path.basename(site).startsWith('vitruvian-site-'));
    await rm(site,{recursive:true,force:true});
  }
}
