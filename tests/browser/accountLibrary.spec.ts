import { expect, test } from '@playwright/test';

test('favoriler ve isteğe bağlı sohbet geçmişi hesapla gider, farklı hesaba görünmez', async ({ page }) => {
  test.skip(process.env.VITRUVIAN_TEST_SUPABASE !== '1', 'Bu test yerel mock Supabase derlemesini gerektirir.');
  const users = {
    'bir@example.test': '00000000-0000-4000-8000-000000000001',
    'iki@example.test': '00000000-0000-4000-8000-000000000002',
  } as const;
  type Favorite = { kind: string; target_id: string; user_id: string };
  type Saved = { id: string; question: string; answer: { text: string }; created_at: string; user_id: string; session_id: string | null };
  type Session = { id: string; title: string; updated_at: string; user_id: string };
  let favorites: Favorite[] = [];
  let sessions: Session[] = [];
  let history: Saved[] = [{ id: 'old-record', question: 'Eski tekil soru', answer: { text: 'Eski yanıt' },
    created_at: '2026-12-05T10:00:00Z', session_id: null, user_id: users['bir@example.test'] }];
  const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,PATCH,OPTIONS,DELETE',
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
    if (url.pathname === '/rest/v1/rpc/save_chat_session_turn') {
      const data = request.postDataJSON();
      expect(data).not.toHaveProperty('telemetry');
      if (data.p_title && !sessions.some(session => session.id === data.p_session_id)) sessions.push({
        id: data.p_session_id, title: data.p_title, updated_at: new Date().toISOString(), user_id: userId!,
      });
      expect(sessions.some(session => session.id === data.p_session_id && session.user_id === userId)).toBe(true);
      history.unshift({ id: data.p_turn_id, question: data.p_question, answer: data.p_answer,
        created_at: new Date().toISOString(), user_id: userId!, session_id: data.p_session_id });
      return route.fulfill({ status: 204, headers });
    }
    if (url.pathname === '/rest/v1/chat_sessions') {
      const id = url.searchParams.get('id')?.slice(3);
      if (request.method() === 'PATCH') {
        const session = sessions.find(item => item.id === id && item.user_id === userId);
        expect(session).toBeTruthy();
        session!.title = request.postDataJSON().title;
        return route.fulfill({ headers, json: { id } });
      }
      if (request.method() === 'DELETE') {
        sessions = sessions.filter(item => item.id !== id || item.user_id !== userId);
        history = history.filter(item => item.session_id !== id || item.user_id !== userId);
        return route.fulfill({ status: 204, headers });
      }
      return route.fulfill({ headers, json: sessions.filter(item => item.user_id === userId).reverse() });
    }
    if (url.pathname === '/rest/v1/chat_turns') {
      const session = url.searchParams.get('session_id');
      const selected = (row: Saved) => row.user_id === userId &&
        (session === 'is.null' ? row.session_id === null : session === 'eq.' + row.session_id);
      if (request.method() === 'DELETE') {
        history = history.filter(row => !selected(row) ||
          (url.searchParams.has('id') && url.searchParams.get('id') !== 'eq.' + row.id));
        return route.fulfill({ status: 204, headers });
      }
      return route.fulfill({ headers, json: history.filter(selected) });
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

  const showAssistant = () => terminal.getByRole('button', { name: 'Sağlık Asistanı' }).click();
  const showHistory = () => terminal.getByRole('button', { name: 'Sohbet geçmişi' }).click();
  const sessionCard = (title: string) => terminal.locator('article').filter({ hasText: title });
  await showAssistant();
  const consent = terminal.getByRole('checkbox', { name: 'Yeni sohbetleri hesabıma kaydet' });
  await expect(consent).not.toBeChecked();
  await ask('Geçici örnek soru');
  expect(sessions).toHaveLength(0);
  await consent.check();
  await ask('Birinci oturum');
  await ask('Birinci oturumun devamı');
  await terminal.getByRole('button', { name: 'Yeni sohbet', exact: true }).click();
  await ask('İkinci oturum');
  await showHistory();
  await expect(sessionCard('Birinci oturum')).toBeVisible();
  await expect(sessionCard('İkinci oturum')).toBeVisible();
  expect(sessions).toHaveLength(2);

  await page.reload();
  await expect(caseFavorite).toHaveAttribute('aria-pressed', 'true');
  await showAssistant();
  await showHistory();
  await sessionCard('Birinci oturum').getByRole('button', { name: 'Sohbete devam et' }).click();
  const log = terminal.getByRole('log');
  await expect(log.getByText('Birinci oturumun devamı', { exact: true })).toBeVisible();
  await expect(log.getByText('İkinci oturum', { exact: true })).toHaveCount(0);
  await ask('Aynı oturuma üçüncü mesaj');
  await showHistory();
  await sessionCard('Birinci oturum').getByRole('button', { name: 'Yeniden adlandır' }).click();
  await terminal.getByLabel('Sohbet adı').fill('Kapak konuşması');
  await terminal.getByRole('button', { name: 'Sohbet adını kaydet' }).click();
  await expect(sessionCard('Kapak konuşması')).toBeVisible();
  expect(history.filter(turn => turn.session_id === sessions.find(session => session.title === 'Kapak konuşması')?.id)).toHaveLength(3);

  await page.getByRole('button', { name: 'Profilim', exact: true }).click();
  await expect(dialog.getByRole('link', { name: 'Kalp', exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Çıkış yap' }).click();
  await login('iki@example.test');
  await expect(caseFavorite).toHaveAttribute('aria-pressed', 'false');
  await showAssistant();
  await showHistory();
  await expect(terminal.getByText(/Kayıtlı sohbet yok/)).toBeVisible();
  await page.getByRole('button', { name: 'Profilim', exact: true }).click();
  await dialog.getByRole('button', { name: 'Çıkış yap' }).click();

  await login('bir@example.test');
  await expect(caseFavorite).toHaveAttribute('aria-pressed', 'true');
  await caseFavorite.click();
  await expect(caseFavorite).toHaveAttribute('aria-pressed', 'false');
  await showAssistant();
  await showHistory();
  page.once('dialog', prompt => void prompt.accept());
  await sessionCard('Kapak konuşması').getByRole('button', { name: 'Sohbeti sil', exact: true }).click();
  await expect(sessionCard('Kapak konuşması')).toHaveCount(0);
  await expect(sessionCard('İkinci oturum')).toBeVisible();
  await terminal.getByRole('button', { name: 'Eski sohbet kayıtları' }).click();
  await expect(terminal.getByText('Eski tekil soru')).toBeVisible();
  page.once('dialog', prompt => void prompt.accept());
  await terminal.getByRole('button', { name: 'Tüm eski kayıtları sil' }).click();
  await expect(terminal.getByText(/Kayıtlı sohbet yok/)).toBeVisible();
  expect(history).toHaveLength(1);

  await page.getByRole('button', { name: 'Veri bağla' }).click();
  await page.getByLabel('Telemetri dosyası').setInputFiles({
    name: 'ornek.csv', mimeType: 'text/plain', buffer: Buffer.from('timestamp,bpm\n2026-12-05T10:00:00Z,74'),
  });
  await expect(page).toHaveURL(/#telemetri$/);
  await showAssistant();
  await terminal.getByRole('checkbox', { name: 'Ölçüm özetini bu sohbete ekle' }).check();
  await ask('Ölçüm içeren soru');
  await terminal.getByRole('checkbox', { name: 'Ölçüm özetini bu sohbete ekle' }).uncheck();
  await ask('Aynı sohbetin devamı');
  await expect(terminal.getByRole('button', { name: 'Sohbet geçmişi' })).toBeEnabled();
  expect(history).toHaveLength(1);
});
