import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cases, correctAnswer, getMechanismSource, getValveStates, lessonRequest } from '../src/atlas/data.ts';

test('six case and phase combinations have correct flow paths', () => {
  for (const item of cases) {
    assert.deepEqual(item.flows.filling, ['atrium-to-ventricle']);
    assert.deepEqual(item.flows.pumping, item.id === 'mitral' ? ['ventricle-to-aorta', 'ventricle-to-atrium'] : ['ventricle-to-aorta']);
    assert.equal(correctAnswer(item, 'filling'), 'fill');
    assert.equal(correctAnswer(item, 'pumping'), item.id === 'mitral' ? 'both' : 'forward');
  }
});
test('lesson request contains only the intended teaching context', () => {
  const request = lessonRequest(cases[1], 'pumping', 'Soru');
  assert.deepEqual(Object.keys(request), ['vaka', 'evre', 'yapı', 'soru', 'kaynaklıDersÖzeti']);
  assert.match(request.kaynaklıDersÖzeti.kaynak.url, /heart\.org/);
});

test('valves stay neutral before each prediction and show their case-specific mechanics after it', () => {
  for (const item of cases) {
    for (const phase of ['filling', 'pumping'] as const) {
      assert.deepEqual(getValveStates(item, phase, false), { mitral: 'neutral', aortic: 'neutral' });
    }
    assert.deepEqual(getValveStates(item, 'filling', true), { mitral: 'open', aortic: 'closed' });
  }

  assert.deepEqual(getValveStates(cases[0], 'pumping', true), { mitral: 'closed', aortic: 'open' });
  assert.deepEqual(getValveStates(cases[1], 'pumping', true), { mitral: 'closed', aortic: 'narrow' });
  assert.deepEqual(getValveStates(cases[2], 'pumping', true), { mitral: 'leak', aortic: 'open' });
});

test('the prepared explanations cover pressure or mechanics beyond the quiz feedback and include a source', () => {
  const summaries = new Set<string>();

  for (const item of cases) {
    for (const phase of ['filling', 'pumping'] as const) {
      const explanation = item.mechanisms[phase];
      const request = lessonRequest(item, phase, 'Soru');
      assert.notEqual(explanation, item.lessons[phase]);
      assert.equal(request.kaynaklıDersÖzeti.metin, explanation);
      assert.equal(request.kaynaklıDersÖzeti.kaynak.url, getMechanismSource(item, phase).url);
      summaries.add(explanation);
    }
  }

  assert.equal(summaries.size, 6);
});
