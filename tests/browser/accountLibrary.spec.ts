import { expect, test } from '@playwright/test';

test('favoriler ve isteğe bağlı sohbet geçmişi hesapla gider, farklı hesaba görünmez', async ({ page }) => {
  test.skip(process.env.VITRUVIAN_TEST_SUPABASE !== '1', 'Bu test yerel mock Supabase derlemesini gerektirir.');
  const users = {
    'bir@example.test': '00000000-0000-4000-8000-000000000001',
    'iki@example.test': '00000000-0000-4000-8000-000000000002',
  } as const;
  type Favorite = { kind: string; target_id: string; user_id: string };
  type Saved = { id: string; question: string; answer: { text: string }; created_at: string; user_id: string };
  let favorites: Favorite[] = [];
  let history: Saved[] = [];
  const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS,DELETE',
    'Access-Control-Allow-Headers': '*' };

  await page.route('https://vitruvian-test.supabase.co/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (url.pathname === '/auth/v1/token') {
      const email = request.postDataJSON().email as keyof typeof users;
      const id = users[email];
      return route.fulfill({ headers, json: { access_token: 'test-' + id, refresh_token: 'test-refresh',
        token_type: 'bearer', expires_in: 3600, user: { email, id, aud: 'authenticated' } } });
    }
    if (url.pathname === '/auth/v1/logout') return route.fulfill({ status: 204, headers });
    const userId = request.headers().authorization?.slice('Bearer test-'.length);
    expect(Object.values(users)).toContain(userId);
    if (request.method() !== 'POST') expect(url.searchParams.get('user_id')).toBe('eq.' + userId);
    if (['/rest/v1/profiles', '/rest/v1/account_memberships'].includes(url.pathname)) return route.fulfill({ headers, json: [] });
    if (url.pathname === '/rest/v1/favorites') {
      if (request.method() === 'POST') {
        const row = request.postDataJSON() as Favorite;
        expect(row.user_id).toBe(userId);
        favorites.push(row);
        return route.fulfill({ status: 201, headers });
      }
      if (request.method() === 'DELETE') {
        favorites = favorites.filter(row => row.user_id !== userId || url.searchParams.get('kind') !== 'eq.' + row.kind
          || url.searchParams.get('target_id') !== 'eq.' + row.target_id);
        return route.fulfill({ status: 204, headers });
      }
      return route.fulfill({ headers, json: favorites.filter(row => row.user_id === userId) });
    }
    if (url.pathname === '/rest/v1/chat_turns') {
      if (request.method() === 'POST') {
        const row = request.postDataJSON() as Saved;
        expect(row.user_id).toBe(userId);
        expect(row).not.toHaveProperty('telemetry');
        history.unshift({ ...row, created_at: new Date().toISOString() });
        return route.fulfill({ status: 201, headers });
      }
      if (request.method() === 'DELETE') {
        history = history.filter(row => row.user_id !== userId ||
          (url.searchParams.has('id') && url.searchParams.get('id') !== 'eq.' + row.id));
        return route.fulfill({ status: 204, headers });
      }
      return route.fulfill({ headers, json: history.filter(row => row.user_id === userId) });
    }
    return route.abort('blockedbyclient');
  });
  await page.route('**/api/assistant', async route => route.request().method() === 'OPTIONS'
    ? route.fulfill({ status: 204, headers })
    : route.fulfill({ headers, json: { text: 'Atlas test yanıtı', sources: [] } }));

  await page.goto('./#atlas/organ/heart');
  const dialog = page.getByRole('dialog');
  const terminal = page.getByRole('region', { name: 'Sağlık Asistanı' });
  async function login(email: string) {
    await dialog.getByLabel('E-posta').fill(email);
    await dialog.getByLabel('Şifre', { exact: true }).fill('MockPassword123!');
    await dialog.getByRole('button', { name: 'Giriş yap' }).click();
    await expect(dialog.getByText(email, { exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Hesabı kapat' }).click();
  }
  async function ask(question: string) {
    await terminal.getByLabel('Sorunu yaz').fill(question);
    await terminal.getByRole('button', { name: 'Gönder' }).click();
    await expect(terminal.getByRole('log')).toContainText('Atlas test yanıtı');
    await expect(terminal.getByLabel('Sorunu yaz')).toHaveValue('');
  }

  await page.getByRole('button', { name: 'Hesap', exact: true }).click();
  await login('bir@example.test');
  const organFavorite = page.getByRole('button', { name: 'Kalp favorisi' });
  await organFavorite.click();
  await expect(organFavorite).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => { location.hash = '#atlas/aortic'; });
  const caseFavorite = page.getByRole('button', { name: 'Aort kapağı darlığı favorisi' });
  await caseFavorite.click();
  await expect(caseFavorite).toHaveAttribute('aria-pressed', 'true');

  await terminal.getByRole('button', { name: 'Sağlık Asistanı' }).click();
  const consent = terminal.getByRole('checkbox', { name: 'Yeni sohbetleri hesabıma kaydet' });
  await expect(consent).not.toBeChecked();
  await ask('Geçici örnek soru');
  expect(history).toHaveLength(0);
  await consent.check();
  await ask('Hesaba kaydedilen ilk soru');
  await ask('Hesaba kaydedilen ikinci soru');
  await terminal.getByRole('button', { name: 'Sohbet geçmişi' }).click();
  await expect(terminal.getByText('Hesaba kaydedilen ilk soru')).toBeVisible();
  await expect(terminal.getByText('Geçici örnek soru')).toHaveCount(0);

  await page.reload();
  await expect(caseFavorite).toHaveAttribute('aria-pressed', 'true');
  await terminal.getByRole('button', { name: 'Sağlık Asistanı' }).click();
  await terminal.getByRole('button', { name: 'Sohbet geçmişi' }).click();
  await expect(terminal.getByText('Hesaba kaydedilen ikinci soru')).toBeVisible();

  await page.getByRole('button', { name: 'Profilim', exact: true }).click();
  await expect(dialog.getByRole('link', { name: 'Kalp', exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Çıkış yap' }).click();
  await login('iki@example.test');
  await expect(caseFavorite).toHaveAttribute('aria-pressed', 'false');
  await terminal.getByRole('button', { name: 'Sağlık Asistanı' }).click();
  await terminal.getByRole('button', { name: 'Sohbet geçmişi' }).click();
  await expect(terminal.getByText(/Kayıtlı sohbet yok/)).toBeVisible();
  await page.getByRole('button', { name: 'Profilim', exact: true }).click();
  await dialog.getByRole('button', { name: 'Çıkış yap' }).click();

  await login('bir@example.test');
  await expect(caseFavorite).toHaveAttribute('aria-pressed', 'true');
  await caseFavorite.click();
  await expect(caseFavorite).toHaveAttribute('aria-pressed', 'false');
  await terminal.getByRole('button', { name: 'Sağlık Asistanı' }).click();
  await terminal.getByRole('button', { name: 'Sohbet geçmişi' }).click();
  await terminal.locator('article').filter({ hasText: 'Hesaba kaydedilen ilk soru' })
    .getByRole('button', { name: 'Bu sohbet kaydını sil' }).click();
  await expect(terminal.getByText('Hesaba kaydedilen ilk soru')).toHaveCount(0);
  expect(history).toHaveLength(1);
  page.once('dialog', prompt => void prompt.accept());
  await terminal.getByRole('button', { name: 'Tüm geçmişi sil' }).click();
  await expect(terminal.getByText(/Kayıtlı sohbet yok/)).toBeVisible();
  expect(history).toHaveLength(0);

  await page.getByRole('button', { name: 'Veri bağla' }).click();
  await page.getByLabel('Telemetri dosyası').setInputFiles({
    name: 'ornek.csv', mimeType: 'text/plain', buffer: Buffer.from('timestamp,bpm\n2026-12-05T10:00:00Z,74'),
  });
  await expect(page).toHaveURL(/#telemetri$/);
  await terminal.getByRole('button', { name: 'Sağlık Asistanı' }).click();
  await terminal.getByRole('checkbox', { name: 'Ölçüm özetini bu sohbete ekle' }).check();
  await ask('Ölçüm içeren soru');
  await terminal.getByRole('checkbox', { name: 'Ölçüm özetini bu sohbete ekle' }).uncheck();
  await ask('Aynı sohbetin devamı');
  await expect(terminal.getByRole('button', { name: 'Sohbet geçmişi' })).toBeEnabled();
  expect(history).toHaveLength(0);
});
