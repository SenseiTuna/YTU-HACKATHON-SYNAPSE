import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { expansionCases } from '../src/v2/expansionCases.ts';
import { caseSystem, organCases, organs, visibleOrganIds } from '../src/v2/organCatalog.ts';
import { atlasSystems } from '../src/v2/organSystems.ts';
import { clinicalProfiles } from '../src/v2/clinicalProfiles.ts';
import { findCaseScene } from '../src/v2/scenePresets.ts';
import { findDiseaseMentions } from '../src/v2/caseMatching.ts';
import { findAtlasKnowledge } from '../src/v2/atlasKnowledge.ts';

const root = new URL('../', import.meta.url);
const english = JSON.parse(readFileSync(new URL('localization/en.json', root), 'utf8'));
const queue = readFileSync(new URL('ATLAS-KAPSAMI/URETIM-SIRASI.txt', root), 'utf8').trim().split(/\r?\n/);

test('each production prompt has a unique atlas route, anatomical target and bilingual clinical reading', () => {
  assert.equal(new Set(queue).size, queue.length);
  assert.equal(queue.length, 78);
  assert.deepEqual(expansionCases.map(entry => entry.name), queue);
  assert.equal(new Set(organCases.map(entry => entry.id)).size, organCases.length);
  assert.equal(new Set(organs.map(organ => organ.id)).size, organs.length);
  for (const entry of expansionCases) {
    const scene = findCaseScene(entry.id);
    assert.equal(scene?.route, '#atlas/organ/' + entry.organs[0] + '/' + entry.id);
    assert(entry.structures.length >= 2, entry.id);
    assert(entry.organs.every(id => organs.some(organ => organ.id === id)), entry.id);
    assert(atlasSystems.some(system => system.name === entry.system), entry.id);
    assert(entry.aliases?.[0] && findDiseaseMentions(entry.aliases[0]).some(match => match.id === entry.id), entry.id);
    const { sources, ...fields } = clinicalProfiles[entry.id];
    for (const key of ['causes', 'mechanism', 'presentation', 'diagnosis', 'complications'] as const) {
      assert(fields[key]?.trim().length > 35 && english[fields[key]]?.trim().length > 35, entry.id + ' / ' + key);
    }
    assert(sources.length > 0 && sources.every(([label, href]) => english[label] && new URL(href).protocol === 'https:'), entry.id);
  }
  for (const entry of organCases.filter(entry => !expansionCases.includes(entry))) {
    assert([entry.id + '.html', 'models/' + entry.id + '/index.html'].some(path => existsSync(new URL(path, root))), entry.id);
  }
});

test('clinical fields reuse the right anatomy and alternative tissue layers appear on selection', () => {
  for (const system of atlasSystems) {
    assert(organCases.some(entry => caseSystem(entry) === system.name), system.name);
    assert(visibleOrganIds(system.name).length > 0, system.name);
  }
  assert(visibleOrganIds('Sindirim').includes('pancreas'));
  assert(visibleOrganIds('Endokrin ve metabolizma').includes('pancreas'));
  assert(visibleOrganIds('Gebelik ve yenidoğan').includes('uterus'));
  assert(visibleOrganIds('İskelet ve eklemler').includes('shoulder'));
  assert(visibleOrganIds('Onkoloji').includes('breast'));
  assert(visibleOrganIds('Gebelik ve yenidoğan').includes('placenta'));
  assert(visibleOrganIds('').includes('heart'));
  assert(!visibleOrganIds('').includes('breast'));
  assert(visibleOrganIds('', 'breast').includes('breast'));
  for (const query of ['Fallop tüpü', 'Tuba uterina', 'Fallopian tube', 'uterine tubes']) {
    assert.equal(findAtlasKnowledge(query).organs[0]?.id, 'uterus', query);
  }
  assert.equal(findAtlasKnowledge('glenoid labrum').organs[0]?.id, 'shoulder');
  for (const [query, target] of [
    ['left ventricular outflow tract', 'heart'], ['geniz eti', 'pharynx'], ['eardrum', 'ears'],
    ['mitral komissürler', 'heart'], ['nasal septum', 'nose'], ['ductus nasolacrimalis', 'eyes'],
    ['pilor kanalı', 'stomach'], ['ureteropelvic junction', 'kidneys'], ['articulatio genus', 'knee'],
    ['ince bağırsak', 'intestines'], ['Bowman boşluğu', 'kidneys'], ['rete ridges', 'skin'],
  ]) {
    assert.equal(findAtlasKnowledge(query).organs[0]?.id, target, query);
  }
  assert(findAtlasKnowledge('What does bone marrow do?').organs.some(organ => organ.id === 'bone-marrow' && organ.source.url.includes('openstax')));
});

test('native models are discoverable from Turkish and English disease names', () => {
  const expected: Record<string,string[]> = {
    'pulmonary-edema': ['Akciğer ödemi nasıl gelişir?', 'cardiogenic pulmonary edema'],
    'acute-urticaria': ['Kurdeşen nedir?', 'hives'],
    'cardiac-tamponade': ['Kalp tamponadı nedir?', 'Cardiac tamponade'],
    'acute-bronchiolitis': ['Bronşiolit nasıl gelişir?', 'Bronchiolitis'],
    'open-angle-glaucoma': ['Açık açılı glokom', 'Primary open-angle glaucoma'],
    'liver-cirrhosis': ['Siroz', 'Liver cirrhosis'],
    'testicular-torsion': ['Testis torsiyonu', 'Testicular torsion'],
    'rheumatoid-arthritis': ['Romatoid artrit', 'Rheumatoid arthritis'],
    'aortic-dissection': ['Aort diseksiyonu nedir?', 'Aortic dissection'],
    'pleural-effusion': ['Plevral efüzyon nasıl gelişir?', 'Pleural effusion'],
    'hydrocephalus': ['Hidrosefali', 'Hydrocephalus'],
    'acute-pancreatitis': ['Akut pankreatit', 'Acute pancreatitis'],
    'nephrotic-syndrome': ['Nefrotik sendrom', 'Nephrotic syndrome'],
    'acl-tear': ['Ön çapraz bağ yırtığı', 'ACL tear'],
    'infective-endocarditis': ['Enfektif endokardit', 'Infective endocarditis'],
    'bronchiectasis': ['Bronşektazi nedir?', 'Bronchiectasis'],
    'subdural-hematoma': ['Akut subdural hematom', 'Acute subdural haematoma'],
    'intussusception': ['Bağırsakların iç içe geçmesi', 'Intussusception'],
    'ectopic-pregnancy': ['Dış gebelik', 'Ectopic pregnancy'],
    'anterior-shoulder-dislocation': ['Ön omuz çıkığı', 'Anterior shoulder dislocation'],
    'hypertrophic-cardiomyopathy': ['Hipertrofik kardiyomiyopati', 'Hypertrophic cardiomyopathy'],
    'adenoid-hypertrophy': ['Geniz eti büyümesi', 'Adenoid hypertrophy'],
    'tympanic-membrane-perforation': ['Kulak zarı delinmesi', 'Tympanic membrane perforation'],
    'inguinal-hernia': ['Kasık fıtığı', 'Inguinal hernia'],
    'acute-glomerulonephritis': ['Akut glomerülonefrit', 'Acute glomerulonephritis'],
    'plaque-psoriasis': ['Sedef hastalığı', 'Plaque psoriasis'],
    'mitral-stenosis': ['Mitral kapak darlığı', 'Mitral stenosis'],
    'deviated-nasal-septum': ['Burun kemiği eğriliği', 'Deviated nasal septum'],
    'nasolacrimal-duct-obstruction': ['Gözyaşı kanalı tıkanıklığı', 'Congenital nasolacrimal duct obstruction'],
    'hypertrophic-pyloric-stenosis': ['Pilor stenozu', 'Infantile hypertrophic pyloric stenosis'],
    'upj-obstruction': ['ÜPB darlığı', 'Ureteropelvic junction obstruction'],
    'gout': ['Gut hastalığı', 'Gouty arthritis'],
  };
  assert.deepEqual(organCases.filter(entry => entry.nativeModel).map(entry => entry.id).sort(), Object.keys(expected).sort());
  for (const [id, questions] of Object.entries(expected)) {
    const entry = organCases.find(item => item.id === id);
    assert.ok(entry?.nativeModel, id);
    for (const question of questions) {
      assert.equal(findDiseaseMentions(question)[0]?.id, id);
    }
    assert.ok(entry.anatomyNote && english[entry.anatomyNote], id);
    for (const term of entry.structures) assert.ok(english[term], term);
  }
});
