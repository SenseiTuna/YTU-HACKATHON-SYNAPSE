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

test('paylaşım kapatıldığında ölçüm soruları ve yanıtları takip isteğine eklenmez', async ({ page }) => {
  const requests: { telemetry?: unknown; messages: { role: string; content: string }[] }[] = [];
  await page.route('**/api/assistant', async route => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const body = route.request().postDataJSON();
    requests.push(body);
    return route.fulfill({ headers: cors, json: {
      text: requests.length === 1 ? 'ÖLÇÜM-ÖZEL-YANIT' : 'Genel yanıt ' + requests.length, sources: [],
    } });
  });
  await page.goto('./#telemetri');
  await page.getByRole('button', { name: 'Veri bağla' }).click();
  const automatic = page.getByRole('checkbox', { name: /Yükleyince asistan/ });
  test.skip(!await automatic.count(), 'Asistan uç noktası derlemede yapılandırılmalı.');
  await page.getByLabel('Telemetri dosyası').setInputFiles({
    name: 'ornek.csv', mimeType: 'text/csv', buffer: Buffer.from('timestamp,bpm,spo2\n2026-12-05T09:00:00Z,72,97'),
  });
  const terminal = page.getByRole('region', { name: 'Sağlık Asistanı' });
  await terminal.getByRole('button', { name: 'Sağlık Asistanı' }).click();
  const share = terminal.getByRole('checkbox', { name: 'Ölçüm özetini bu sohbete ekle' });
  const privateQuestion = 'Dosyamdaki nabız ölçümü ne anlama geliyor?';
  const publicQuestion = 'Kalp kapakları ne işe yarar?';
  const followup = 'Peki nasıl açılır?';
  const send = async (question: string, response: string) => {
    await terminal.getByLabel('Sorunu yaz').fill(question);
    await terminal.getByRole('button', { name: 'Gönder', exact: true }).click();
    await expect(terminal.getByText(response, { exact: true })).toBeVisible();
  };
  await share.check();
  await send(privateQuestion, 'ÖLÇÜM-ÖZEL-YANIT');
  await share.uncheck();
  await expect(terminal.getByText(/Ölçüm paylaşımı kapalı/)).toBeVisible();
  await send(publicQuestion, 'Genel yanıt 2');
  await send(followup, 'Genel yanıt 3');
  expect(requests.map(body => Boolean(body.telemetry))).toEqual([true, false, false]);
  expect(requests[1].messages).toEqual([{ role: 'user', content: publicQuestion }]);
  expect(requests[2].messages).toEqual([
    { role: 'user', content: publicQuestion },
    { role: 'assistant', content: 'Genel yanıt 2' },
    { role: 'user', content: followup },
  ]);
  await expect(terminal.getByText('ÖLÇÜM-ÖZEL-YANIT', { exact: true })).toBeVisible();
});

test('misafir bekleyen yanıtı durdurup yeni sohbet açabilir', async ({ page }) => {
  let release!: () => void;
  const first = new Promise<void>(resolve => { release = resolve; });
  let calls = 0;
  await page.route('**/api/assistant', async route => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (++calls === 1) {
      await first;
      await route.fulfill({ headers: cors, json: { text: 'İptal edilen yanıt.', sources: [] } }).catch(() => {});
    } else {
      await route.fulfill({ headers: cors, json: { text: 'Yeni yanıt.', sources: [] } });
    }
  });
  await page.goto('./#atlas');
  const terminal = page.getByRole('region', { name: 'Sağlık Asistanı' });
  await terminal.getByRole('button', { name: 'Sağlık Asistanı' }).click();
  const draft = terminal.getByLabel('Sorunu yaz');
  const submit = terminal.getByRole('button', { name: 'Gönder', exact: true });
  test.skip(!await draft.count(), 'Asistan uç noktası derlemede yapılandırılmalı.');
  const question = 'Akciğerler nasıl çalışır?';
  await draft.fill(question);
  await submit.click();
  await expect.poll(() => calls).toBe(1);
  await terminal.getByRole('button', { name: 'Yanıtı durdur' }).click();
  release();
  await expect(draft).toHaveValue(question);
  await expect(submit).toBeEnabled();
  expect(calls).toBe(1);
  await draft.fill('Kalp nasıl çalışır?');
  await submit.click();
  await expect(terminal.getByText('Yeni yanıt.', { exact: true })).toBeVisible();
  expect(calls).toBe(2);
  await expect(terminal.getByText('İptal edilen yanıt.', { exact: true })).toHaveCount(0);
  await terminal.getByRole('button', { name: 'Yeni sohbet', exact: true }).click();
  await expect(terminal.getByText('Yeni yanıt.', { exact: true })).toHaveCount(0);
  await expect(draft).toHaveValue('');
});
