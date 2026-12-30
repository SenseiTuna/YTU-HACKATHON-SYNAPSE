import assert from 'node:assert/strict';
import test from 'node:test';
import { findContextCase, findDiseaseMentions, findNamedCase } from '../src/v2/caseMatching.ts';

const diagnoses = (query: string) => findDiseaseMentions(query).map(match => match.id);

test('a different syndrome or ligament is not a spelling correction', () => {
  for (const term of [
    'aortic rupture', 'aortic regurgitation', 'aortic',
    'nefritik sendrom', 'nephritic syndrome', 'nefritik sendromun', 'nephritic syndrom',
    'PCL tear', 'MCL tear', 'LCL tear', 'PCL rupture', 'AÇB yırtığı', 'arka çapraz bağ yırtığı',
    'posterior cruciate ligament tear', 'chronic pancreatitis', 'kronik pankreatit',
  ]) {
    assert.equal(findNamedCase(term), undefined, term);
    assert.equal(findContextCase(term + ' modelini aç'), undefined, term);
    assert.deepEqual(diagnoses(term + ' nedir?'), [], term);
  }
});

test('true spelling errors still open the model and comparisons keep the correct mentions', () => {
  for (const [name, id] of [
    ['Nefrotik sendrm', 'nephrotic-syndrome'], ['ACL taer', 'acl-tear'],
    ['aortic disection', 'aortic-dissection'], ['aortic valve stenosis', 'aortic'],
    ['Aort disseksiyonu', 'aortic-dissection'], ['Hidrosefli', 'hydrocephalus'],
  ]) {
    assert.equal(findNamedCase(name)?.id, id, name);
    assert.deepEqual(diagnoses(name + ' nedir?'), [id], name);
  }
  assert.deepEqual(diagnoses('PCL tear and ACL tear'), ['acl-tear']);
  assert.deepEqual(diagnoses('Nefritik sendrom ile nefrotik sendrom farkı'), ['nephrotic-syndrome']);
  assert.deepEqual(diagnoses('Nefritik sendrom ve hidrosefali'), ['hydrocephalus']);
  assert.deepEqual(diagnoses('Plevral efüzyon ve akciğer ödemi').sort(), ['pleural-effusion', 'pulmonary-edema']);
});
