// Requires Playwright, Chromium, FFmpeg with libx264, and the bundled model.
import assert from 'node:assert/strict';
import { mkdir, copyFile, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../', import.meta.url));
const media = path.join(root, 'models/multiple-sclerosis/media');
const observation = process.env.OBSERVATION_DIR || path.join(root, '.qa/observation');
const frames = await mkdtemp(path.join(tmpdir(), 'vitruvian-frames-'));
const url = process.env.VITRUVIAN_PREVIEW_URL || pathToFileURL(path.join(root, 'models/multiple-sclerosis/model.html')).href;
const encoder = process.env.FFMPEG_PATH || 'ffmpeg';
const fps = 15;
const duration = 34;
const size = { width: 1160, height: 660 };
await Promise.all([mkdir(media, { recursive: true }), mkdir(observation, { recursive: true })]);
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args: ['--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
});
const errors = [];

async function open(viewport, phone = false) {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce', deviceScaleFactor: 1,
    isMobile: phone, hasTouch: phone, locale: 'tr-TR' });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url);
  await page.waitForFunction(() => typeof window.msPreview?.seek === 'function');
  await page.locator('canvas').first().waitFor();
  return page;
}

async function seek(page, state) {
  await page.evaluate(async position => {
    window.msPreview.seek(position);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, {clean:true, labels:false, playing:false, impulses:true, ...state});
}

function story(t) {
  // Start without signal to isolate the physical loss of a sheath segment.
  if (t < 6.6) return {detail: Math.min(2, Math.max(0,t-.6)*.8), time:0, mode:'delay', impulses:false};
  if (t < 19.6) {
    // Hold both starts, the first arrival, then both arrivals.
    const time = t < 8 ? 0 : t < 13.4 ? t-8 : t < 15 ? 5.4 : Math.min(8,t-9.6);
    return {detail:2,time,mode:'delay',impulses:true};
  }
  // Extinguish both endpoints before the separate, synchronized block trial.
  if (t < 21) return {detail:2,time:0,mode:'block',impulses:false};
  return {detail:2,time:Math.max(0,Math.min(8,t-22.4)),mode:'block',impulses:true};
}

async function controls(page) {
  const button = name => page.getByRole('button',{name,exact:true});
  for (const name of ['Omurilik', 'Akson demeti', 'Tek akson']) {
    await button(name).click();
    assert.equal(await button(name).getAttribute('aria-pressed'), 'true');
  }
  await button('Tek akson').click();
  const slider = page.getByRole('slider',{name:'Evre'});
  for (const label of ['Gecikme','İletim bloğu']) {
    await button(label).click();
    await slider.fill('7.90');
    await button('Oynat').click();
    await button('Oynat').waitFor({state:'visible'});
    assert.equal(Number(await slider.inputValue()),8);
    await page.waitForTimeout(300);
    assert.equal(Number(await slider.inputValue()),8);
    assert.equal(await button(label).getAttribute('aria-pressed'),'true');
    await button('Yeniden başlat').click();
    assert.equal(Number(await slider.inputValue()),0);
  }
  for (const label of ['Etiketler','İmpuls']) {
    const previous = await button(label).getAttribute('aria-pressed');
    await button(label).click();
    assert.notEqual(await button(label).getAttribute('aria-pressed'),previous);
    await button(label).click();
  }
  await button('Tek akson').click();
  await button('Oynat').click();
  await button('Duraklat').click();
  const time = await slider.inputValue();
  await page.waitForTimeout(150);
  assert.equal(await slider.inputValue(),time);
  const field=page.locator('[data-specimen=healthy]');
  await field.focus();
  const before=await field.locator('canvas').screenshot();
  await field.press('ArrowRight');
  assert(!before.equals(await field.locator('canvas').screenshot()));
  await button('Yeniden başlat').click();
  await field.hover();
  const baseZoom=await field.locator('canvas').screenshot();
  await page.mouse.wheel(0,-120);
  await page.waitForTimeout(200);
  assert(!baseZoom.equals(await field.locator('canvas').screenshot()));
  await button('Yeniden başlat').click();
}

async function touchCameras(phone) {
  const fields = phone.locator('[data-specimen] canvas');
  await phone.getByRole('button', {name:'Tek akson', exact:true}).click();
  const before = await Promise.all([0,1].map(i => fields.nth(i).screenshot()));
  const box = await fields.nth(1).boundingBox();
  const touch = await phone.context().newCDPSession(phone);
  const x = Math.round(box.x + box.width / 2), y = Math.round(box.y + box.height / 2);
  await touch.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x,y}]});
  await touch.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[{x:x+55,y:y+18}]});
  await touch.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
  await touch.detach();
  for (let i=0; i<2; i++) assert(!before[i].equals(await fields.nth(i).screenshot()), 'Touch orbit updates both views');
  await phone.getByRole('button', {name:'Yeniden başlat', exact:true}).click();
}

try {
  const page=await open(size);
  await controls(page);
  const rows=[];
  for (const [marker,state] of [['sheath',story(5.5)],['arrival',story(14)],['block',story(33)]]) {
    await seek(page,state);
    await page.waitForTimeout(400);
    const shot=path.join(frames,marker+'.png');
    await page.locator('[data-pair]').screenshot({path:shot});
    rows.push(shot);
  }
  const comparison=path.join(media,'comparison.png');
  execFileSync(encoder,['-y','-loglevel','error',...rows.flatMap(file=>['-i',file]),'-filter_complex','vstack=inputs=3','-frames:v','1',comparison]);
  for (const [name,x] of [['healthy','0'],['multiple-sclerosis','iw/2']]) {
    execFileSync(encoder,['-y','-loglevel','error','-i',comparison,'-vf','crop=iw/2:ih:'+x+':0','-frames:v','1',path.join(media,name+'.png')]);
  }
  assert.equal((await page.locator('body').innerText()).trim(),'');
  const phone=await open({width:390,height:844},true);
  await controls(phone);
  await touchCameras(phone);
  await seek(phone,{...story(33),clean:false});
  assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await phone.screenshot({path:path.join(media,'phone.png'),fullPage:true});
  await phone.goto(url+'?inline=1');
  await phone.waitForFunction(()=>typeof window.msPreview?.seek==='function');
  assert(await phone.locator('.workbench.inline').isVisible());
  assert.equal(await phone.locator('canvas').count(),2);
  await phone.close();
  if (process.argv.includes('--controls-only')) {
    assert.deepEqual(errors, []);
    console.log('PASS desktop, phone, synchronized touch orbit, and inline.');
  } else {
  const totalFrames=duration*fps;
  for(let i=0;i<totalFrames;i++) {
    if (i === Math.round(19.6*fps)) {
      await seek(page,{clean:false});
      await page.getByRole('button',{name:'İletim bloğu',exact:true}).click();
    }
    await seek(page,story(i/fps));
    const frame=path.join(frames,String(i).padStart(4,'0')+'.png');
    await page.screenshot({path:frame});
    if([0,27,75,110,150,175,210,265,308,327,360,385,415,460,509].includes(i)) await copyFile(frame,path.join(observation,'view-'+String(i).padStart(3,'0')+'.png'));
  }
  const movie = path.join(media, 'silent.mp4');
  execFileSync(encoder, ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(frames, '%04d.png'),
    '-an', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', movie]);
  execFileSync(encoder, ['-hide_banner', '-i', movie, '-f', 'null', '-'], { stdio: ['ignore', 'pipe', 'pipe'] });
  // FFmpeg fully decoded the file. Also check native browser playback and both track counts.
  const encoded = (await readFile(movie)).toString('base64');
  const tracks = await page.evaluate(async encodedVideo => {
    const video = document.createElement('video');
    video.src = 'data:video/mp4;base64,' + encodedVideo;
    video.muted = true;
    await video.play();
    const stream = video.captureStream();
    const result = { audio: stream.getAudioTracks().length, video: stream.getVideoTracks().length,
      duration: video.duration, width: video.videoWidth, height: video.videoHeight };
    video.pause();
    return result;
  }, encoded);
  assert.equal(tracks.audio, 0);
  assert.equal(tracks.video, 1);
  assert(Math.abs(tracks.duration - totalFrames / fps) < 0.1);
  assert.deepEqual([tracks.width, tracks.height], [size.width, size.height]);
  assert.deepEqual(errors, []);
  execFileSync(process.execPath, [path.join(root, 'scripts/multiple-sclerosis-signals.mjs')], {stdio:'inherit'});
  await copyFile(movie, path.join(observation, 'clip.mp4'));
  console.log(JSON.stringify({ desktop: size, phoneWidth: 390, tracks, consoleErrors: errors, frames: totalFrames }));
  }
} finally {
  await browser.close();
  if (path.dirname(path.resolve(frames)) === path.resolve(tmpdir()) && path.basename(frames).startsWith('vitruvian-frames-')) {
    await rm(frames, { recursive: true, force: true });
  }
}
