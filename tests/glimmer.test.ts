import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import worker from '../server/assistant.ts';
import { glimmerCompletionUrl, glimmerModel } from '../server/glimmer.ts';

const origin = 'http://localhost:5173';
const fixture = readFileSync(new URL('../server/pilot-assets/aortic-comparison.jpg', import.meta.url));
const limit = { limit: async () => ({ success: true }) };
const env = {
  APP_ORIGINS: origin, GLIMMER_PILOT: '1', NVIDIA_API_KEY: 'test-placeholder',
  PILOT_ASSETS: { async fetch(url: string) {
    assert.equal(url, 'https://pilot-assets.local/aortic-comparison.jpg');
    return new Response(fixture, { headers: { 'Content-Type': 'image/jpeg' } });
  } },
  ASSISTANT_LIMIT: limit, SERVICE_LIMIT: limit,
};
const payload = { kind: 'glimmer-pilot', locale: 'tr' };
const request = (data: object = payload, host = 'localhost:8787') =>
  new Request('http://' + host + '/api/assistant', {
    method: 'POST', headers: { origin, 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  });

test('the pilot sends only the bundled synthetic valve image, omitting reasoning in its reply', async t => {
  const inference = t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, glimmerCompletionUrl);
    assert.equal(init.headers.Authorization, 'Bearer test-placeholder');
    const body = JSON.parse(init.body);
    assert.equal(body.model, glimmerModel);
    assert.match(body.messages[1].content[0].text, /Türkçe/);
    const image = body.messages[1].content[1].image_url.url;
    assert.equal(image, 'data:image/jpeg;base64,' + fixture.toString('base64'));
    return Response.json({ choices: [{ message: { content: 'Soldaki açıklık daha geniş.', reasoning_content: 'Hidden model output' } }] });
  });
  const response = await worker.fetch(request(), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { model: glimmerModel, text: 'Soldaki açıklık daha geniş.', sources: [] });
  assert.equal(inference.mock.callCount(), 1);
});

test('the pilot is gated to local testing and rejects custom uploads, prompts and health data', async t => {
  const inference = t.mock.method(globalThis, 'fetch', async () => { throw new Error('Must not call NVIDIA'); });
  assert.equal((await worker.fetch(request(payload, 'public.example.org'), env)).status, 403);
  assert.equal((await worker.fetch(request(), { ...env, GLIMMER_PILOT: undefined })).status, 403);
  for (const extra of [{ messages: [] }, { image: 'fake' }, { telemetry: {} }, { caseId: 'asthma' }]) {
    assert.equal((await worker.fetch(request({ ...payload, ...extra }), env)).status, 400);
  }
  assert.equal((await worker.fetch(request(), { ...env, NVIDIA_API_KEY: undefined })).status, 503);
  assert.equal(inference.mock.callCount(), 0);
});

test('the pilot does not mistake internal reasoning for a visual result', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ choices: [{ message: { reasoning_content: 'Only reasoning' } }] }));
  assert.equal((await worker.fetch(request(), env)).status, 502);
});

test('the pilot polls the approved provider for an accepted, incomplete invocation', async t => {
  const id = '8d496a2e-08b8-4077-8be5-5872e3751d3d';
  const inference = t.mock.method(globalThis, 'fetch', async (url: string | URL) => {
    if (url === glimmerCompletionUrl) return new Response(null, { status: 202, headers: { 'NVCF-REQID': id } });
    assert.equal(String(url), 'https://integrate.api.nvidia.com/v1/status/' + id);
    return Response.json({ choices: [{ message: { content: 'The gap is wider on the left.' } }] });
  });
  const response = await worker.fetch(request({ ...payload, locale: 'en' }), env);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).text, 'The gap is wider on the left.');
  assert.equal(inference.mock.callCount(), 2);
});
