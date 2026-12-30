import assert from 'node:assert/strict';
import test from 'node:test';
import { findContextCase, findDiseaseMentions, findNamedCase } from '../src/v2/caseMatching.ts';

function checkQuery(text: string, expected?: string) {
  assert.deepEqual(findDiseaseMentions(text).map(m => m.id), expected ? [expected] : [], text);
  assert.equal(findContextCase(text), expected, text);
}

test('ocular pressure and other glaucoma diagnoses do not select systemic hypertension or primary open-angle glaucoma', () => {
  for (const term of [
    'göz hipertansiyonu', 'oküler hipertansiyon', 'göz içi hipertansiyonu', 'göziçi hipertansiyon',
    'gözümde yüksek tansiyon', 'gözdeki yüksek tansiyon', 'göz tansiyonu', 'yüksek göz içi basıncı',
    'ocular hypertension', 'intraocular hypertension', 'hypertension of the eye', 'high blood pressure in the eye',
    'açı kapanması glokomu', 'kapalı açılı glokom', 'dar açılı glokom', 'angle-closure glaucoma',
    'acute closed-angle glaucoma', 'narrow-angle glaucoma', 'PACG', 'secondary open-angle glaucoma',
    'sekonder açık açılı glokom', 'ikincil açık açılı glokom',
  ]) {
    assert.equal(findNamedCase(term), undefined, term);
    checkQuery(term);
    checkQuery(term + ' modelini göster');
  }
  checkQuery('Göz hipertansiyonunu açıkla');
  checkQuery('What is ocular hypertensoin?');
});

test('primary open-angle glaucoma and systemic hypertension retain their own bilingual routes', () => {
  for (const term of ['primer açık açılı glokom', 'açık açılı glokom', 'PAAG', 'primary open-angle glaucoma', 'POAG']) {
    assert.equal(findNamedCase(term)?.id, 'open-angle-glaucoma', term);
    checkQuery(term + ' nedir?', 'open-angle-glaucoma');
  }
  for (const term of ['hipertansiyon', 'yüksek tansiyon', 'hypertension', 'high blood pressure']) {
    assert.equal(findNamedCase(term)?.id, 'hypertension', term);
    checkQuery(term + ' modelini göster', 'hypertension');
  }
  checkQuery('Hipertansiyon gözleri nasıl etkiler?', 'hypertension');
  checkQuery('How does systemic hypertension affect the eyes?', 'hypertension');
});

test('qualifiers protect just the relevant mention in a mixed question', () => {
  checkQuery('Göz hipertansiyonu ve astım', 'asthma');
  checkQuery('Ocular hypertension and primary open-angle glaucoma', 'open-angle-glaucoma');
  checkQuery('Göz hipertansiyonu ile hipertansiyon arasındaki fark nedir?', 'hypertension');
  checkQuery('Ocular hypertension versus high blood pressure', 'hypertension');
  checkQuery('What is the difference between angle-closure glaucoma and open-angle glaucoma?', 'open-angle-glaucoma');
  assert.deepEqual(findDiseaseMentions('POAG ve hipertansiyon').map(m => m.id).sort(),
    ['hypertension', 'open-angle-glaucoma']);
});
