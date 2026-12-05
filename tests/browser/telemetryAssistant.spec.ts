import { expect, test } from '@playwright/test';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type' };

test('ölçüm açıklamasından sonra hologram ilgili organa odaklanır ve telemetride kalır', async ({ page }) => {
  let finish!: () => void;
  const pending = new Promise<void>(resolve => { finish = resolve; });
  await page.route('**/api/assistant', async route => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const body = route.request().postDataJSON();
    expect(body).not.toHaveProperty('file');
    if (body.kind === 'review') await pending;
    expect(Object.keys(body.telemetry).sort()).toEqual(['metrics', 'sampleCount']);
    expect(body.telemetry.metrics.map((metric: { channel: string }) => metric.channel)).toEqual(['bpm', 'spo2']);
    return route.fulfill({ headers: cors, json: { text: 'Dosyadaki ölçümlere ait açıklama.', sources: [] } });
  });
  await page.goto('./#telemetri');
  await page.getByRole('button', { name: 'Veri bağla' }).click();
  const automatic = page.getByRole('checkbox', { name: /Yükleyince asistan/ });
  test.skip(!await automatic.count(), 'Asistan uç noktası derlemede yapılandırılmalı.');
  await expect(automatic).not.toBeChecked();
  await automatic.check();
  await page.getByLabel('Telemetri dosyası').setInputFiles({
    name: 'ornek.csv', mimeType: 'text/csv', buffer: Buffer.from('timestamp,bpm,spo2\n2026-12-05T09:00:00Z,72,97\n2026-12-05T09:00:05Z,80,99'),
  });
  const review = page.getByRole('region', { name: 'Ölçüm açıklaması' });
  try {
    await expect(review.getByRole('status')).toContainText('değerlendiriliyor');
    await expect(page.locator('.model-focus-caption')).toHaveCount(0);
  } finally { finish(); }
  await expect(review.getByText('Dosyadaki ölçümlere ait açıklama.')).toBeVisible();
  await expect(page.locator('.model-focus-caption')).toContainText('Temsili kalp ve dolaşım');
  await expect(page).toHaveURL(/#telemetri$/);
  await review.getByRole('button', { name: /Akciğerler.*Hologramda göster/ }).click();
  await expect(page.locator('.model-focus-caption')).toContainText('Temsili akciğer ve oksijenlenme');
  await expect(page.locator('.lens')).toHaveAttribute('data-focus', 'true');
  await review.getByRole('button', { name: /Kalp.*Hologramda göster/ }).click();
  const terminal = page.getByRole('region', { name: 'Sağlık Asistanı' });
  await terminal.getByRole('button', { name: 'Sağlık Asistanı' }).click();
  await terminal.getByRole('checkbox', { name: 'Ölçüm özetini bu sohbete ekle' }).check();
  await terminal.getByLabel('Sorunu yaz').fill('Oksijen satürasyonu neyi gösterir?');
  await terminal.getByRole('button', { name: 'Gönder' }).click();
  await expect(terminal.getByText('Dosyadaki ölçümlere ait açıklama.')).toBeVisible();
  await expect(page.locator('.model-focus-caption')).toContainText('Temsili akciğer ve oksijenlenme');
  await expect(page).toHaveURL(/#telemetri$/);
});

test('Garmin TCX zaman damgalı nabız örneklerini okur', async ({ page }) => {
  await page.goto('./#telemetri');
  await page.getByRole('button', { name: 'Veri bağla' }).click();
  await page.getByText('Saatten veya telefondan nasıl yüklerim?', { exact: true }).click();
  await expect(page.getByRole('link', { name: /Garmin kılavuzu/ })).toBeVisible();
  await page.getByLabel('Telemetri dosyası').setInputFiles({
    name: 'etkinlik.tcx', mimeType: 'application/xml', buffer: Buffer.from(
      '<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity><Lap><Track>' +
      '<Trackpoint><Time>2026-12-05T09:00:00Z</Time><HeartRateBpm><Value>76</Value></HeartRateBpm></Trackpoint>' +
      '<Trackpoint><Time>2026-12-05T09:00:05Z</Time><HeartRateBpm><Value>83</Value></HeartRateBpm></Trackpoint>' +
      '</Track></Lap></Activity></Activities></TrainingCenterDatabase>',
    ),
  });
  await expect(page.getByTestId('bpm')).toHaveText('83 atım/dk');
  await expect(page.getByText('Dosya kaydı etkin', { exact: true })).toBeVisible();
});
