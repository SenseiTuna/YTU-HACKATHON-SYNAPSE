import { expect, test } from '@playwright/test';

for (const english of [false, true]) {
  test((english ? 'English' : 'Türkçe') + ' · yeni sistemi, klinik vakayı ve hologramdaki ilgili organı açar', async ({ page }) => {
    await page.goto(english ? './en/#atlas' : './#atlas');
    const organControls = page.locator('.organ-controls select');
    await expect(organControls.first().locator('option')).toHaveCount(21);
    await organControls.first().selectOption({ label: english ? 'Endocrine and metabolic' : 'Endokrin ve metabolizma' });
    const panel = page.locator('.organ-reading');
    await panel.getByRole('link', { name: english ? 'Type 2 diabetes mellitus' : 'Tip 2 diabetes mellitus' }).click();
    await expect(page).toHaveURL(/#atlas\/organ\/pancreas\/type-2-diabetes\?sistem=endocrine$/);
    await expect(organControls.nth(1)).toHaveValue('pancreas');
    const reading = page.locator('.clinical-reading');
    await expect(reading.locator('dd')).toHaveCount(5);
    await expect(reading).toContainText(english ? /insulin resistance/i : /direncinde/);
    await expect(reading.locator('a').first()).toHaveAttribute('href', /^https:/);
    const scanner = page.locator('.scanner');
    if (await scanner.locator('.lens').count()) {
      await expect(scanner.locator('.lens')).toHaveAttribute('data-focus', 'true');
      await expect(scanner.locator('.lens canvas')).toBeVisible();
    } else {
      await expect(scanner.locator('iframe,video').first()).toBeVisible();
    }
    await page.locator('.organ-related').getByRole('link', { name: english ? 'Liver' : 'Karaciğer', exact: true }).click();
    await expect(organControls.nth(1)).toHaveValue('liver');
    await expect(reading.locator('dd')).toHaveCount(5);
    await organControls.first().selectOption({ label: english ? 'Oncology' : 'Onkoloji' });
    await panel.getByRole('link', { name: english ? /colorectal adenocarcinoma/i : /Kolorektal adenokarsinom/ }).click();
    await expect(page).toHaveURL(/intestines\/colorectal-adenocarcinoma\?sistem=oncology$/);
    await expect(organControls.first()).toHaveValue(english ? 'Oncology' : 'Onkoloji');
  });
}
