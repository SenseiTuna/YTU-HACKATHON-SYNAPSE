import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server/assistant.ts';

const origin = 'https://senseituna.github.io';
const allow = { limit: async () => ({ success: true }) };
const env = { APP_ORIGINS: origin, OPENAI_API_KEY: 'test', OPENAI_MODEL: 'gpt-5.4-mini', ASSISTANT_LIMIT: allow, SERVICE_LIMIT: allow };
const request = (data: object, from = origin) => new Request('https://worker.example/api/assistant', {
  method: 'POST', headers: { origin: from, 'content-type': 'application/json' }, body: JSON.stringify(data),
});
const message = { role: 'user', content: 'Mekanizma nasıl gelişir?' };
const telemetry = { sampleCount: 3, metrics: [{ channel: 'bpm', min: 70, max: 75, mean: 72, count: 3 }] };

test('asistan yapılandırma, istek ve hız sınırı hatalarını model çağırmadan döndürür', async () => {
  assert.equal((await worker.fetch(request({ kind: 'review', telemetry }, 'https://example.org'), env)).status, 403);
  assert.equal((await worker.fetch(request({ kind: 'review', telemetry }), { ...env, OPENAI_API_KEY: undefined })).status, 503);
  assert.equal((await worker.fetch(request({ kind: 'review', telemetry: { sampleCount: 0 } }), env)).status, 400);
  assert.equal((await worker.fetch(request({ kind: 'chat', messages: [{ role: 'system', content: 'foo' }] }), env)).status, 400);
  const deny = { limit: async () => ({ success: false }) };
  assert.equal((await worker.fetch(request({ kind: 'review', telemetry }), { ...env, ASSISTANT_LIMIT: deny })).status, 429);
});

test('dosya özetini web aramasından ayırır ve vakaya güvenilir kaynakları bağlar', async context => {
  const calls: Record<string, unknown>[] = [];
  context.mock.method(globalThis, 'fetch', async (_url: string, options: RequestInit) => {
    calls.push(JSON.parse(String(options.body)));
    return Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text: 'Kaynaklı yanıt.', annotations: [
      { type: 'url_citation', url: 'https://www.nih.gov/example', title: 'NIH', end_index: 13 },
      { type: 'url_citation', url: 'https://www.nih.gov.example.com/test', title: 'Güvenilmeyen alan', end_index: 13 },
    ] }] }] });
  });
  const response = await worker.fetch(request({ kind: 'chat', caseId: 'asthma', messages: [message] }), env);
  const answer = await response.json();
  assert.equal(response.status, 200);
  assert.equal(calls[0].tool_choice, 'required');
  assert.equal(calls[0].store, false);
  assert.match(String(calls[0].instructions), /Astım/);
  assert(answer.sources.some((source: { title: string }) => source.title === 'NIH'));
  assert(!answer.sources.some((source: { title: string }) => source.title === 'Güvenilmeyen alan'));
  assert(answer.sources.length > 1);
  await worker.fetch(request({ kind: 'chat', caseId: 'hypertension', messages: [message] }), env);
  assert.match(String(calls[1].instructions), /hipertansiyon/i);

  await worker.fetch(request({ kind: 'review', telemetry: { ...telemetry, filename: 'private.csv' } }), env);
  await worker.fetch(request({ kind: 'chat', messages: [message], privateQuestion: true }), env);
  await worker.fetch(request({ kind: 'chat', messages: [message], telemetry }), env);
  for (const body of calls.slice(2)) assert.equal('tools' in body, false);
  assert.doesNotMatch(JSON.stringify(calls[2]), /private\.csv/);
  assert.match(String(calls[2].instructions), /atım\/dk/);
});
