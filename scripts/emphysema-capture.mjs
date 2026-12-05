// Requires Playwright, Chromium, FFmpeg with libx264, and the bundled model.
import assert from 'node:assert/strict';
import { mkdir, copyFile, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../', import.meta.url));
const media = path.join(root, 'models/emphysema/media');
const observation = process.env.OBSERVATION_DIR || path.join(root, '.qa/observation');
const frames = await mkdtemp(path.join(tmpdir(), 'vitruvian-frames-'));
const url = process.env.VITRUVIAN_PREVIEW_URL || pathToFileURL(path.join(root, 'models/emphysema/model.html')).href;
const encoder = process.env.FFMPEG_PATH || 'ffmpeg';
const fps = 15;
const duration = 16;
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
  await page.waitForFunction(() => typeof window.emphysemaPreview?.seek === 'function');
  await page.locator('canvas').first().waitFor();
  return page;
}

async function seek(page, state) {
  await page.evaluate(async position => {
    window.emphysemaPreview.seek(position);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, {clean:true, labels:false, playing:false, gas:true, ...state});
}

function story(t) {
  const unit = n => Math.min(1, Math.max(0,n));
  return { detail:unit((t-1)/2), damage:unit((t-4)/6), phase:unit((t-10)/4), gas:t>=10 };
}

async function controls(page) {
  const button = name => page.getByRole('button',{name,exact:true});
  await button('Asinüs').click();
  await button('Uzun dönem').click();
  const slider = page.getByRole('slider',{name:'Evre'});
  await slider.fill('.985');
  await button('Oynat').click();
  await button('Oynat').waitFor({state:'visible'});
  assert.equal(Number(await slider.inputValue()),1);
  await page.waitForTimeout(180);
  assert.equal(Number(await slider.inputValue()),1);
  await button('Yeniden başlat').click();
  assert(Number(await slider.inputValue())<.1);
  await button('Soluk').click();
  await button('Etiketler').click();
  await button('Etiketler').click();
  await button('Gaz izleri').click();
  await button('Gaz izleri').click();
  await slider.fill('1');
  await button('Yeniden başlat').click();
  assert(Number(await slider.inputValue())<.1);
}

try {
  const page=await open(size);
  await controls(page);
  await seek(page,story(16));
  await page.waitForTimeout(400);
  const comparison=path.join(media,'comparison.png');
  await page.locator('[data-pair]').screenshot({path:comparison});
  for (const [name,x] of [['healthy','0'],['emphysema','iw/2']]) {
    execFileSync(encoder,['-y','-loglevel','error','-i',comparison,'-vf','crop=iw/2:ih:'+x+':0','-frames:v','1',path.join(media,name+'.png')]);
  }
  assert.equal((await page.locator('body').innerText()).trim(),'');
  const phone=await open({width:390,height:844},true);
  await controls(phone);
  await seek(phone,{...story(16),clean:false});
  assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await phone.screenshot({path:path.join(media,'phone.png'),fullPage:true});
  await phone.goto(url+'?inline=1');
  await phone.waitForFunction(()=>typeof window.emphysemaPreview?.seek==='function');
  assert(await phone.locator('.workbench.inline').isVisible());
  assert.equal(await phone.locator('canvas').count(),2);
  await phone.close();
  const totalFrames=duration*fps;
  for(let i=0;i<totalFrames;i++) {
    await seek(page,story(i/fps));
    const frame=path.join(frames,String(i).padStart(4,'0')+'.png');
    await page.screenshot({path:frame});
    if([0,50,60,145,180,210,239].includes(i)) await copyFile(frame,path.join(observation,'view-'+i+'.png'));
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
