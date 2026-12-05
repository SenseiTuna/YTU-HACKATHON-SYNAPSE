import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isSceneCommand, readSceneCommands } from '../src/v2/sceneControls.ts';

test('scene commands accept Turkish and English instructions and preserve their order', () => {
  assert.deepEqual(readSceneCommands('Biraz daha yakınlaştır.'), ['zoom-in']);
  assert.deepEqual(readSceneCommands('Sağlıklı olanla hastalıklı olanı karşılaştır'), ['compare']);
  assert.deepEqual(readSceneCommands('Astım modelini yakınlaştır ve animasyonu duraklat'), ['zoom-in', 'pause']);
  assert.deepEqual(readSceneCommands('Could you zoom in a bit and then pause the animation?'), ['zoom-in', 'pause']);
  assert.deepEqual(readSceneCommands('Compare the healthy and diseased models'), ['compare']);
  assert.deepEqual(readSceneCommands('Karşılaştırmayı aç, biraz yakınlaştır, animasyonu durdur.'), ['compare', 'zoom-in', 'pause']);
});

test('scene commands leave medical questions, negated commands and unknown tokens to chat', () => {
  for (const message of ['Astım ve KOAH nasıl karşılaştırılır?', 'Parkinson tedavilerini karşılaştır',
    'Yakınlaştırma yapma', 'Explain why the animation pauses', 'Do not zoom in',
    'Yakınlaştır ve astımın belirtilerini açıkla', 'Which of these diseases is more serious?']) {
    assert.equal(readSceneCommands(message), undefined, message);
  }
  assert.equal(isSceneCommand('run-js'), false);
});
