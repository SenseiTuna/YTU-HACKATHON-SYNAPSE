// Requires Playwright, Chromium, FFmpeg with libx264, and the bundled model.
import assert from 'node:assert/strict';
import { mkdir, copyFile, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../', import.meta.url));
const media = path.join(root, 'models/uti/media');
const observation = process.env.OBSERVATION_DIR || path.join(root, '.qa/observation');
const frames = await mkdtemp(path.join(tmpdir(), 'vitruvian-frames-'));
const url = process.env.VITRUVIAN_PREVIEW_URL || pathToFileURL(path.join(root, 'models/uti/model.html')).href;
const encoder = process.env.FFMPEG_PATH || 'ffmpeg';
const fps = 15;
const duration = 20;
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
  await page.waitForFunction(() => typeof window.utiPreview?.seek === 'function');
  await page.locator('canvas').first().waitFor();
  return page;
}

async function seek(page, state) {
  await page.evaluate(async position => {
    window.utiPreview.seek(position);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, {clean:true, labels:false, playing:false, particles:true, ...state});
}

function story(t) {
  // Two independent finite studies. Each ends with a two-second hold.
  const upper = t >= 10;
  return { detail:null, scene:upper?'pyelonephritis':'cystitis', time:Math.min(8,upper?t-10:t) };
}

async function controls(page) {
  const button = name => page.getByRole('button',{name,exact:true});
  await button('Odağı izle').click();
  const slider = page.getByRole('slider',{name:'Evre'});
  for (const label of ['Sistit','Piyelonefrit']) {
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
  for (const label of ['Etiketler','Akış izleri']) {
    const previous = await button(label).getAttribute('aria-pressed');
    await button(label).click();
    assert.notEqual(await button(label).getAttribute('aria-pressed'),previous);
    await button(label).click();
  }
  await button('Odağı izle').click();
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

try {
  const page=await open(size);
  await controls(page);
  const rows=[];
  for (const scene of ['cystitis','pyelonephritis']) {
    await seek(page,{detail:null,time:8,scene});
    await page.waitForTimeout(400);
    const shot=path.join(frames,scene+'.png');
    await page.locator('[data-pair]').screenshot({path:shot});
    rows.push(shot);
  }
  const comparison=path.join(media,'comparison.png');
  execFileSync(encoder,['-y','-loglevel','error',...rows.flatMap(file=>['-i',file]),'-filter_complex','vstack=inputs=2','-frames:v','1',comparison]);
  for (const [name,x] of [['healthy','0'],['uti','iw/2']]) {
    execFileSync(encoder,['-y','-loglevel','error','-i',comparison,'-vf','crop=iw/2:ih:'+x+':0','-frames:v','1',path.join(media,name+'.png')]);
  }
  assert.equal((await page.locator('body').innerText()).trim(),'');
  const phone=await open({width:390,height:844},true);
  await controls(phone);
  await seek(phone,{...story(20),clean:false});
  assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await phone.screenshot({path:path.join(media,'phone.png'),fullPage:true});
  await phone.goto(url+'?inline=1');
  await phone.waitForFunction(()=>typeof window.utiPreview?.seek==='function');
  assert(await phone.locator('.workbench.inline').isVisible());
  assert.equal(await phone.locator('canvas').count(),2);
  await phone.close();
  const totalFrames=duration*fps;
  for(let i=0;i<totalFrames;i++) {
    if (i === 10*fps) {
      await seek(page,{clean:false});
      await page.getByRole('button',{name:'Piyelonefrit',exact:true}).click();
    }
    await seek(page,story(i/fps));
    const frame=path.join(frames,String(i).padStart(4,'0')+'.png');
    await page.screenshot({path:frame});
    if([0,45,90,135,150,195,240,270,299].includes(i)) await copyFile(frame,path.join(observation,'view-'+i+'.png'));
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
  await copyFile(movie, path.join(observation, 'clip.mp4'));
  console.log(JSON.stringify({ desktop: size, phoneWidth: 390, tracks, consoleErrors: errors, frames: totalFrames }));
} finally {
  await browser.close();
  if (path.dirname(path.resolve(frames)) === path.resolve(tmpdir()) && path.basename(frames).startsWith('vitruvian-frames-')) {
    await rm(frames, { recursive: true, force: true });
  }
}
