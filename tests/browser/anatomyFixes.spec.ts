import { expect, test, type Page } from '@playwright/test';

function geometryRequests(page:Page){
  const files:string[]=[];
  page.on('request',request=>{
    const path=new URL(request.url()).pathname;
    if(path.endsWith('.bin'))files.push(path);
  });
  return files;
}
const overviewFiles=['/anatomy/male/preview.bin','/anatomy/overview/male.bin'];

test('the default body fetches two overview files and restores only the selected cardiac layer',async({page})=>{
  const files=geometryRequests(page);
  await page.goto('./#anatomi');
  const body=page.locator('.an-work');
  await expect(body).toHaveAttribute('data-quality','overview',{timeout:30000});
  await expect(body.locator('.an-detail-load')).toContainText('Tam ayrıntı');
  await expect(body.locator('.an-stage canvas')).toBeVisible();
  if(!await body.locator('.an-menu').isVisible())await body.locator('.an-open').click();
  const cardiac=body.locator('.an-row[data-system="cardiac"] button').first();
  await expect(cardiac).toBeVisible();
  expect(files).toEqual(overviewFiles);
  await cardiac.click();
  await expect(body).toHaveAttribute('data-quality','ready',{timeout:20000});
  await expect(cardiac).toHaveAttribute('aria-pressed','true');
  await expect(body.locator('.an-detail-load')).toHaveCount(0);
  expect(files).toEqual([...overviewFiles,'/anatomy/male/cardiac.bin']);
});

test('Full detail upgrades just the active overview layers',async({page})=>{
  const files=geometryRequests(page);
  const layers=['cardiac','endocrine','urinary'];
  await page.goto('./en/#anatomi?layers='+layers.join(','));
  const body=page.locator('.an-work');
  await expect(body).toHaveAttribute('data-quality','overview',{timeout:30000});
  const detail=body.getByRole('button',{name:/Full detail/});
  await expect(detail).toContainText(/\d.*MB/);
  expect(files).toEqual(overviewFiles);
  await detail.click();
  await expect(body).toHaveAttribute('data-quality','ready',{timeout:20000});
  await expect(detail).toHaveCount(0);
  expect(files.slice(2).sort()).toEqual(layers.map(layer=>'/anatomy/male/'+layer+'.bin'));
});

test('a deep link paints the matching poster before application scripts run',async({page})=>{
  let release!:()=>void;
  const blocked=new Promise<void>(done=>{release=done;});
  await page.route(url=>/\/assets\/atlas-[^/]+\.js$/.test(url.pathname),async route=>{
    await blocked;
    await route.continue();
  });
  try{
    await page.goto('./en/#anatomi?study=eye-female',{waitUntil:'commit'});
    const poster=page.locator('#anatomy-boot[data-drawn] img[elementtiming="anatomy-preview"]');
    await expect(poster).toBeVisible({timeout:15000});
    const image=await poster.evaluate((img:HTMLImageElement)=>({
      loaded:img.complete && img.naturalWidth>0,
      path:new URL(img.currentSrc).pathname,
    }));
    expect(image).toEqual({loaded:true,path:'/anatomy/posters/eye-female.webp'});
    await expect(page.locator('.pr-work')).toHaveCount(0);
  }finally{release();}
  await expect(page.locator('.pr-work')).toHaveAttribute('data-quality','ready',{timeout:20000});
  await expect(page.locator('#anatomy-boot')).toHaveCount(0);
});

test('the closed assistant leaves inline model controls usable, including on narrow touch screens',async({page,isMobile})=>{
  for(const locale of ['./','./en/']){
    const downloads:string[]=[];
    const capture=(request:import('@playwright/test').Request)=>{
      if(request.url().endsWith('.bin'))downloads.push(new URL(request.url()).pathname);
    };
    page.on('request',capture);
    await page.goto(locale+'#atlas?sistem=female-reproductive');
    await page.locator('.pr-inline .pr-return:enabled').waitFor();
    page.off('request',capture);
    expect(downloads.filter(s=>s.includes('/study/'))).toEqual(['/anatomy/study/pelvis-female.bin']);
    expect(downloads.every(s=>s.endsWith('/pelvis-female.bin'))).toBeTruthy();
    const canvas=page.locator('.pr-inline canvas');
    const toggle=page.locator('.assistant-toggle');
    for(const width of isMobile?[320,390,768,1200]:[1440]){
      await page.setViewportSize({width,height:844});
      await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
      await expect(toggle).toBeVisible();
      const bounds=await canvas.boundingBox();
      await toggle.click();
      await expect(page.locator('.assistant-terminal')).toHaveCSS('position','fixed');
      expect(await canvas.boundingBox()).toEqual(bounds);
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded','false');
      if(isMobile){
        await expect(page.locator('.assistant-terminal')).not.toHaveCSS('position','fixed');
        await canvas.evaluate(c=>c.scrollIntoView({block:'end',behavior:'instant'}));
        const controls=page.locator('.pr-inline .an-tools :is(button,select):visible');
        expect(await controls.count()).toBeGreaterThanOrEqual(5);
        const reachable=await controls.evaluateAll(elements=>elements.every(el=>{
          const r=el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }));
        expect(reachable,locale+width).toBeTruthy();
        await controls.nth(1).tap();
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    }
  }
});

test('the six link close-ups visibly switch to the source, and never appear in a quiz',async({page})=>{
  test.setTimeout(90000);
  const errors:string[]=[];
  page.on('pageerror',err=>errors.push(err.message));
  const names=new Set<string>();
  await page.goto('./#anatomi?study=coronary-male');
  for(const [id,n] of [['coronary-male',1],['visual-pathway',3],['liver-female',1],['urinary',1],['heart-male',1]] as const){
    await page.locator('.pr-chooser select').selectOption(id);
    const links=page.locator('.pr-links [data-link]:enabled');
    await expect(links).toHaveCount(n);
    for (const btn of await links.all()){
      const name=(await btn.getAttribute('data-link'))!;
      names.add(name);
      await btn.click();
      const button=page.locator('.pr-link-detail button').first();
      await expect(button).toHaveAttribute('aria-pressed','true');
      const canvas=page.locator('.pr-work canvas');
      await page.mouse.move(2,2);
      const on=await canvas.screenshot();
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed','false');
      expect(on.equals(await canvas.screenshot()),name).toBeFalsy();
      await page.locator('.pr-link-detail button').last().click();
    }
    await page.locator('.pr-modes button').last().click();
    await expect(page.locator('.pr-exam')).toBeVisible();
    await expect(page.locator('.pr-links, .pr-link-detail')).toHaveCount(0);
  }
  expect(names.size).toBe(6);
  expect(errors).toEqual([]);
});

test('a slow study shows a non-exam preview, then reuses the verified original when revisited',async({page})=>{
  let release!:()=>void;
  const waiting=new Promise<void>(done=>{release=done;});
  const requests:string[]=[];
  page.on('request',r=>{if(r.url().endsWith('/eye-female.bin')) requests.push(new URL(r.url()).pathname);});
  await page.route('**/study/eye-female.bin',async r=>{await waiting;await r.continue();});
  try {
    await page.goto('./en/#anatomi?study=eye-female',{waitUntil:'domcontentloaded'});
    await expect(page.locator('.pr-work')).toHaveAttribute('data-quality','preview',{timeout:15000});
    await expect(page.locator('.pr-modes button').last()).toBeDisabled();
    await expect(page.locator('.an-notice')).toContainText('Preview');
    release();
    const ready=page.locator('.pr-work[data-quality="ready"]');
    await expect(ready).toBeVisible();
    await page.locator('.pr-chooser select').selectOption('knee');
    await expect(ready).toBeVisible();
    await page.locator('.pr-chooser select').selectOption('eye-female');
    await expect(ready).toBeVisible();
    await expect(page.locator('.pr-modes button').last()).toBeEnabled();
    expect(requests.sort()).toEqual(['/anatomy/quick/eye-female.bin','/anatomy/study/eye-female.bin']);
  }finally{release();}
});

test('switching away from a preview cannot replace the newly selected study',async({page})=>{
  let release!:()=>void;
  const waiting=new Promise<void>(done=>{release=done;});
  await page.route('**/study/visual-pathway.bin',async r=>{await waiting;await r.continue();});
  try {
    await page.goto('./#anatomi?study=visual-pathway',{waitUntil:'domcontentloaded'});
    await expect(page.locator('.pr-work')).toHaveAttribute('data-quality','preview',{timeout:15000});
    await page.locator('.pr-chooser select').selectOption('heart-male');
    await page.locator('[data-link="right-coronary-origin"]:enabled').waitFor();
    release();
    await page.locator('[data-link="right-coronary-origin"]').click();
    await expect(page.locator('.pr-panel h2')).toContainText('Sağ koroner');
    await expect(page.locator('.pr-chooser select')).toHaveValue('heart-male');
  }finally{release();}
});
