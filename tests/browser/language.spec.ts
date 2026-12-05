import { existsSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { organCases } from '../../src/v2/organCatalog';
import { pathologies } from '../../src/v2/pathologies';

test('the language control keeps the atlas route and opens translated clinical content and the 3D viewer', async ({ page, request }) => {
  test.skip(!(await request.get('./en/')).ok() || !existsSync('dist/en/index.html'), 'Run npm run build:site first.');
  await page.goto('./#atlas/aortic');
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  await expect(page).toHaveTitle('Vitruvian v2.4 | Dolaşım Telemetrisi');
  await page.getByRole('link', { name: 'English', exact: true }).click();
  await expect(page).toHaveURL(/\/en\/#atlas\/aortic$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveTitle('Vitruvian v2.4 | Circulatory Telemetry');
  await expect(page.getByRole('heading', { name: 'Pathology and Disease Atlas' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Clinical assessment' })).toBeVisible();
  await expect(page.locator('.clinical-reading')).toContainText(/aortic valve/i);
  const viewer = page.frameLocator('.scanner iframe');
  await expect(viewer.locator('html')).toHaveAttribute('lang', 'en');
  await expect(viewer.locator('canvas').first()).toBeVisible({ timeout: 12_000 });
  await expect(page.getByRole('button', { name: /^Pause the loop$|^Play the loop$/ })).toBeVisible();
  await page.getByRole('link', { name: 'Türkçe', exact: true }).click();
  await expect(page).toHaveURL(/\/#atlas\/aortic$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
});

test('the English release includes all atlas viewer entry points', async ({ request }) => {
  test.skip(!existsSync('dist/en/index.html'), 'Run npm run build:site first.');
  const cases = new Set([...pathologies, ...organCases].map(item => item.id));
  expect(cases.size).toBe(35);
  const entries = [...cases].map(id => [`${id}.html`, `models/${id}/index.html`].find(path => existsSync(path)));
  expect(entries.every(Boolean)).toBe(true);
  for (const entry of entries) {
    const response = await request.get('./en/' + entry);
    expect(response.ok(), entry).toBe(true);
    const html = await response.text();
    expect(html, entry).toMatch(/<html lang="en"/);
    expect(html, entry).not.toMatch(/<title>[^<]*[çğıöşüÇĞİÖŞÜ]/);
  }
});

test('the English account screen shows membership and uses the existing callback', async ({ page }) => {
  test.skip(process.env.VITRUVIAN_TEST_SUPABASE !== '1' || !existsSync('dist/en/index.html'), 'Run a dual mock build.');
  const user = { id: '00000000-0000-4000-8000-000000000001', email: 'atlas@example.test', aud: 'authenticated' };
  await page.route('https://vitruvian-test.supabase.co/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (url.pathname.endsWith('/signup')) {
      expect(url.searchParams.get('redirect_to')).toBe('http://127.0.0.1:4173/');
      return route.fulfill({ headers, json: { user } });
    }
    if (url.pathname.endsWith('/token')) return route.fulfill({ headers, json: {
      user, access_token: 'test-access', refresh_token: 'test-refresh', expires_in: 3600, token_type: 'bearer',
    } });
    if (url.pathname.endsWith('/account_memberships')) {
      expect(url.searchParams.get('user_id')).toBe('eq.' + user.id);
      return route.fulfill({ headers, json: [] });
    }
    return route.fulfill({ headers, json: [] });
  });
  await page.goto('./en/#atlas');
  await page.getByRole('button', { name: 'Account', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Sign up', exact: true }).click();
  await dialog.getByLabel('Email').fill(user.email);
  await dialog.getByLabel('Password', { exact: true }).fill('MockAtlas123!');
  await dialog.getByRole('button', { name: 'Sign up', exact: true }).click();
  await expect(dialog.getByRole('status')).toContainText(/email/i);
  await page.goto('./?code=test#atlas');
  await expect(page).toHaveURL(/\/en\/#atlas$/);
  await expect(dialog.getByRole('heading', { name: 'Membership' })).toBeVisible();
  await expect(dialog.getByText('Open access', { exact: true })).toBeVisible();
  await expect(dialog.getByLabel('Language')).toBeVisible();
});

test('viewer controls and number formats follow the selected language', async ({ page }) => {
  test.skip(!existsSync('dist/en/index.html'), 'Run npm run build:site first.');

  await page.goto('./#telemetri');
  await page.getByRole('button', { name: 'Yakınlaştır', exact: true }).click();
  await expect(page.locator('.lens-scale')).toHaveText('%118');
  await expect(page.getByTestId('bpm')).toHaveText('68 atım/dk');

  await page.getByRole('link', { name: 'English', exact: true }).click();
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await expect(page.locator('.lens-scale')).toHaveText('118%');
  await expect(page.getByTestId('bpm')).toHaveText(/68 bpm/i);

  await page.goto('./en/atherosclerosis.html');
  await expect(page).toHaveTitle('Atherosclerosis | Vitruvian');
  await expect(page.getByLabel('Vessel wall section', { exact: true })).toBeVisible();
  await expect(page.getByText('Blood flow', { exact: true }).first()).toBeVisible();
});

test('a guest can change the explanation level and keep it when switching languages', async ({ page }) => {
  test.skip(!existsSync('dist/en/index.html'), 'Run npm run build:site first.');
  await page.route('**/api/assistant', async route => {
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    expect(route.request().postDataJSON()).toMatchObject({ locale: 'en', explanationLevel: 'clinical' });
    return route.fulfill({ headers, json: { text: 'Example answer.', sources: [] } });
  });
  await page.goto('./#atlas');
  await page.getByRole('button', { name: 'Sağlık Asistanı' }).click();
  await page.getByLabel('Anlatım seviyesi').selectOption('plain');
  await page.getByRole('link', { name: 'English', exact: true }).click();
  await page.getByRole('button', { name: 'Health Assistant' }).click();
  const level = page.getByLabel('Explanation level');
  await expect(level).toHaveValue('plain');
  await level.selectOption({ label: 'Academic' });
  await page.getByLabel('Type your question').fill('How do heart valves open?');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByText('Example answer.')).toBeVisible();
});
