import { test, expect, type FrameLocator } from '@playwright/test';

const slider='#timeline, #case-phase, #time[type=range], .osteo-playback input[type=range], .elbow-playback input[type=range]';

async function position(frame: FrameLocator) {
  return frame.locator(slider).first().evaluate((input: HTMLInputElement) =>
    input.valueAsNumber / Number(input.max));
}

export function checkInlinePlayback(id:string, organ:string, reference:boolean) {
  test(id + ' plays the full timeline, reopens in reduced motion and has a recording', async ({page, isMobile}) => {
    test.setTimeout(100_000);
    const errors:string[]=[];
    const downloads:string[]=[];
    page.on('request',request=>{
      if(/\.(?:webm|mp4)$/i.test(new URL(request.url()).pathname))downloads.push(request.url());
    });
    page.on('pageerror',e=>errors.push(e.message));
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto((isMobile?'./en/':'./')+'#atlas/organ/'+organ+'/'+id);
    await expect(page.locator('.clinical-reading dd')).toHaveCount(5);
    await expect(page.locator('.case-reference-toggle')).toHaveCount(reference?1:0);
    const host=page.locator('iframe.case-model-frame');
    await expect(host).toHaveAttribute('src',new RegExp('models/'+id+'/index[.]html[?]inline=1'));
    const frame=host.contentFrame();
    const play=frame.locator('#play, .osteo-play, .elbow-play');
    const html=frame.locator('html');
    const lang=isMobile?'en':'tr';
    await expect(html).toHaveAttribute('lang',lang);
    await expect(frame.locator('canvas:visible').first()).toBeVisible();
    await expect.poll(()=>html.evaluate(n=>n.scrollWidth-n.clientWidth)).toBeLessThanOrEqual(1);
    await expect.poll(()=>position(frame)).toBeGreaterThan(0);
    await expect(play).toHaveText(isMobile?'Pause':'Duraklat');
    await play.click();
    const paused=await position(frame);
    await page.waitForTimeout(250);
    expect(await position(frame)).toBe(paused);
    // No seeking or synthetic clock. This catches a stall anywhere, even mid-scene.
    await play.click();
    await expect.poll(()=>position(frame),{timeout:55_000,intervals:[500,1000]}).toBe(1);
    await expect(play).toHaveText(isMobile?'Play':'Oynat');
    expect(downloads, 'Interactive scenes must not preload fallback recordings').toEqual([]);
    await page.locator('.case-tools button').last().click();
    await expect(host).toHaveCount(0);
    const clip=page.locator('video.case-model-video');
    await expect(clip).toHaveJSProperty('muted',true);
    await clip.evaluate((v:HTMLVideoElement)=>v.play());
    await expect.poll(()=>clip.evaluate((v:HTMLVideoElement)=>{
      if(v.error)throw Error(v.error.message);
      return v.currentTime;
    })).toBeGreaterThan(0);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.locator('.language-toggle').click();
    await expect(html).toHaveAttribute('lang',isMobile?'tr':'en');
    await expect(play).toHaveText(isMobile?'Oynat':'Play');
    expect(await position(frame)).toBe(0);
    await frame.locator(slider).first().evaluate((input: HTMLInputElement)=>{
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,String(Number(input.max)*0.48));
      input.dispatchEvent(new Event('input',{bubbles:true}));
    });
    await expect.poll(()=>position(frame)).toBeCloseTo(.48,3);
    expect(errors).toEqual([]);
  });
}
