import { expect, test, type Page } from '@playwright/test';
import { practicals } from '../../src/systems/practicals';
import { answerPoint, specimen } from '../practicePicking';

async function loaded(page:Page){
  await expect(page.locator('.pr-modes button').last()).toBeEnabled({timeout:20000});
  await expect(page.locator('.an-notice')).toHaveCount(0);
}
const paint = (page:Page)=>page.evaluate(()=>new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));

test('a structure links to practical anatomy and preserves the atlas selection',async ({page})=>{
  await page.goto('./#anatomi?model=female&layers=cardiac&part=HRAF0617&solo=1');
  await expect(page.locator('.an-details h2')).toHaveText('Sol karıncık');
  await page.locator('.an-details .an-learn').click();
  await loaded(page);
  await expect(page).toHaveURL(/study=heart/);
  if (page.viewportSize()!.width>1040){
    const labels=page.locator('.an-pins button:visible');
    await expect(labels.first()).toBeVisible();
    const name=await labels.first().innerText();
    await labels.first().click();
    await expect(page.locator('.pr-latin')).toHaveText(name);
    await page.getByRole('button',{name:'Latince etiketler'}).click();
    await expect(labels).toHaveCount(0);
  }
  await page.getByRole('link',{name:'Tüm anatomi'}).click();
  await expect(page.locator('.an-details h2')).toHaveText('Sol karıncık');
  await expect(page).toHaveURL(/model=female.*part=HRAF0617.*solo=1/);
});

test('all practical answers are clickable in a blind round, without downloading the full body',async({page})=>{
  test.setTimeout(30000 + practicals.reduce((sum,p)=>sum+2800*p.items.length,0));
  const errors:string[]=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
  page.on('request',req=>{if(/anatomy\/(female|male)\//.test(req.url()))errors.push(req.url())});
  await page.goto('./#anatomi?study=heart');
  for(const p of practicals){
    await page.locator('.pr-chooser select').selectOption(p.id);
    await expect(page.locator('.pr-panel h2')).toHaveText(p.title[0]);
    await loaded(page);
    const canvas = page.locator('.pr-work canvas');
    const box = (await canvas.boundingBox())!;
    const pieces=specimen(p);
    await page.getByRole('button',{name:'Kendini sına'}).click();
    const found=new Set<number>();
    for(let q=0;q<p.items.length;q++){
      await expect(page.locator('.pr-step span')).toHaveText('Soru '+(q+1)+' / '+p.items.length);
      await expect(page.locator('.pr-structures')).toHaveCount(0);
      const question=await page.locator('.pr-panel h2').innerText();
      const i=p.items.findIndex(s=>s.question[0]===question);
      expect(i,question).toBeGreaterThanOrEqual(0);
      found.add(i);
      const pt = answerPoint(pieces,p,i,box.width,box.height);
      await paint(page);
      await canvas.click({position:{x:pt.x,y:pt.y}});
      await expect(page.locator('.pr-feedback'),p.items[i].latin).toHaveText('Doğru');
      await expect(page.locator('.pr-latin')).toHaveText(p.items[i].latin);
      await page.locator('.pr-exam .an-focus').click();
    }
    expect(found.size).toBe(p.items.length);
    await expect(page.locator('.pr-exam strong')).toHaveText(p.items.length+' / '+p.items.length);
  }
  expect(errors).toEqual([]);
});

test('exposure, clipping, wrong picks and retry in English',async({page})=>{
  const p=practicals.find(s=>s.id==='shoulder')!;
  await page.route('**/study/shoulder.bin',route=>route.abort(),{times:1});
  await page.goto('./en/#anatomi?study=shoulder');
  await page.getByRole('button',{name:'Try again'}).click();
  await loaded(page);
  await page.locator('.pr-structures .an-row button:first-child').nth(5).click();
  await expect(page.locator('.pr-latin')).toHaveText('Musculus infraspinatus');
  await expect(page.locator('.pr-structures .an-row').first()).toHaveAttribute('data-on','false');
  await page.getByRole('button',{name:'Isolate',exact:true}).click();
  await expect(page.locator('.pr-structures [data-on="true"]')).toHaveCount(1);
  await page.getByRole('button',{name:'Show neighbours'}).click();
  const canvas=page.locator('.an-stage canvas');
  await page.getByLabel('Cut plane').selectOption('coronal');
  await paint(page);
  const before = await canvas.screenshot();
  await page.getByRole('slider').focus();
  await page.keyboard.press('PageUp');
  await paint(page);
  expect((await canvas.screenshot()).equals(before)).toBe(false);
  await page.getByRole('button',{name:'Test yourself'}).click();
  await expect(page.getByRole('slider')).toHaveCount(0);
  const question=await page.locator('.pr-exam h2').innerText();
  const i=p.items.findIndex(s=>s.question[1]===question);
  const box=(await canvas.boundingBox())!;
  const wrong=i===3?1:3;
  const deck={...p,items:p.items.map((s,n)=>n===wrong ? {...s,aspect:p.items[i].aspect,uncover:p.items[i].uncover}:s)};
  const pt=answerPoint(specimen(p),deck,wrong,box.width,box.height);
  await canvas.click({position:{x:pt.x,y:pt.y}});
  await expect(page.locator('.pr-wrong')).toContainText(p.items[wrong].title[1]);
  await expect(page.locator('.an-hover')).toBeHidden();
  await page.getByRole('button',{name:'Hint',exact:true}).click();
  await expect(page.locator('.pr-hint')).toHaveText(p.items[i].locate[1]);
  for(let j=0;j<p.items.length;j++){
    await page.getByRole('button',{name:'Show answer'}).click();
    await page.locator('.pr-exam .an-focus').click();
  }
  await expect(page.locator('.pr-exam strong')).toHaveText('0 / 8');
  await page.getByRole('button',{name:'Retry these structures'}).click();
  await expect(page.locator('.pr-step span')).toHaveText('Question 1 / 8');
  await page.getByRole('button',{name:'Light theme'}).click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByRole('link',{name:'Full anatomy'}).click();
  await expect(page).toHaveURL(/#anatomi$/);
});
