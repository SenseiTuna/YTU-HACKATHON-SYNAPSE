import { expect, test } from '@playwright/test';
import { checkInlinePlayback } from './inlinePlayback';

const cases = [
  ['age-related-cataract', 'eyes', true, 'merceğinin çekirdeğinde', 'lens nucleus'],
  ['acute-otitis-media', 'ears', false, 'kulak zarının', 'eardrum'],
  ['posterior-canal-bppv', 'ears', false, 'otokonilerin', 'otoconia'],
  ['gestational-diabetes', 'placenta', false, 'fetüsün insülin yanıtı', 'fetal insulin response'],
  ['neonatal-jaundice', 'liver', false, 'karaciğerde konjugasyon', 'conjugation in the liver'],
  ['depressive-episode', 'brain', false, 'günlük işlevlerdeki', 'daily functioning'],
  ['panic-disorder', 'brain', false, 'beklenti kaygısı', 'anticipatory anxiety'],
  ['invasive-breast-carcinoma', 'breast', false, 'bazal membran', 'basement membrane'],
  ['colorectal-adenocarcinoma', 'intestines', true, 'submukozaya invazyon', 'invasion into the submucosa'],
  ['seasonal-influenza', 'airways', false, 'silya hareketi', 'mucus transport'],
  ['viral-gastroenteritis', 'intestines', false, 'lümende kalan sıvı', 'fluid remaining in the lumen'],
] as const;

for (const [id, organ, reference, tr, en] of cases) {
  checkInlinePlayback(id, organ, reference);

  test(id + ' opens the guided scene with the localized model focus', async ({ page, isMobile }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const route = '#atlas/organ/' + organ + '/' + id;
    await page.goto((isMobile ? './en/' : './') + route + (isMobile ? '?scene=' : '?sahne=') + id);
    // Several organs also carry a separate note limiting the anatomical reference.
    const caption = page.locator('.model-focus-caption').filter({ has: page.locator('span') });
    await expect(caption).toContainText(isMobile ? en : tr);
    const frame = page.locator('iframe.case-model-frame');
    await expect(frame).toHaveAttribute('src', 'models/' + id + '/index.html?inline=1&guided=1');
    if (reference) {
      const toggle = page.locator('.case-reference-toggle');
      await toggle.click();
      if (id === 'age-related-cataract') {
        await expect(page.locator('.pr-inline .pr-latin')).toHaveText('Lens');
      } else if (id === 'colorectal-adenocarcinoma') {
        await expect(page.locator('.pr-inline-bar label')).toContainText(isMobile ? 'Jejunum to rectum' : 'Jejunumdan rektuma');
        await expect(page.locator('.pr-inline-bar select')).toHaveValue('-1');
      }
      await expect(frame).toHaveCount(0);
      await toggle.click();
      await expect(caption).toContainText(isMobile ? en : tr);
    }
    await expect(frame.contentFrame().locator('canvas:visible').first()).toBeVisible();
  });
}
