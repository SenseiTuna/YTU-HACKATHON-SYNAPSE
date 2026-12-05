import { expect, test } from '@playwright/test';

test('kayıt, giriş, profil düzenleme ve çıkış atlas içinde çalışır', async ({ page }) => {
  test.skip(process.env.VITRUVIAN_TEST_SUPABASE !== '1', 'Bu test yerel mock Supabase derlemesini gerektirir.');
  const user = { id: '00000000-0000-0000-0000-000000000001', email: 'atlas@example.test', aud: 'authenticated' };
  const session = { access_token: 'test-access', refresh_token: 'test-refresh', token_type: 'bearer', expires_in: 3600, user };
  let profile: { display_name: string; username: string; theme: string; explanation_level: string } | undefined;
  let passwordUpdated = false;
  await page.route('https://vitruvian-test.supabase.co/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,PATCH,PUT,OPTIONS',
      'access-control-allow-headers': 'authorization,apikey,content-type,x-client-info,x-supabase-api-version,prefer,accept-profile,content-profile',
    };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (url.pathname === '/auth/v1/signup') {
      expect(request.postDataJSON()).toMatchObject({ email: user.email, code_challenge_method: 's256' });
      expect(url.searchParams.get('redirect_to')).toBe('http://127.0.0.1:4173/');
      return route.fulfill({ headers, json: { user } });
    }
    if (url.pathname === '/auth/v1/token') {
      if (url.searchParams.get('grant_type') === 'pkce') {
        expect(request.postDataJSON()).toMatchObject({ code_verifier: expect.any(String) });
      } else {
        expect(url.searchParams.get('grant_type')).toBe('password');
      }
      return route.fulfill({ headers, json: session });
    }
    if (url.pathname === '/auth/v1/recover') {
      expect(request.postDataJSON()).toMatchObject({ email: user.email, code_challenge_method: 's256' });
      return route.fulfill({ headers, json: {} });
    }
    if (url.pathname === '/auth/v1/user' && request.method() === 'PUT') {
      expect(request.postDataJSON()).toMatchObject({ password: 'NewMockPassword123!' });
      passwordUpdated = true;
      return route.fulfill({ headers, json: { user } });
    }
    if (url.pathname === '/auth/v1/logout') return route.fulfill({ status: 204, headers });
    if (['/rest/v1/favorites', '/rest/v1/account_memberships'].includes(url.pathname)) return route.fulfill({ headers, json: [] });
    if (url.pathname === '/rest/v1/profiles') {
      expect(request.headers().authorization).toBe('Bearer test-access');
      if (request.method() === 'POST') {
        expect(request.postDataJSON().user_id).toBe(user.id);
        profile = request.postDataJSON();
        return route.fulfill({ status: 201, headers });
      }
      expect(url.searchParams.get('user_id')).toBe('eq.' + user.id);
      if (request.method() === 'PATCH') {
        expect(request.postDataJSON()).not.toHaveProperty('user_id');
        profile = request.postDataJSON();
        return route.fulfill({ status: 204, headers });
      }
      return route.fulfill({ headers, json: profile ? [profile] : [] });
    }
    return route.abort('blockedbyclient');
  });

  await page.goto('./#atlas');
  await page.getByRole('button', { name: 'Hesap', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Kayıt ol' }).click();
  await dialog.getByLabel('E-posta').fill(user.email);
  await dialog.getByLabel('Şifre', { exact: true }).fill('MockPassword123!');
  await dialog.getByRole('button', { name: 'Kayıt ol' }).click();
  await expect(dialog.getByRole('status')).toContainText('Doğrulama bağlantısı');
  await page.goto('./?code=confirmation-test#atlas');
  await expect(dialog.getByText(user.email, { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Çıkış yap' }).click();
  await dialog.getByLabel('E-posta').fill(user.email);
  await dialog.getByLabel('Şifre', { exact: true }).fill('MockPassword123!');
  await dialog.getByRole('button', { name: 'Giriş yap' }).click();
  await dialog.getByLabel('Ad ve soyad').fill('Atlas Kullanıcısı');
  await dialog.getByLabel('Kullanıcı adı').fill('atlas_test');
  await dialog.getByLabel('Tema').selectOption('light');
  await dialog.getByLabel('Anlatım seviyesi').selectOption('clinical');
  await dialog.getByRole('button', { name: 'Profili kaydet' }).click();
  await expect(dialog.getByText('Profil kaydedildi.', { exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await dialog.getByLabel('Ad ve soyad').fill('Vitruvian Kullanıcısı');
  await dialog.getByRole('button', { name: 'Profili kaydet' }).click();
  await expect(dialog.getByText('Profil kaydedildi.', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/#atlas$/);
  await page.reload();
  await page.getByRole('button', { name: 'Profilim', exact: true }).click();
  await expect(dialog.getByLabel('Ad ve soyad')).toHaveValue('Vitruvian Kullanıcısı');
  await expect(dialog.getByLabel('Kullanıcı adı')).toHaveValue('atlas_test');
  await expect(dialog.getByLabel('Anlatım seviyesi')).toHaveValue('clinical');
  await dialog.getByRole('button', { name: 'Hesabı kapat', exact: true }).click();
  const terminal = page.getByRole('region', { name: 'Sağlık Asistanı' });
  await terminal.getByRole('button', { name: 'Sağlık Asistanı' }).click();
  await expect(terminal.getByLabel('Anlatım seviyesi')).toHaveValue('clinical');
  await terminal.getByRole('button', { name: 'Sağlık Asistanı' }).press('Escape');
  await page.getByRole('button', { name: 'Profilim', exact: true }).click();
  await dialog.getByRole('button', { name: 'Çıkış yap' }).click();
  await expect(dialog.getByRole('button', { name: 'Giriş yap' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Şifremi unuttum' }).click();
  await dialog.getByLabel('E-posta').fill(user.email);
  await dialog.getByRole('button', { name: 'Sıfırlama bağlantısı gönder' }).click();
  await expect(dialog.getByRole('status')).toContainText('şifre sıfırlama bağlantısı');
  await page.goto('./?code=recovery-test#atlas');
  await dialog.getByLabel('Yeni şifre').fill('NewMockPassword123!');
  await dialog.getByRole('button', { name: 'Yeni şifre belirle' }).click();
  await expect(dialog.getByText('Şifren güncellendi.')).toBeVisible();
  expect(passwordUpdated).toBe(true);
});
