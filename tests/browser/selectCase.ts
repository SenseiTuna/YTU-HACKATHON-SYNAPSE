import type { Page } from '@playwright/test';

export async function selectCase(page: Page, id: string, label: string, category?: string) {
  // isVisible() does not wait for the lazy-loaded atlas to mount.
  await page.locator('.case-index').waitFor({state:'visible'});
  const picker = page.getByRole('combobox', { name: 'Vaka seç' });
  if (await picker.isVisible()) {
    await picker.selectOption(id);
    return;
  }
  if (category) await page.getByRole('button', { name: category }).click();
  await page.getByRole('link', { name: label, exact: true }).click();
}
