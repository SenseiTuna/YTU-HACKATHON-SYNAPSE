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

test('case qualifiers identify a different mechanism without masking other cases', () => {
  for (const query of [
    'chronic subdural hematoma', 'kronik subdural hematom', 'subacute subdural haematoma', 'epidural hematom',
    'arka omuz çıkığı', 'posterior shoulder dislocation', 'posterior omuz çıkığı',
    'non-infective endocarditis', 'nonbacterial thrombotic endocarditis', 'enfektif olmayan endokardit',
  ]) {
    assert.equal(findNamedCase(query), undefined, query);
    assert.equal(findContextCase(query + ' modelini aç'), undefined, query);
    assert.deepEqual(diagnoses(query + ' nedir?'), [], query);
  }
  assert.deepEqual(diagnoses('Kronik subdural hematom ve akut subdural hematom'), ['subdural-hematoma']);
  assert.deepEqual(diagnoses('Arka omuz çıkığı ile ön omuz çıkığının farkı'), ['anterior-shoulder-dislocation']);
  assert.deepEqual(diagnoses('Non-infective endocarditis and bronchiectasis'), ['bronchiectasis']);
});

test('M67–M72 distinguish the illustrated mechanism from other subtypes', () => {
  for (const term of [
    'non-obstructive hypertrophic cardiomyopathy', 'obstrüktif olmayan hipertrofik kardiyomiyopati',
    'geniz eti iltihabı', 'geniz akıntısı', 'kulak zarı iltihabı',
    'direct inguinal hernia', 'direkt kasık fıtığı', 'femoral hernia',
    'kronik glomerülonefrit', 'chronic glomerulonephritis', 'rapidly progressive glomerulonephritis',
    'guttate psoriasis', 'püstüler psoriasis', 'sedef romatizması', 'psoriatic arthritis',
  ]) {
    assert.equal(findNamedCase(term), undefined, term);
    assert.equal(findContextCase(term + ' modelini aç'), undefined, term);
    assert.deepEqual(diagnoses(term + ' nedir?'), [], term);
  }
  assert.deepEqual(diagnoses('Direct inguinal hernia vs indirect inguinal hernia'), ['inguinal-hernia']);
  assert.deepEqual(diagnoses('Kronik glomerülonefrit ve nefrotik sendrom'), ['nephrotic-syndrome']);
  assert.deepEqual(diagnoses('Sedef romatizması ve plak tipi sedef farkı'), ['plaque-psoriasis']);
  assert.deepEqual(diagnoses('PSGN ve nefrotik sendrom').sort(), ['acute-glomerulonephritis', 'nephrotic-syndrome']);
});

test('M73–M78 distinguish similar diseases and ambiguous names in both languages', () => {
  for (const term of [
    'mitral valve', 'congenital glaucoma', 'nasal septal defect', 'septum perforasyonu',
    'acquired nasolacrimal duct obstruction', 'edinsel gözyaşı kanalı tıkanıklığı',
    'adult pyloric stenosis', 'erişkinde pilor darlığı', 'pylorospasm',
    'UVJ obstruction', 'UVJ darlığı', 'ÜVB darlığı', 'hidronefroz',
    'yalancı gut', 'psödo gut', 'pseudogout', 'gut microbiome', 'gut health', 'septik artrit',
  ]) {
    assert.equal(findNamedCase(term), undefined, term);
    assert.equal(findContextCase(term + ' modelini aç'), undefined, term);
    assert.deepEqual(diagnoses(term + ' nedir?'), [], term);
  }
  assert.deepEqual(diagnoses('Mitral darlığı ve mitral yetmezliği').sort(), ['mitral', 'mitral-stenosis']);
  assert.deepEqual(diagnoses('Aortic stenosis vs mitral stenosis').sort(), ['aortic', 'mitral-stenosis']);
  assert.deepEqual(diagnoses('What causes congenital nasolacrimal duct obstruction?'), ['nasolacrimal-duct-obstruction']);
  assert.deepEqual(diagnoses('UPJ obstruction vs UVJ obstruction'), ['upj-obstruction']);
  assert.deepEqual(diagnoses('Üriner reflü ve ÜPB darlığı').sort(), ['upj-obstruction', 'vesicoureteral-reflux']);
  assert.deepEqual(diagnoses('Gut ile yalancı gut farkı'), ['gout']);
  assert.deepEqual(diagnoses('MS nedir?'), ['multiple-sclerosis']);
});

test('true spelling errors still open the model and comparisons keep the correct mentions', () => {
  for (const [name, id] of [
    ['mitral stenossis', 'mitral-stenosis'], ['nazal septum deviyasyonu', 'deviated-nasal-septum'],
    ['nasolacrimal duct obstructon', 'nasolacrimal-duct-obstruction'], ['pilor stenou', 'hypertrophic-pyloric-stenosis'],
    ['UPJ obstructon', 'upj-obstruction'], ['Gouty arthrits', 'gout'],
    ['HOCM', 'hypertrophic-cardiomyopathy'], ['geniz eti büyümes', 'adenoid-hypertrophy'],
    ['perforated eardum', 'tympanic-membrane-perforation'], ['kasık fıtığ', 'inguinal-hernia'],
    ['glomerulonephrits', 'acute-glomerulonephritis'], ['psorasis', 'plaque-psoriasis'],
    ['Bronşiektazi', 'bronchiectasis'], ['infective endocardtis', 'infective-endocarditis'],
    ['Dış gebeliği', 'ectopic-pregnancy'], ['intussuscepton', 'intussusception'],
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
