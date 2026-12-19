import { expect, test } from '@playwright/test';

test.use({reducedMotion:'reduce'});

test('posterior liver labels select the vessel at the marker and stay out of narrow views',async({page})=>{
  await page.goto('./#anatomi?study=liver-female');
  await page.locator('.pr-modes button:enabled').last().waitFor();
  await page.getByRole('button',{name:'Arka',exact:true}).click();
  const pins=page.locator('.pr-work .an-pins');
  if(page.viewportSize()!.width<=1040) {
    await expect(pins).toBeHidden();
    await expect(page.locator('.pr-structures')).toContainText('Dalak veni');
    return;
  }
  const pin=pins.getByRole('button',{name:'Vena splenica',exact:true});
  await expect(pin).toBeVisible();
  const point=await pin.evaluate(button=>{
    const rect=button.getBoundingClientRect();
    const reach=parseFloat(getComputedStyle(button).getPropertyValue('--reach'));
    return {x:button.dataset.side==='1'?rect.left-reach:rect.right+reach,y:rect.top+rect.height/2};
  });
  await page.mouse.click(point.x,point.y);
  await expect(page.locator('.pr-work .pr-latin')).toHaveText('Vena splenica');
});

test('clear cornea reveals the iris and is never active during a quiz',async({page})=>{
  await page.goto('./#anatomi?study=eye-female');
  const control=page.getByRole('button',{name:'Saydam kornea'});
  await expect(control).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.an-notice')).toHaveCount(0);
  const canvas=page.locator('.pr-work canvas');
  const clear=await canvas.screenshot();
  await control.click();
  await expect(control).toHaveAttribute('aria-pressed','false');
  expect(clear.equals(await canvas.screenshot())).toBe(false);
  await control.click();
  await page.getByRole('button',{name:'Kendini sına'}).click();
  await expect(control).toHaveCount(0);
  await expect(page.locator('.pr-step span')).toHaveText('Soru 1 / 18');
});
test('one heart clock compares both sides, stops at injury and leaves the atlas intact',async({page})=>{
  test.setTimeout(100000);
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{ if(m.type()==='error') errors.push(m.text()); });
  const slider=page.locator('.hc-timeline input');
  const stage=page.locator('.hc-stage canvas');
  let downloads=0;
  page.on('request',r=>{ if(r.url().endsWith('/study/heart-cycle.bin')) downloads++; });
  await page.goto('./#anatomi?compare=aortic');
  await expect(slider).toBeEnabled({timeout:15000});
  await expect(slider).toHaveValue('320');
  for(const name of ['aortic','mitral','infarction']) {
    await page.locator('.pr-chooser select').selectOption(name);
    await expect(slider).toBeEnabled();
    expect(downloads).toBe(1);
    const move=page.locator('.hc-info .pr-actions button');
    await move.first().click();
    const first=await stage.screenshot();
    await move.last().click();
    await expect(slider).toHaveValue(name==='infarction'?'1000':'850');
    const second=await stage.screenshot();
    expect(first.equals(second),name).toBeFalsy();
    await page.locator('.hc-timeline button').click();
    await expect(page.getByRole('button',{name:'Duraklat',exact:true})).toBeVisible();
    if(name==='infarction') {
      await expect(slider).toHaveValue('1000',{timeout:20000});
      await expect(page.getByRole('button',{name:'Oynat',exact:true})).toBeVisible();
    } else {
      await page.getByRole('button',{name:'Duraklat',exact:true}).click();
      const paused=await slider.inputValue();
      await page.waitForTimeout(170);
      await expect(slider).toHaveValue(paused);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  }
  await page.goto('./en/#atlas/mitral');
  await page.getByRole('button',{name:'Compare in 3D'}).click();
  await expect(page.locator('.hc-case')).toHaveText('Mitral regurgitation');
  await expect(slider).toBeEnabled();
  await page.locator('.case-reference-toggle').click();
  await expect(page.locator('.pr-inline .pr-latin')).toHaveText('Valva mitralis');
  await page.locator('.case-reference-toggle').click();
  await expect(page.locator('.scanner iframe')).toBeVisible();
  expect(errors).toEqual([]);
});

test('pelvic anatomy stays contextual and never combines the two references',async({page})=>{
  test.setTimeout(100000);
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('./#atlas');
  await expect(page.locator('.scanner .lens')).toBeVisible();
  await expect(page.locator('.pr-inline')).toHaveCount(0);
  for(const [id,wanted,excluded] of [['female','Rahim gövdesi','Prostat'],['male','Prostat','Rahim gövdesi']]) {
    await page.goto('./#atlas?sistem='+id+'-reproductive');
    await expect(page.locator('.pr-inline .pr-structures')).toContainText(wanted);
    await expect(page.locator('.pr-inline .pr-structures')).not.toContainText(excluded);
    await expect(page.locator('.pr-inline .an-notice')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    await page.locator('.organ-reference').click();
    await expect(page.locator('.scanner .lens')).toBeVisible();
    await page.locator('.organ-reference').click();
    await expect(page.locator('.pr-inline canvas')).toBeVisible();
  }
  await page.goto('./#atlas/organ/prostate/benign-prostatic-hyperplasia');
  await expect(page.locator('.pr-inline .pr-latin')).toHaveText('Prostata');
  await page.goto('./#atlas/organ/bladder');
  await expect(page.locator('.scanner .lens')).toBeVisible();
  await page.locator('.organ-reference').click();
  await expect(page.locator('.pr-inline .pr-structures')).toContainText('Mesane kubbesi');
  await expect(page.locator('.pr-inline .pr-structures')).not.toContainText('Prostat');
  expect(errors).toEqual([]);
});

test('body selector and Latin search retain the correct source body',async({page})=>{
  test.setTimeout(90000);
  await page.goto('./#anatomi?view=body&part=FMA7088&solo=1');
  await expect(page.locator('.an-details .an-learn')).toHaveAttribute('href',/#anatomi\?study=heart-male/);
  const menu=page.locator('.an-menu');
  if(!await menu.isVisible())await page.locator('.an-open').click();
  await menu.getByRole('button',{name:'Kadın',exact:true}).click();
  await expect(page.locator('.an-details .an-learn')).toHaveAttribute('href',/#anatomi\?study=heart$/);
  await expect(page).toHaveURL(/model=female.*view=body.*part=HRA%3Aheart.*solo=1/);
  if(!await menu.isVisible())await page.locator('.an-open').click();
  await page.getByRole('searchbox').fill('ventriculus sinister');
  await page.locator('.an-result').first().click();
  await expect(page.locator('.an-details .pr-latin')).toHaveText('Ventriculus sinister');
  await page.locator('.an-details .an-learn').click();
  await expect(page.locator('.pr-chooser select')).toHaveValue('heart');
});
