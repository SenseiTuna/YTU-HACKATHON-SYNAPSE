import { existsSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const scenes = [
  { route: 'atlas/organ/brain/parkinson', state: '.parkinson-specimens', player: '.parkinson-play', view: 'pathway', figures: '.parkinson-specimen', tr: true },
  { route: 'atlas/aortic', state: '.model-pair', player: '.transport .play', view: '2', figures: '.specimen[data-variant], .specimen-scene[data-specimen]', tr: false },
  { route: 'atlas/organ/airways/asthma', state: '.air-specimens', player: '.air-play', view: 'cross', figures: '.air-specimen', tr: true },
];

for (const scene of scenes) {
  test('chat controls the loaded scene without changing route: ' + scene.route, async ({ page }) => {
    test.skip(!scene.tr && !existsSync('dist/en/index.html'), 'Run npm run build:site first.');
    let apiCalls = 0;
    await page.route('**/api/assistant', route => { apiCalls++; return route.abort(); });
    await page.goto((scene.tr ? './' : './en/') + '#' + scene.route);
    const model = page.frameLocator('.case-model-frame');
    const state = model.locator(scene.state);
    await expect(state).toBeVisible();
    const initialZoom = Number(await state.getAttribute('data-zoom'));
    const assistant = page.getByRole('region', { name: scene.tr ? 'Sağlık Asistanı' : 'Health Assistant' });
    await assistant.getByRole('button', { name: scene.tr ? 'Sağlık Asistanı' : 'Health Assistant' }).click();
    const input = assistant.getByLabel(scene.tr ? 'Sorunu yaz' : 'Type your question');
    const send = async (question: string) => {
      await input.fill(question);
      await assistant.getByRole('button', { name: scene.tr ? 'Gönder' : 'Send', exact: true }).click();
    };
    await send(scene.tr ? 'Biraz daha yakınlaştır.' : 'Zoom in a bit.');
    await expect(assistant.locator('.assistant-answer').last()).toHaveText(scene.tr ? 'Kamera yakınlaştırıldı.' : 'The camera zoomed in.');
    expect(Number(await state.getAttribute('data-zoom'))).toBeGreaterThan(initialZoom);
    await assistant.getByRole('button', { name: scene.tr ? 'Sağlık Asistanı' : 'Health Assistant' }).press('Escape');
    if (await state.getAttribute('data-playing') !== 'true') await model.locator(scene.player).click();
    await expect(state).toHaveAttribute('data-playing', 'true');
    await assistant.getByRole('button', { name: scene.tr ? 'Sağlık Asistanı' : 'Health Assistant' }).click();
    await send(scene.tr ? 'Animasyonu duraklat.' : 'Pause the animation.');
    await expect(state).toHaveAttribute('data-playing', 'false');
    await expect(assistant.locator('.assistant-answer').last()).toHaveText(scene.tr ? 'Animasyon duraklatıldı.' : 'Animation paused.');
    await send(scene.tr ? 'Sağlıklı olanla hastalıklı olanı karşılaştır.' : 'Compare the healthy and diseased models.');
    await expect(state).toHaveAttribute('data-view', scene.view);
    await expect(state.locator(scene.figures)).toHaveCount(2);
    await expect(assistant.locator('.assistant-answer').last()).toContainText(scene.tr ? 'yan yana' : 'side by side');
    expect(new URL(page.url()).hash).toBe('#' + scene.route);
    expect(apiCalls).toBe(0);
  });
}

test('does not report success if a supported model is not visible', async ({ page }) => {
  await page.goto('./#atlas/aortic');
  const video = page.locator('.case-model-video');
  if (!await video.count()) await page.locator('.scanner').getByRole('button', { name: 'Sessiz kayıt', exact: true }).click();
  await expect(video).toBeVisible();
  const assistant = page.getByRole('region', { name: 'Sağlık Asistanı' });
  await assistant.getByRole('button', { name: 'Sağlık Asistanı' }).click();
  await assistant.getByLabel('Sorunu yaz').fill('Animasyonu duraklat');
  await assistant.getByRole('button', { name: 'Gönder', exact: true }).click();
  await expect(assistant.locator('.assistant-answer').last()).toContainText('Sahne komutu uygulanamadı.');
  await expect(video).toBeVisible();
});
