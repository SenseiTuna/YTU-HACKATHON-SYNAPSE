import { expect, test } from '@playwright/test';

test('atlas araması Latince yapı adından organa ve yazım hatalı hastalıktan modele gider', async ({ page }) => {
  await page.goto('./#atlas');
  const trigger = page.getByRole('button', { name: "Atlasta ara" });
  const search = page.getByRole('searchbox', { name: 'Organ, yapı veya hastalık ara' });
  await trigger.click();
  await expect(search).toBeFocused();
  await search.fill('Vesica urinaria');
  await page.getByRole('link', { name: /Mesane.*Organ/ }).click();
  await expect(page).toHaveURL(/#atlas\/organ\/bladder$/);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await search.fill('glomerular filtration');
  await page.getByRole('link', { name: /Böbrekler.*Organ/ }).click();
  await expect(page).toHaveURL(/#atlas\/organ\/kidneys$/);
  await trigger.click();
  await search.fill('sonuç yok xyz');
  await expect(page.getByText('Eşleşen organ veya model bulunamadı.')).toBeVisible();
  await search.fill('multiple scleroz');
  await search.press('Enter');
  await expect(page).toHaveURL(/multiple-sclerosis\?sahne=multiple-sclerosis$/);
  await expect(page.frameLocator('.scanner iframe').locator('canvas').first()).toBeVisible();
});

test('asistan modelin üzerinde açılır ve boyutlanırken yerleşimi korur', async ({ page }) => {
  await page.goto('./#atlas/organ/heart');
  const scanner = page.locator('.scanner');
  const original = await scanner.boundingBox();
  expect(original).not.toBeNull();
  const terminal = page.getByRole('region', { name: 'Sağlık Asistanı' });
  const toggle = terminal.getByRole('button', { name: 'Sağlık Asistanı' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(terminal).toHaveCSS('position', 'fixed');
  expect(await scanner.boundingBox()).toEqual(original);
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
    expect(await scanner.boundingBox()).toEqual(original);
  } else {
    const expand = terminal.getByRole('button', { name: 'Paneli genişlet' });
    await expand.click();
    await expect(terminal.getByRole('button', { name: 'Paneli alçalt' })).toHaveAttribute('aria-pressed', 'true');
    expect(await scanner.boundingBox()).toEqual(original);
    await terminal.getByRole('button', { name: 'Paneli alçalt' }).click();
    await expect(expand).toHaveAttribute('aria-pressed', 'false');
  }
  await toggle.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(await scanner.boundingBox()).toEqual(original);
});

test('asistan canlı telemetriyi yeniden boyutlandırmaz', async ({ page }) => {
  await page.goto('./#telemetri');
  const scanner = page.locator('.scanner');
  const biometricFlow = page.locator('.hero-metric');
  const original = [await scanner.boundingBox(), await biometricFlow.boundingBox()];
  expect(original.every(Boolean)).toBe(true);
  const toggle = page.getByRole('region', { name: 'Sağlık Asistanı' }).getByRole('button', { name: 'Sağlık Asistanı' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect([await scanner.boundingBox(), await biometricFlow.boundingBox()]).toEqual(original);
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
