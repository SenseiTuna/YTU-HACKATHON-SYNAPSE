import { expect, test } from '@playwright/test';

test('açık tema sekme yeniden açıldığında korunur ve koyu temaya dönülebilir', async ({ page }) => {
  await page.goto('./#atlas');
  const toggle = page.getByRole('button', { name: 'Açık tema' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(237, 243, 247)');
  await expect(page.locator('.lens')).toHaveCSS('background-color', 'rgb(4, 6, 9)');
  expect(await page.locator('body').evaluate(body => body.scrollWidth)).toBeLessThanOrEqual(await page.locator('body').evaluate(() => innerWidth));
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('uzun yanıtın başı görünür kalır ve takip sorusu yazılabilir', async ({ page, isMobile }) => {
  await page.route('**/api/assistant',route=>route.fulfill({
    status:route.request().method()==='OPTIONS'?204:200,
    headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type'},
    json:{text:'İlk satır. '+'Uzun açıklama örneği. '.repeat(90),sources:[]},
  }));
  await page.goto('./#atlas/aortic');
  await page.locator('.assistant-toggle').click();
  const input=page.getByLabel('Sorunu yaz');
  const form=page.locator('.assistant-form');
  const log=page.getByRole('log');
  for (const [i,width] of (isMobile?[390,320]:[1440,1280]).entries()){
    await page.setViewportSize({width,height:844});
    await input.fill(i===0?'Aort darlığı nedir?':'Biraz daha ayrıntı verir misin? '.repeat(7));
    await form.getByRole('button',{name:'Gönder',exact:true}).click();
    await expect(log.locator('.assistant-answer')).toHaveCount(i+1);
    await expect.poll(()=>log.evaluate(node=>{
      const view=node.getBoundingClientRect();
      const outer=node.parentElement!.getBoundingClientRect();
      const answer=node.querySelector('.assistant-turn:last-child .assistant-answer')!.getBoundingClientRect();
      return answer.y>=Math.max(view.y,outer.y)-1 && Math.min(view.bottom,outer.bottom)-answer.y>=100 &&
        node.clientHeight>=160 && node.parentElement!.scrollWidth<=node.parentElement!.clientWidth;
    })).toBeTruthy();
    await expect(input).toBeEnabled();
  }
});

test('asistan beklerken soruyu ve düşünüyor durumunu gösterir, yanıtla birlikte model bağlantısını açar', async ({ page }) => {
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/assistant', async route => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type' } });
      return;
    }
    await pending;
    await route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' },
      json: { text: 'Kalp krizi örnek yanıtı.', sources: [], scene: 'infarction' } });
  });
  await page.goto('./#atlas');
  const terminal = page.getByRole('region', { name: 'Sağlık Asistanı' });
  await terminal.getByRole('button', { name: 'Sağlık Asistanı' }).click();
  const question = page.getByLabel('Sorunu yaz');
  test.skip(!await question.count(), 'Asistan uç noktası üretim derlemesinde yapılandırılmalı.');
  await question.fill('Kalp krizi nedir ve modelini göster');
  await terminal.getByRole('button', { name: 'Gönder' }).click();
  await expect(terminal.getByRole('status')).toHaveText('Düşünüyor…');
  await expect(terminal.locator('.assistant-skeleton i')).toHaveCount(3);
  await expect(terminal.getByRole('log')).toContainText('Kalp krizi nedir ve modelini göster');
  await expect(page).toHaveURL(/#atlas$/);
  release();
  await expect(terminal.getByRole('status')).toHaveCount(0);
  await expect(page).toHaveURL(/#atlas\/infarction\?sahne=infarction$/);
  await expect(terminal.getByRole('link', { name: 'Kalp krizi', exact: true })).toBeVisible();
  await expect(page.frameLocator('.scanner iframe').locator('canvas').first()).toBeVisible();
});

for (const [prompt, scene, englishPrompt] of [
  ['anfizemi açıkla', '#atlas/organ/lungs/emphysema?sahne=emphysema'],
  ['multiple scleroz nedir', '#atlas/organ/brain/multiple-sclerosis?sahne=multiple-sclerosis'],
  ['Obeziteyi açıkla', '#atlas/organ/adipose/obesity?sahne=obesity'],
  ['Hashimoto tiroiditi nedir?', '#atlas/organ/thyroid/hashimoto-hypothyroidism?sahne=hashimoto-hypothyroidism'],
  ['B12 eksikliği nedir?', '#atlas/organ/bone-marrow/b12-deficiency-anemia?sahne=b12-deficiency-anemia'],
  ['Saman nezlesi nedir?', '#atlas/organ/nose/allergic-rhinitis?sahne=allergic-rhinitis'],
  ['Sekonder lenfödem nasıl gelişir?', '#atlas/organ/lymphatics/secondary-lymphedema?sahne=secondary-lymphedema'],
  ['Periodontitis nasıl gelişir?', '#atlas/organ/teeth/periodontitis?sahne=periodontitis'],
  ['Adet sancısı neden olur?', '#atlas/organ/uterus/primary-dysmenorrhea?sahne=primary-dysmenorrhea'],
  ['Endometriozisi açıkla', '#atlas/organ/uterus/endometriosis?sahne=endometriosis'],
  ['PKOS nedir?', '#atlas/organ/ovaries/polycystic-ovary-syndrome?sahne=polycystic-ovary-syndrome'],
  ['İyi huylu prostat büyümesi nedir?', '#atlas/organ/prostate/benign-prostatic-hyperplasia?sahne=benign-prostatic-hyperplasia'],
  ['Varikosel nasıl oluşur?', '#atlas/organ/testes/varicocele?sahne=varicocele'],
  ['Katarakt görmeyi nasıl etkiler?', '#atlas/organ/eyes/age-related-cataract?sahne=age-related-cataract'],
  ['Orta kulak iltihabı nasıl gelişir?', '#atlas/organ/ears/acute-otitis-media?sahne=acute-otitis-media'],
  ['BPPV nedir?', '#atlas/organ/ears/posterior-canal-bppv?sahne=posterior-canal-bppv'],
  ['Gebelik şekeri nedir?', '#atlas/organ/placenta/gestational-diabetes?sahne=gestational-diabetes'],
  ['Yenidoğan sarılığı neden olur?', '#atlas/organ/liver/neonatal-jaundice?sahne=neonatal-jaundice'],
  ['Depresyon günlük yaşamı nasıl etkiler?', '#atlas/organ/brain/depressive-episode?sahne=depressive-episode'],
  ['Panik bozukluğu nedir?', '#atlas/organ/brain/panic-disorder?sahne=panic-disorder', 'What is panic disorder?'],
  ['Meme kanseri nedir?', '#atlas/organ/breast/invasive-breast-carcinoma?sahne=invasive-breast-carcinoma', 'What is invasive breast carcinoma?'],
  ['Kolon kanseri nasıl gelişir?', '#atlas/organ/intestines/colorectal-adenocarcinoma?sahne=colorectal-adenocarcinoma', 'What is colorectal cancer?'],
  ['Mevsimsel grip nedir?', '#atlas/organ/airways/seasonal-influenza?sahne=seasonal-influenza', 'What is seasonal influenza?'],
  ['Norovirüs nedir?', '#atlas/organ/intestines/viral-gastroenteritis?sahne=viral-gastroenteritis', 'What is viral gastroenteritis?'],
]) {
  test(`"${prompt}" yazıldığında yerel model yanıt ekranda göründükten sonra açılır`, async ({ page, isMobile }) => {
    const english = isMobile && Boolean(englishPrompt);
    const assistant = english ? 'Health Assistant' : 'Sağlık Asistanı';
    const answerText = english ? 'Test answer for this case.' : 'Vaka için test yanıtı.';
    let release!: () => void;
    const pending = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/api/assistant', async route => {
      if (route.request().method() === 'OPTIONS') {
        await route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type' } });
        return;
      }
      await pending;
      await route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' },
        json: { text: answerText, sources: [] } });
    });
    try {
      await page.goto(english ? './en/#atlas/aortic' : './#atlas/aortic');
      await page.evaluate(expected => {
        window.addEventListener('hashchange', () => {
          const answer = document.querySelector('.assistant-log')?.textContent;
          document.documentElement.dataset.answerVisibleWhenOpened = String(answer?.includes(expected));
        });
      }, answerText);
      const terminal = page.getByRole('region', { name: assistant });
      await terminal.getByRole('button', { name: assistant }).click();
      const question = terminal.getByLabel(english ? 'Type your question' : 'Sorunu yaz');
      test.skip(!await question.count(), 'Asistan uç noktası üretim derlemesinde yapılandırılmalı.');
      await question.fill(english ? englishPrompt : prompt);
      await terminal.getByRole('button', { name: english ? 'Send' : 'Gönder', exact: true }).click();
      await expect(terminal.getByRole('status')).toHaveText(english ? 'Thinking…' : 'Düşünüyor…');
      await expect(page).toHaveURL(/#atlas\/aortic$/);
      release();
      await expect(terminal.getByRole('log')).toContainText(answerText);
      await expect(page).toHaveURL(url => url.hash === (english ? scene.replace('?sahne=', '?scene=') : scene));
      await expect(page.locator('html')).toHaveAttribute('data-answer-visible-when-opened', 'true');
      await expect(page.frameLocator('.scanner iframe').locator('canvas').first()).toBeVisible();
    } finally { release(); }
  });
}
