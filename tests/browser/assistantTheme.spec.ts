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

for (const [prompt, scene] of [
  ['anfizemi açıkla', '#atlas/organ/lungs/emphysema?sahne=emphysema'],
  ['multiple scleroz nedir', '#atlas/organ/brain/multiple-sclerosis?sahne=multiple-sclerosis'],
]) {
  test(`"${prompt}" yazıldığında yerel model yanıt ekranda göründükten sonra açılır`, async ({ page }) => {
    let release!: () => void;
    const pending = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/api/assistant', async route => {
      if (route.request().method() === 'OPTIONS') {
        await route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type' } });
        return;
      }
      await pending;
      await route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' },
        json: { text: 'Vaka için test yanıtı.', sources: [] } });
    });
    try {
      await page.goto('./#atlas/aortic');
      await page.evaluate(() => {
        window.addEventListener('hashchange', () => {
          const answer = document.querySelector('.assistant-log')?.textContent;
          document.documentElement.dataset.answerVisibleWhenOpened = String(answer?.includes('Vaka için test yanıtı.'));
        });
      });
      const terminal = page.getByRole('region', { name: 'Sağlık Asistanı' });
      await terminal.getByRole('button', { name: 'Sağlık Asistanı' }).click();
      const question = terminal.getByLabel('Sorunu yaz');
      test.skip(!await question.count(), 'Asistan uç noktası üretim derlemesinde yapılandırılmalı.');
      await question.fill(prompt);
      await terminal.getByRole('button', { name: 'Gönder', exact: true }).click();
      await expect(terminal.getByRole('status')).toHaveText('Düşünüyor…');
      await expect(page).toHaveURL(/#atlas\/aortic$/);
      release();
      await expect(terminal.getByRole('log')).toContainText('Vaka için test yanıtı.');
      await expect(page).toHaveURL(url => url.hash === scene);
      await expect(page.locator('html')).toHaveAttribute('data-answer-visible-when-opened', 'true');
      await expect(page.frameLocator('.scanner iframe').locator('canvas').first()).toBeVisible();
    } finally { release(); }
  });
}
