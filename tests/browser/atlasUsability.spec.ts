import { expect, test } from '@playwright/test';

test('atlas araması Latince yapı adından organa ve yazım hatalı hastalıktan modele gider', async ({ page }) => {
  await page.goto('./#atlas');
  const trigger = page.getByRole('button', { name: "Atlas'ta ara" });
  const search = page.getByRole('searchbox', { name: 'Organ, yapı veya hastalık ara' });
  await trigger.click();
  await expect(search).toBeFocused();
  await search.fill('Vesica urinaria');
  await page.getByRole('link', { name: /Mesane.*Organ/ }).click();
  await expect(page).toHaveURL(/#atlas\/organ\/bladder$/);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await search.fill('sonuç yok xyz');
  await expect(page.getByText('Eşleşen organ veya model bulunamadı.')).toBeVisible();
  await search.fill('multiple scleroz');
  await search.press('Enter');
  await expect(page).toHaveURL(/multiple-sclerosis\?sahne=multiple-sclerosis$/);
  await expect(page.frameLocator('.scanner iframe').locator('canvas').first()).toBeVisible();
});

test('masaüstünde asistan modelin yanında boyutlanır, telefonda panel büyütülüp kapatılır', async ({ page }) => {
  await page.goto('./#atlas/organ/heart');
  const terminal = page.getByRole('region', { name: 'Sağlık Asistanı' });
  const toggle = terminal.getByRole('button', { name: 'Sağlık Asistanı' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  if (page.viewportSize()!.width >= 1100) {
    const handle = terminal.getByRole('separator', { name: 'Asistan paneli genişliği' });
    await expect(terminal).toHaveCSS('width', '380px');
    await handle.press('ArrowLeft');
    await expect(handle).toHaveAttribute('aria-valuenow', '400');
    await expect(terminal).toHaveCSS('width', '400px');
    const grip = (await handle.boundingBox())!;
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
    await page.mouse.down();
    await page.mouse.move(grip.x + grip.width / 2 - 35, grip.y + grip.height / 2, { steps: 3 });
    await page.mouse.up();
    await expect(terminal).toHaveCSS('width', '435px');
    const scanner = (await page.locator('.scanner').boundingBox())!;
    const panel = (await terminal.boundingBox())!;
    expect(scanner.x + scanner.width).toBeLessThan(panel.x);
    await page.getByRole('button', { name: 'Yakınlaştır', exact: true }).click();
    await expect(page.locator('.lens-scale')).toHaveText('%118');
  } else {
    const expand = terminal.getByRole('button', { name: 'Paneli genişlet' });
    await expand.click();
    await expect(terminal.getByRole('button', { name: 'Paneli alçalt' })).toHaveAttribute('aria-pressed', 'true');
    await terminal.getByRole('button', { name: 'Paneli alçalt' }).click();
    await expect(expand).toHaveAttribute('aria-pressed', 'false');
  }
  await toggle.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('asistan ilgili organa atlas bağlantısı ekler', async ({ page }) => {
  await page.route('**/api/assistant', route => route.request().method() === 'OPTIONS'
    ? route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type' } })
    : route.fulfill({ headers: { 'Access-Control-Allow-Origin': '*' }, json: { text: 'Atlas test yanıtı.', sources: [] } }));
  await page.goto('./#atlas');
  const terminal = page.getByRole('region', { name: 'Sağlık Asistanı' });
  await terminal.getByRole('button', { name: 'Sağlık Asistanı' }).click();
  const question = terminal.getByLabel('Sorunu yaz');
  test.skip(!await question.count(), 'Asistan uç noktası üretim derlemesinde yapılandırılmalı.');
  await question.fill('Mesane ne işe yarar?');
  await terminal.getByRole('button', { name: 'Gönder' }).click();
  const organLink = terminal.getByRole('navigation', { name: 'İlgili organlar' }).getByRole('link', { name: 'Mesane' });
  await expect(organLink).toBeVisible();
  await expect(page).toHaveURL(/#atlas$/);
  await organLink.click();
  await expect(page).toHaveURL(/#atlas\/organ\/bladder$/);
});
