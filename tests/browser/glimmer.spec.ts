import { expect, test } from '@playwright/test';

test('Glimmer pilot pauses the loaded valve comparison before requesting the synthetic image analysis', async ({ page }) => {
  test.skip(process.env.VITRUVIAN_TEST_GLIMMER !== '1', 'Run with a pilot-enabled build.');
  let calls = 0;
  const frame = page.frameLocator('.case-model-frame');
  const state = frame.locator('.model-pair');
  await page.route('**/api/assistant', async route => {
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    calls++;
    expect(route.request().postDataJSON()).toEqual({ kind: 'glimmer-pilot', locale: 'tr' });
    await expect(state).toHaveAttribute('data-playing', 'false');
    await expect(state).toHaveAttribute('data-view', '2');
    return route.fulfill({ headers, json: { text: 'Soldaki kapak daha geniş açılıyor.', sources: [], model: 'meta/muse-glimmer-30b' } });
  });
  await page.goto('./#atlas/aortic');
  await frame.locator('.transport .play').click();
  await expect(state).toHaveAttribute('data-playing', 'true');
  await page.getByRole('button', { name: 'Sağlık Asistanı' }).click();
  await page.getByRole('button', { name: 'Muse Glimmer ile görseli karşılaştır ve duraklat' }).click();
  await expect(page.locator('.assistant-answer').last()).toContainText('Aort kapağı sahnesi karşılaştırma karesinde duraklatıldı.');
  await expect(page.locator('.assistant-answer').last()).toContainText('Soldaki kapak daha geniş açılıyor.');
  await expect(page.getByText('Meta Muse Glimmer 30B · NVIDIA NIM', { exact: true })).toBeVisible();
  await expect(state.locator('[data-specimen]')).toHaveCount(2);
  await expect(page).toHaveURL(/#atlas\/aortic$/);
  expect(calls).toBe(1);
});

test('a missing pilot key leaves the valve paused and reports the connection state', async ({ page }) => {
  test.skip(process.env.VITRUVIAN_TEST_GLIMMER !== '1', 'Run with a pilot-enabled build.');
  await page.route('**/api/assistant', route => {
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type' };
    return route.request().method() === 'OPTIONS' ? route.fulfill({ status: 204, headers }) : route.fulfill({ status: 503, headers, json: {} });
  });
  await page.goto('./#atlas/aortic');
  await page.getByRole('button', { name: 'Sağlık Asistanı' }).click();
  await page.getByRole('button', { name: 'Muse Glimmer ile görseli karşılaştır ve duraklat' }).click();
  await expect(page.locator('.assistant-answer').last()).toContainText('Muse Glimmer bağlantısı henüz yapılandırılmadı.');
  await expect(page.frameLocator('.case-model-frame').locator('.model-pair')).toHaveAttribute('data-playing', 'false');
  await expect(page.getByText('Meta Muse Glimmer 30B · NVIDIA NIM', { exact: true })).toHaveCount(0);
});
