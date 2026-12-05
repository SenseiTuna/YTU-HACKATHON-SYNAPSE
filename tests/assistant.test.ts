import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server/assistant.ts';
import { llamaModel } from '../server/llama.ts';
import { retrieveCases } from '../server/retrieval.ts';

const origin = 'https://senseituna.github.io';
const allow = { limit: async () => ({ success: true }) };
const env = { APP_ORIGINS: origin, AI: { run: async () => ({ response: 'Test yanıtı.' }) }, ASSISTANT_LIMIT: allow, SERVICE_LIMIT: allow };
const request = (data: object, from = origin) => new Request('https://worker.example/api/assistant', {
  method: 'POST', headers: { origin: from, 'content-type': 'application/json' }, body: JSON.stringify(data),
});
const message = { role: 'user', content: 'Mekanizma nasıl gelişir?' };
const telemetry = { sampleCount: 3, metrics: [{ channel: 'bpm', min: 70, max: 75, mean: 72, count: 3 }] };

test('asistan yapılandırma, istek ve hız sınırı hatalarını model çağırmadan döndürür', async () => {
  assert.equal((await worker.fetch(request({ kind: 'review', telemetry }, 'https://example.org'), env)).status, 403);
  assert.equal((await worker.fetch(request({ kind: 'review', telemetry }), { ...env, AI: undefined })).status, 503);
  assert.equal((await worker.fetch(request({ kind: 'review', telemetry: { sampleCount: 0 } }), env)).status, 400);
  assert.equal((await worker.fetch(request({ kind: 'chat', messages: [{ role: 'system', content: 'foo' }] }), env)).status, 400);
  const deny = { limit: async () => ({ success: false }) };
  assert.equal((await worker.fetch(request({ kind: 'review', telemetry }), { ...env, ASSISTANT_LIMIT: deny })).status, 429);
});

test('atlas seçimini, Türkçe soruyu ve İngilizce vaka adını kaynak kataloğuna bağlar', () => {
  assert.equal(retrieveCases("Parkinson'da dopamin neden azalır?")[0]?.id, 'parkinson');
  assert.equal(retrieveCases('Explain aortic stenosis.')[0]?.id, 'aortic');
  assert.equal(retrieveCases('Aort darlığında kapak neden daha az açılır?')[0]?.id, 'aortic');
  assert.deepEqual(retrieveCases('Aort darlığında kapak neden daha az açılır?', 'parkinson').map(entry => entry.id), ['aortic']);
  assert.equal(retrieveCases('Yüksek tansiyon nasıl gelişir?')[0]?.id, 'hypertension');
  assert.equal(retrieveCases('Peki bu neye yol açar?', 'parkinson')[0]?.id, 'parkinson');
});

test('Meta Llama modeline atlas bağlamını ekler ve yalnızca gerçek kaynak işaretlerini çözer', async () => {
  const calls: unknown[] = [];
  const mock: NonNullable<Parameters<typeof worker.fetch>[1]['AI']> = {
    async run(model, input) {
      assert.equal(model, llamaModel);
      calls.push(input);
      return { response: 'İlk gözlem. [K1] Öteki gözlem. [K900]' };
    },
  };
  const response = await worker.fetch(request({ kind: 'chat', caseId: 'parkinson', messages: [message] }), { ...env, AI: mock });
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.match(JSON.stringify(calls[0]), /Parkinson/);
  assert.match(JSON.stringify(calls[0]), /nigra/i);
  assert(!result.text.includes('[K900]'));
  assert(result.sources[0].end > 0);
  assert.match(result.sources[0].url, /^https:/);
  const review = await worker.fetch(request({ kind: 'review', telemetry: { ...telemetry, filename: 'private.csv' } }), { ...env, AI: mock });
  assert.equal(review.status, 200);
  assert.doesNotMatch(JSON.stringify(calls[1]), /private\.csv/);
  assert.match(JSON.stringify(calls[1]), /atım\/dk/);
});

test('sahne önerisini yalnızca getirilen vakaya uygun araç çağrısından üretir', async () => {
  const calls: string[][] = [];
  const mock: NonNullable<Parameters<typeof worker.fetch>[1]['AI']> = {
    async run(_, input) {
      calls.push(input.tools?.[0].parameters.properties.preset.enum ?? []);
      return input.tools
        ? { tool_calls: [{ name: 'show_scene', arguments: { preset: 'parkinson-pathway' } }] }
        : { response: 'Yolun iki örnekte nasıl değiştiğine bakabilirsin. [K1]' };
    },
  };
  const response = await worker.fetch(request({ kind: 'chat', messages: [{ role: 'user', content: "Parkinson'da ne oluyor, modelde göster." }] }),
    { ...env, AI: mock });
  const answer = await response.json();
  assert.equal(answer.scene, 'parkinson-pathway');
  assert.deepEqual(calls, [['parkinson-pathway'], []]);
  const followup = await worker.fetch(request({ kind: 'chat', caseId: 'parkinson', messages: [
    { role: 'user', content: 'Parkinson modelini göster.' },
    { role: 'assistant', content: answer.text },
    { role: 'user', content: 'Peki hücre kaybı hareketi nasıl etkiler?' },
  ] }), { ...env, AI: mock });
  assert.equal((await followup.json()).scene, undefined);
  assert.deepEqual(calls.at(-1), []);
  const otherScene = await worker.fetch(request({ kind: 'chat', messages: [{ role: 'user', content: 'Aort darlığı modelini göster.' }] }),
    { ...env, AI: { run: async () => ({ response: 'Test', tool_calls: [{ name: 'show_scene', arguments: { preset: 'parkinson-pathway' } }] }) } });
  assert.equal((await otherScene.json()).scene, undefined);
});
