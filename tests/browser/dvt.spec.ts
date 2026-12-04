import {test, expect} from '@playwright/test';

test('DVT opens locally, keeps the parent clot in view and allows each route stop to be selected', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('./#atlas/dvt');
  const frame=page.frameLocator('.scanner iframe');
  await expect(frame.locator('.stage[data-ready=true] canvas')).toBeVisible();
  await frame.getByRole('button',{name:'Uzunlamasına',exact:true}).click();
  await frame.getByRole('button',{name:'Sağlıklı',exact:true}).click();
  await frame.getByRole('button',{name:'Enine',exact:true}).click();
  await frame.getByRole('button',{name:'Olası emboli yolu',exact:true}).click();
  const time=frame.getByRole('slider');
  await expect(time).toHaveValue('0');
  for(const [name,value] of [['Sağ kulakçığa giriş','6.45'],['Sağ karıncıktan çıkış','8.55'],['Akciğer dalında duruş','11.45']]){
    await frame.getByRole('button',{name,exact:true}).click();
    await expect(time).toHaveValue(value);
    await expect(frame.getByRole('button',{name:'Oynat',exact:true})).toBeVisible();
  }
  await frame.getByRole('button',{name:'Oynat',exact:true}).click();
  await expect(time).toHaveValue('12');
  await frame.getByRole('button',{name:'Oynat',exact:true}).click();
  await expect.poll(async()=>Number(await time.inputValue())).toBeLessThan(2);
  expect(errors).toEqual([]);
});
