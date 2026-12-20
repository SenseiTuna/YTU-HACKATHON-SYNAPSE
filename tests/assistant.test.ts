import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server/assistant.ts';
import { llamaModel } from '../server/llama.ts';
import { formatSources, retrieveCases } from '../server/retrieval.ts';
import { groupAssistantSources } from '../src/v2/assistantSources.ts';
import { findDiseaseMentions, findNamedCase } from '../src/v2/caseMatching.ts';
import { findCaseScene, readScenePreset, scenePresets } from '../src/v2/scenePresets.ts';
import { pathologies } from '../src/v2/pathologies.ts';
import { organCases } from '../src/v2/organCatalog.ts';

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

test('anlatım seviyesi iki dilde yanıt yönergesini ve çıktı sınırını değiştirir', async () => {
  const cases = [
    { locale: 'tr', level: 'plain', directive: /Sade anlatım kullan/, tokens: 300 },
    { locale: 'en', level: 'plain', directive: /Use plain language/, tokens: 300 },
    { locale: 'tr', level: 'clinical', directive: /Akademik anlatım kullan/, tokens: 800 },
    { locale: 'en', level: 'clinical', directive: /Use an academic explanation/, tokens: 800 },
    { locale: 'tr', level: 'standard', directive: /Standart anlatım kullan/, tokens: 450 },
    { locale: 'en', level: 'unknown', directive: /Use a standard explanation/, tokens: 450 },
  ];
  for (const { locale, level, directive, tokens } of cases) {
    const result = await worker.fetch(request({ kind: 'chat', locale, explanationLevel: level, messages: [message] }), {
      ...env,
      AI: { async run(_, input) {
        assert.match(input.messages[0].content, directive);
        assert.equal(input.max_tokens, tokens);
        return { response: 'Test yanıtı.' };
      } },
    });
    assert.equal(result.status, 200);
  }
});

test('atlas seçimini, Türkçe soruyu ve İngilizce vaka adını kaynak kataloğuna bağlar', () => {
  assert.equal(retrieveCases("Parkinson'da dopamin neden azalır?")[0]?.id, 'parkinson');
  assert.equal(retrieveCases('Explain aortic stenosis.')[0]?.id, 'aortic');
  assert.equal(retrieveCases('Aort darlığında kapak neden daha az açılır?')[0]?.id, 'aortic');
  assert.deepEqual(retrieveCases('Aort darlığında kapak neden daha az açılır?', 'parkinson').map(entry => entry.id), ['aortic']);
  assert.equal(retrieveCases('Yüksek tansiyon nasıl gelişir?')[0]?.id, 'hypertension');
  assert.equal(retrieveCases('Kalp krizini modelde göster.')[0]?.id, 'infarction');
  assert.deepEqual(retrieveCases('Valva aortae nedir?', 'aortic'), []);
  assert.equal(retrieveCases('Explain a heart attack.')[0]?.id, 'infarction');
  assert.equal(retrieveCases('Peki bu neye yol açar?', 'parkinson')[0]?.id, 'parkinson');
});

test('only valid citation markers are attached to the response, including repeated ones', () => {
  const source = { title: 'First source', url: 'https://example.org/a' };
  const answer = formatSources('[K1] 🫀[K1][k1] Text[K2]. Later[K1].', [source]);
  assert.equal(answer.text, ' 🫀 Text. Later.');
  assert.deepEqual(answer.sources, [{ ...source, end: 2 }, { ...source, end: 14 }]);
});

test('saved answers separate legacy links without changing inline references', () => {
  const cited = { title: 'Cited', url: 'https://example.org/cited' };
  const supplemental = { title: 'Old reading', url: 'https://example.org/old' };
  const newer = { title: 'New reading', url: 'https://example.org/new' };
  const grouped = groupAssistantSources('🫀abc', [{ ...cited, end: 1 }, { ...cited, end: 2 }, supplemental,
    { title: 'Invalid', url: 'javascript:alert(1)' }], [newer, cited]);
  assert.deepEqual(grouped.cited, [{ ...cited, number: 1 }]);
  assert.deepEqual(grouped.positions.map(item => item.number), [1, 1]);
  assert.deepEqual(grouped.furtherReading, [newer, supplemental]);
});

test('topic changes drop old clinical profiles and old turns, while real follow-ups keep the recent topic', async () => {
  const turn = (question: string, text: string) => [
    { role: 'user', content: question },
    { role: 'assistant', content: text },
  ];
  const old = turn('Parkinson nedir?', 'ÖNCEKİ PARKİNSON YANITI');
  const asthma = turn('Astım nasıl gelişir?', 'ASTIMIN ÖNCEKİ YANITI');
  const general = turn('What does the liver do?', 'THE LIVER ANSWER');
  const scenarios = [
    { question: 'What does the liver do?', history: old, keep: [], drop: [/Parkinson|nigra/i], general: true },
    { question: 'Peki SpO₂ neyi ifade eder?', history: old, keep: [], drop: [/Parkinson|nigra/i], general: true },
    { question: 'Astım nasıl gelişir?', history: old, keep: [/Atlas vaka bilgisi.*Astım/], drop: [/Parkinson|nigra/i], general: false },
    { question: 'Peki belirtileri nelerdir?', history: [...old, ...asthma], keep: [/Atlas vaka bilgisi.*Astım/, /ASTIMIN ÖNCEKİ YANITI/], drop: [/Parkinson|nigra/i], general: false },
    { question: 'What does it do during digestion?', history: [...old, ...general], keep: [/THE LIVER ANSWER/], drop: [/Parkinson|nigra/i], general: true },
    { question: 'Astım ve aort darlığı arasındaki fark nedir?', history: old, keep: [/Atlas vaka bilgisi.*Astım/, /Atlas vaka bilgisi.*Aort/], drop: [/Parkinson|nigra/i], general: false },
  ];
  for (const scenario of scenarios) {
    const response = await worker.fetch(request({
      kind: 'chat', caseId: 'parkinson', messages: [...scenario.history, { role: 'user', content: scenario.question }],
    }), { ...env, AI: { async run(_, input) {
      const sent = input.messages.map(entry => entry.content).join('\n');
      for (const pattern of scenario.keep) assert.match(sent, pattern);
      for (const pattern of scenario.drop) assert.doesNotMatch(sent, pattern);
      return { response: 'Test answer.' };
    } } });
    assert.equal(response.status, 200, scenario.question);
    const answer = await response.json();
    assert.equal(answer.sources.length, 0);
    if (scenario.general) {
      assert.equal(answer.scene, undefined);
      const expectedSource = /liver|digestion/i.test(scenario.question)
        ? 'https://openstax.org/books/anatomy-and-physiology-2e/pages/23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder'
        : 'https://medlineplus.gov/healthtopics.html';
      assert(answer.furtherReading.some((item: { url: string }) => item.url === expectedSource), scenario.question);
    }
  }
});

test('atlas kaynakları organ, Latince yapı ve mekanizma sorularında hastalık sahnesi açmadan kullanılır', async () => {
  for (const [question, section, context] of [
    ['Valva aortae nedir?', '19-3-cardiac-cycle', /Aort|aort/i],
    ['What is the role of the liver?', '23-6-accessory-organs', /Karaciğer/],
    ['Alveollerde gaz değişimi nasıl gerçekleşir?', '22-4-gas-exchange', /gas-exchange/],
    ['How does glomerular filtration work?', '25-5-physiology-of-urine-formation', /filtration/],
    ['What happens at a chemical synapse?', '12-5-communication-between-neurons', /synapse/],
  ] as const) {
    const response = await worker.fetch(request({
      kind: 'chat', caseId: 'parkinson', messages: [{ role: 'user', content: question }],
    }), { ...env, AI: { async run(_, input) {
      assert.match(input.messages[0].content, /Atlas anatomi ve fizyoloji bilgisi/);
      assert.match(input.messages[0].content, context);
      assert.doesNotMatch(input.messages[0].content, /Atlas vaka bilgisi|Parkinson/);
      return { response: 'Test açıklaması. [K1]' };
    } } });
    assert.equal(response.status, 200, question);
    const answer = await response.json();
    assert.equal(answer.scene, undefined);
    assert(answer.sources.some((source: { url: string }) => source.url.includes(section)), question);
  }
});

test('KOAH ve amfizem için ilgili vaka gelir ve aralarındaki fark modele açıklanır', async () => {
  const response = await worker.fetch(request({
    kind: 'chat', messages: [{ role: 'user', content: 'KOAH ile amfizem arasındaki fark nedir?' }],
  }), { ...env, AI: { async run(_, input) {
    assert.match(input.messages[0].content, /Amfizem alveol duvarlarındaki hasarı ifade eder ve KOAH tablosunun bir bileşeni olabilir/);
    assert.match(input.messages[0].content, /Kronik bronşit/);
    return { response: 'Kapsamlar farklıdır.' };
  } } });
  assert.equal(response.status, 200);
  const result = await response.json();
  assert(result.furtherReading.some((source: { url: string }) => source.url.includes('lung_health_basics')));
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
  assert.equal(result.model, llamaModel);
  assert.match(JSON.stringify(calls[0]), /Parkinson/);
  assert.match(JSON.stringify(calls[0]), /nigra/i);
  assert(!result.text.includes('[K900]'));
  assert.equal(result.sources.length, 1);
  assert(result.sources[0].end > 0);
  assert(result.furtherReading.length > 0);
  assert(!result.furtherReading.some((ref: { url: string }) => ref.url === result.sources[0].url));
  assert.match(result.sources[0].url, /^https:/);
  const review = await worker.fetch(request({ kind: 'review', telemetry: { ...telemetry, filename: 'private.csv' } }), { ...env, AI: mock });
  assert.equal(review.status, 200);
  assert.doesNotMatch(JSON.stringify(calls[1]), /private\.csv/);
  assert.match(JSON.stringify(calls[1]), /atım\/dk/);
});

test('ölçüm açıklaması doğrulanmış organ ve kaynakları kullanır, kişisel soruda patoloji sahnesi istemez', async () => {
  const mixed = { ...telemetry, metrics: [...telemetry.metrics, { channel: 'spo2', min: 96, max: 99, mean: 98, count: 3 }] };
  const mock: NonNullable<Parameters<typeof worker.fetch>[1]['AI']> = {
    async run(_, input) {
      assert.equal(input.tools, undefined);
      const prompt = input.messages[0].content;
      assert.match(prompt, /"organ":"Kalp"/);
      assert.match(prompt, /"organ":"Akciğerler"/);
      assert.doesNotMatch(prompt, /Atlas vaka bilgisi|gizli\.tcx|"mean"|"min"/);
      assert.equal(input.messages.length, 2);
      assert.doesNotMatch(JSON.stringify(input.messages), /ÖLÇÜM-ÖZEL-YANIT|Önceki kişisel ölçüm/);
      assert.match(input.messages[1].content, /hipertansiyon/);
      return { response: 'Kayıt örnekleri farklı ölçümleri özetliyor. [K1]' };
    },
  };
  const result = await worker.fetch(request({
    kind: 'chat', caseId: 'hypertension', telemetry: { ...mixed, filename: 'gizli.tcx' },
    messages: [
      { role: 'user', content: 'Önceki kişisel ölçüm' },
      { role: 'assistant', content: 'ÖLÇÜM-ÖZEL-YANIT' },
      { role: 'user', content: 'Bu değerler hipertansiyon olduğumu gösteriyor mu?' },
    ],
  }), { ...env, AI: mock });
  assert.equal(result.status, 200);
  const answer = await result.json();
  assert.equal(answer.scene, undefined);
  assert.match(answer.text, /Ortalama 72 atım\/dk/);
  assert.match(answer.text, /Ortalama %98/);
  assert.match(answer.text, /oksijen doygunluğunun tahminidir.*sensör ölçümleri yanılabilir/);
  assert(answer.furtherReading.some((source: { url: string }) => source.url.includes('fda.gov')));
  assert(answer.furtherReading.some((source: { url: string }) => source.url.includes('medlineplus.gov')));
});

test('asistan ölçümü iyi veya normal diye sınıflandırırsa yanıtı doğrulanmış ölçüm açıklamasıyla değiştirir', async () => {
  const result = await worker.fetch(request({ kind: 'review', telemetry }), {
    ...env, AI: { run: async () => ({ response: 'Değerler normal ve iyi görünüyor. [K1]' }) },
  });
  const answer = await result.json();
  assert.equal(result.status, 200);
  assert.doesNotMatch(answer.text, /normal|iyi/);
  assert.match(answer.text, /kalbin dakikadaki atım sayısı/);
  assert.equal(answer.model, undefined);
});

test('English measurement responses keep the numeric summary and safe explanation in English', async () => {
  const mixed = { ...telemetry, metrics: [...telemetry.metrics, { channel: 'spo2', min: 96, max: 99, mean: 98.5, count: 3 }] };
  const result = await worker.fetch(request({ locale: 'en', kind: 'review', telemetry: mixed }), {
    ...env, AI: { run: async () => ({ response: 'The measurements look good and normal.' }) },
  });
  const answer = await result.json();
  assert.equal(result.status, 200);
  assert.match(answer.text, /Pulse: 3 recordings\. Average 72 bpm/);
  assert.match(answer.text, /Average 98\.5%, range 96%–99%/);
  assert.match(answer.text, /heartbeats per minute/);
  assert.doesNotMatch(answer.text, /normal|iyi|atım/);
});

test('sahne kataloğu her atlas vakasına erişim sağlar', async () => {
  assert.deepEqual(new Set(Object.values(scenePresets).map(scene => scene.model)),
    new Set([...pathologies, ...organCases].map(item => item.id)));
  assert.equal(readScenePreset('https://example.com/'), undefined);
  assert.equal(scenePresets.asthma.route, '#atlas/organ/airways/asthma');
  assert.equal(scenePresets.hypertension.route, '#atlas/hypertension');
  const ai: NonNullable<Parameters<typeof worker.fetch>[1]['AI']> = {
    async run(_, input) {
      if (!input.tools) return { response: 'Astımın bronşlar üzerindeki etkisine bak. [K1]' };
      assert.deepEqual(input.tools[0].parameters.properties.preset.enum, ['asthma']);
      return { tool_calls: [{ name: 'show_scene', arguments: { preset: 'asthma' } }] };
    },
  };
  const response = await worker.fetch(request({ kind: 'chat', messages: [{ role: 'user', content: 'Astım modelini göster.' }] }), { ...env, AI: ai });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).scene, 'asthma');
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
  assert.equal((await otherScene.json()).scene, 'aortic-valve');
});

test('kalp krizi isteği model araç çağrısını atladığında da atlas bağlantısı ve klinik kaynaklar döner', async () => {
  const query = 'kalp krizi nedir belirtileri açıkla ve modellemesini göster';
  const response = await worker.fetch(request({ kind: 'chat', messages: [{ role: 'user', content: query }] }), env);
  assert.equal(response.status, 200);
  const answer = await response.json();
  assert.equal(answer.scene, 'infarction');
  assert(answer.furtherReading.some((source: { url: string }) => source.url.includes('nhlbi.nih.gov/health/heart-attack')));
  const textOnly = await worker.fetch(request({ kind: 'chat', messages: [
    { role: 'user', content: 'Kalp krizi belirtilerini göster.' },
  ] }), env);
  assert.equal((await textOnly.json()).scene, 'infarction');
  const declined = await worker.fetch(request({ kind: 'chat', messages: [
    { role: 'user', content: 'Kalp krizi modelini gösterme, sadece belirtilerini anlat.' },
  ] }), env);
  assert.equal((await declined.json()).scene, undefined);
});

test('tüm klinik vaka adları için asistan ilgili atlas görünümünü açar', async () => {
  const cases = [...pathologies, ...organCases.filter(entry => !entry.existing)];
  for (const entry of cases) {
    const result = await worker.fetch(request({ kind: 'chat', messages: [
      { role: 'user', content: entry.name + ' modelini göster' },
    ] }), env);
    const answer = await result.json();
    assert.equal(scenePresets[answer.scene]?.model, entry.id, entry.name);
    assert(scenePresets[answer.scene]?.focus, entry.name);
    const nameOnly = await worker.fetch(request({ kind: 'chat', messages: [
      { role: 'user', content: entry.name },
    ] }), env);
    assert.equal(scenePresets[(await nameOnly.json()).scene]?.model, entry.id, entry.name);
  }
});

test('aynı hastalık paketindeki farklı anatomik odaklar sorudan seçilir', () => {
  assert.equal(findCaseScene('uti', 'Sistit nasıl gelişir?')?.params?.scene, 'cystitis');
  assert.equal(findCaseScene('uti', 'Piyelonefritte ne olur?')?.params?.scene, 'pyelonephritis');
  assert.equal(findCaseScene('radiculopathy', 'Boyun fıtığı')?.params?.region, 'cervical');
  assert.equal(findCaseScene('gastritis-ulcer', 'Midede peptik ülser')?.params?.scene, 'ulcer');
  assert.equal(findCaseScene('multiple-sclerosis', 'İletim bloğu nasıl olur?')?.params?.mode, 'block');
});

test('hastalık adı, kısaltma ve soru içindeki yazım hatası aynı atlas modelini ve klinik kaynakları açar', async () => {
  assert.equal(findNamedCase('amifzem')?.id, 'emphysema');
  assert.equal(findNamedCase('afizem')?.id, 'emphysema');
  assert.equal(findNamedCase('kalp')?.id, undefined);
  assert.equal(findNamedCase('KOAx')?.id, undefined);
  for (const content of ['amfizem', 'anfizem', 'KOAH', 'anfizem nedir', 'KOAH neden oluşur?', 'anfizem modelini göster', 'anfizemi açıkla', 'anfizemi', 'amfizemi anlat']) {
    const result = await worker.fetch(request({ kind: 'chat', caseId: 'aortic', messages: [{ role: 'user', content }] }), env);
    const answer = await result.json();
    assert.equal(answer.scene, 'emphysema', content);
    assert(answer.furtherReading.some((source: { title: string }) => /GOLD|KOAH/.test(source.title)));
  }
  const followup = await worker.fetch(request({ kind: 'chat', caseId: 'emphysema', messages: [
    { role: 'user', content: 'Peki hava neden hapsolur?' },
  ] }), env);
  assert.equal((await followup.json()).scene, undefined);
});

test('Türkçe ek alan hastalık adları beş sistemde de kendi modellerine bağlanır', () => {
  for (const [question, id] of [
    ['Kalp krizini açıkla', 'infarction'],
    ['Baldırımda değil, aort darlığını soruyorum', 'aortic'],
    ['Astımı tarif et', 'asthma'],
    ['Mide reflüsünü anlat', 'gerd'],
    ['Böbrek taşını açıklar mısın?', 'kidney-stone'],
    ['Multipl sklerozu açıkla', 'multiple-sclerosis'],
  ]) {
    assert.deepEqual(findDiseaseMentions(question).map(entry => entry.id), [id], question);
  }
});

test('tüm atlas vakaları aynı cümle kalıbına bağımlı olmadan bilgi sorularında bulunur', () => {
  for (const entry of [...pathologies, ...organCases.filter(item => !item.existing)]) {
    for (const question of [
      `${entry.name} sonuçları nelerdir?`,
      `Bana kısaca ${entry.name} hastalığını açıkla.`,
      `Belirtileri ve sonuçları hakkında bilgi istiyorum. Konu: ${entry.name}.`,
    ]) {
      assert.deepEqual(findDiseaseMentions(question).map(match => match.id), [entry.id], question);
    }
  }
  assert.equal(findDiseaseMentions('sistit hastalığını açıkla')[0]?.id, 'uti');
  assert.equal(findDiseaseMentions('anfizemin sonuçları nedir?')[0]?.id, 'emphysema');
});

test('B12 emilimi örneği kısa sorulardan açılır ve yazım toleransı vitamin ya da hastalık tipini değiştirmez', async () => {
  for (const content of [
    'B12 eksikliğini açıkla', 'B12 vitamini eksikliği', 'B12 esikliği', 'Pernisiyöz anemi',
    'Vitamin B-12 deficiency', 'Pernicious anaemia', 'B12 deficiency anemia',
  ]) {
    assert.deepEqual(findDiseaseMentions(content).map(entry => entry.id), ['b12-deficiency-anemia'], content);
    const result = await worker.fetch(request({ kind: 'chat', caseId: 'aortic', messages: [{ role: 'user', content }] }), env);
    assert.equal((await result.json()).scene, 'b12-deficiency-anemia', content);
  }
  for (const content of ['B1 eksikliği', 'B2 vitamini eksikliği', 'B11 deficiency', 'B21 deficiency', 'D12 eksikliği', 'Type 1 diabetes']) {
    assert.deepEqual(findDiseaseMentions(content), [], content);
    assert.equal(findNamedCase(content), undefined, content);
  }
});

test('iki kelimesinde yazım farkı olan vaka soruları atlas modeline bağlanır', async () => {
  for (const content of [
    'multiple scleroz nedir', 'multiple sclerozu açıkla', 'multpil sckleroz',
  ]) {
    assert.deepEqual(findDiseaseMentions(content).map(entry => entry.id), ['multiple-sclerosis'], content);
    const result = await worker.fetch(request({ kind: 'chat', caseId: 'aortic', messages: [{ role: 'user', content }] }), env);
    assert.equal((await result.json()).scene, 'multiple-sclerosis', content);
  }
  assert.equal(findNamedCase('multiple scleroz')?.id, 'multiple-sclerosis');
});

test('genel yapı sorusu ve birden fazla hastalık sorusu kendiliğinden tek bir model seçmez', async () => {
  assert.deepEqual(findDiseaseMentions('Vezikoüreteral reflü nedir?').map(entry => entry.id), ['vesicoureteral-reflux']);
  for (const content of ['Substantia nigra ne işe yarar?', 'Astım ile anfizem aynı mı?', 'Astım ile KOAH aynı mı?', 'Astım ile multiple scleroz aynı mı?']) {
    const answer = await worker.fetch(request({ kind: 'chat', messages: [{ role: 'user', content }] }), env);
    assert.equal((await answer.json()).scene, undefined, content);
  }
});
