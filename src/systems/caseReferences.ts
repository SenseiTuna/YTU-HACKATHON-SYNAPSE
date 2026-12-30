import type { OrganId } from '../v2/organCatalog.ts';

// The reference shows normal macroscopic anatomy, never a claimed lesion site.
// Use an existing source mesh for a structure, or the whole region where the
// disease is diffuse. Do not substitute a different site (e.g. thoracic for AAA).
export type CaseReference = { region:string; mesh?:string };
// Both upper-tract models follow the patient's left ureter into this pelvis.
export const leftRenalPelvis:CaseReference = {region:'urinary',mesh:'HRAF0607'};
const heart = (mesh:string):CaseReference => ({region:'heart',mesh});
const kidney = (mesh?:string):CaseReference => ({region:'kidney',mesh});
const abdomen = (mesh:string):CaseReference => ({region:'abdomen',mesh});
export const organReferences:Partial<Record<OrganId,CaseReference>>={
  heart:{region:'heart'}, lungs:{region:'lungs'}, airways:{region:'airways-male'},
  pharynx:{region:'pharynx-male'},
  vessels:{region:'aorta'}, kidneys:{region:'kidney'}, brain:{region:'brain-female'},
  stomach:abdomen('FJ2564'), liver:{region:'liver-female'}, gallbladder:{region:'liver-female',mesh:'HRAF0527'},
  intestines:{region:'bowel-female'}, bladder:{region:'urinary',mesh:'HRAF0609'}, ureters:{region:'urinary'},
  knee:{region:'knee'}, elbow:{region:'elbow'}, shoulder:{region:'shoulder'}, eyes:{region:'eye-female'},
  uterus:{region:'pelvis-female',mesh:'HRAF0435'}, ovaries:{region:'pelvis-female'},
  prostate:{region:'pelvis-male',mesh:'FJ3139'}, testes:{region:'pelvis-male'},
};
export function atlasReference(systemId?:string,organ?:OrganId,condition?:string) {
  if (condition) return caseReferences[condition];
  if (organ) return organReferences[organ];
  if (systemId==='male-reproductive') return {region:'pelvis-male'};
  if (systemId==='female-reproductive') return {region:'pelvis-female'};
}
export const caseReferences:Partial<Record<string, CaseReference>> = {
  aortic:heart('HRAF0625'), mitral:heart('HRAF0627'),
  coronary:{region:'coronary-male',mesh:'FJ2631'}, infarction:{region:'coronary-male',mesh:'FJ2631'},
  failure:heart('HRAF0617'), arrhythmia:heart('HRAF0616'), congenital:heart('HRAF0615'),
  hypertension:{region:'aorta'},
  pneumonia:{region:'lungs',mesh:'HRAF0753'},
  asthma:{region:'lungs'}, emphysema:{region:'lungs'}, pneumothorax:{region:'lungs'},
  'pulmonary-embolism':{region:'aorta',mesh:'FJ3019'},
  gerd:abdomen('FJ2564'), 'gastritis-ulcer':abdomen('FJ2564'),
  gallstones:{region:'liver-female',mesh:'HRAF0527'}, 'fatty-liver':abdomen('FJ1858'),
  'kidney-stone':kidney('HRAF0591'), 'chronic-kidney-disease':{region:'urinary',mesh:'HRAF0553'},
  'polycystic-kidney':kidney(), 'vesicoureteral-reflux':{region:'urinary',mesh:'HRAF0614'},
  uti:{region:'urinary'}, ibs:{region:'bowel-female'}, 'bowel-obstruction':{region:'bowel-female'},
  'multiple-sclerosis':{region:'brain-female'}, parkinson:{region:'deep-nuclei'},
  'knee-osteoarthritis':{region:'knee',mesh:'HRAF0914'},
  'type-2-diabetes':abdomen('FJ1895'), 'primary-hypercholesterolemia':abdomen('FJ1858'),
  'orthostatic-hypotension':heart('HRAF0715'),
  'common-cold':{region:'airways-male',mesh:'FJ3263'},
  'obstructive-sleep-apnea':{region:'pharynx-male'},
  'rotator-cuff-tear':{region:'shoulder',mesh:'FJ1506'}, 'lateral-elbow-tendinopathy':{region:'elbow'},
  'axial-myopia':{region:'eye-female'}, 'age-related-cataract':{region:'eye-female',mesh:'HRAF0033'},
  'acute-bronchitis':{region:'airways-male'}, 'acute-appendicitis':{region:'bowel-female',mesh:'HRAF0520'},
  'stress-urinary-incontinence':{region:'urinary',mesh:'HRAF0610'},
  'migraine-with-aura':{region:'brain-female',mesh:'HRAF0292'},
  'acute-kidney-injury':kidney(), 'slow-transit-constipation':{region:'bowel-female'},
  'colorectal-adenocarcinoma':{region:'bowel-female'}, 'bicuspid-aortic-valve':heart('HRAF0625'),
  'primary-dysmenorrhea':{region:'pelvis-female',mesh:'HRAF0435'},
  endometriosis:{region:'pelvis-female'}, 'polycystic-ovary-syndrome':{region:'pelvis-female'},
  'benign-prostatic-hyperplasia':{region:'pelvis-male',mesh:'FJ3139'},
};
