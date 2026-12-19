// The reference shows normal macroscopic anatomy, never a claimed lesion site.
// Use an existing source mesh for a structure, or the whole region where the
// disease is diffuse. Do not substitute a different site (e.g. thoracic for AAA).
export type CaseReference = { region:string; mesh?:string };
const heart = (mesh:string):CaseReference => ({region:'heart',mesh});
const kidney = (mesh?:string):CaseReference => ({region:'kidney',mesh});
const abdomen = (mesh:string):CaseReference => ({region:'abdomen',mesh});
export const caseReferences:Partial<Record<string, CaseReference>> = {
  aortic:heart('HRAF0625'), mitral:heart('HRAF0627'),
  coronary:heart('HRAF0717'), infarction:heart('HRAF0717'),
  failure:heart('HRAF0617'), arrhythmia:heart('HRAF0616'), congenital:heart('HRAF0615'),
  hypertension:{region:'aorta'}, atherosclerosis:{region:'aorta'},
  pneumonia:{region:'lungs',mesh:'HRAF0753'},
  asthma:{region:'lungs'}, emphysema:{region:'lungs'}, pneumothorax:{region:'lungs'},
  'pulmonary-embolism':{region:'aorta',mesh:'FJ3019'},
  gerd:abdomen('FJ2564'), 'gastritis-ulcer':abdomen('FJ2564'),
  gallstones:abdomen('FJ2817'), 'fatty-liver':abdomen('FJ1858'),
  'kidney-stone':kidney('HRAF0591'), 'chronic-kidney-disease':kidney('HRAF0556'),
  'polycystic-kidney':kidney(), 'vesicoureteral-reflux':kidney('HRAF0591'),
};
