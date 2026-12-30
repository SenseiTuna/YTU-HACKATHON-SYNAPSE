import type { Study, XYZ } from './types.ts';

const mm = (x:number,y:number,z:number):XYZ => [x/1000,y/1000,z/1000];
const ids = (...numbers:number[]) => numbers.map(n => 'HRAF0'+n);

// Sampled from HRAF0608 transverse sections. The distal end meets the left
// ureteric orifice (0614). The proximal bend enters the left pelvis (0607).
const ascending:XYZ[] = [
  [9,799,-52.8],[13,801,-56],[15.19,802.5,-58.45],[17.39,803,-59.71],
  [24.3,807,-65.68],[33.38,812,-74.04],[41.39,817,-82.58],
  [47.63,822,-88.93],[51.45,827,-92.29],[54.27,835,-93.96],
  [54.66,844,-93.36],[53.64,854,-90.75],[49.85,868,-85.16],
  [46.81,880,-80.17],[41.75,892,-74.11],[36.88,908,-66.39],
  [35.22,916,-63.52],[34.75,924,-62.37],[34.7,932,-62.84],
  [34.64,944,-64.93],[34.57,956,-67.56],[35.12,964,-68.39],
  [36.63,976,-69.28],[38.15,984,-70.17],[41.11,992,-71.81],
  [46.41,1000,-75.11],[53.78,1008,-81.87],[58.64,1012,-85.34],
  [64.69,1016,-89.2],[66.94,1019,-90.74],[67.2,1021,-91.3],
  [69.8,1023,-94.1],[70.69,1027,-95.27],[70.25,1029,-95.97],
];
const route = ascending.map(p => mm(...p));

const upperTract:Study['groups'] = [
  {ids:ids(607), tissue:'duct', opacity:.68, name:['Sol böbrek havuzcuğu','Left renal pelvis']},
  {ids:ids(603,604,605,606), tissue:'duct', name:['Sol büyük kaliksler','Left major calyces']},
  {ids:ids(593,594,595,596,597,598,599,600,601,602), tissue:'duct', name:['Sol küçük kaliksler','Left minor calyces']},
  {ids:ids(553), tissue:'kidney', opacity:.26, name:['Sol böbrek korteksi','Left renal cortex']},
  {ids:ids(608), tissue:'duct', opacity:.52, name:['Sol üreter','Left ureter']},
  {ids:ids(614), tissue:'mucosa', opacity:.5, name:['Sol üreter ağzı','Left ureteric orifice']},
  {ids:ids(609,611), tissue:'organ', opacity:.18, name:['Mesane kubbesi ve tabanı','Bladder dome and base']},
];

export const variants:Record<string,Study> = {
  'uti-kidney':{
    body:'female', kind:'location', groups:upperTract, focus:0, eye:[-.46,.08,1],
    effects:[
      {group:0,color:'#cc4634',strength:.9},
      {group:1,color:'#ce6540',strength:.82},
      {group:2,color:'#d17251',strength:.8},
      {group:3,color:'#bb352e',strength:.54},
    ],
    paths:[{points:route,color:'#d36644',radius:.00066,flow:true,active:'case'}],
    note:[
      'Piyelonefritte enfeksiyon mesaneden üreter boyunca böbrek havuzcuğuna ve böbrek dokusuna yayılabilir. Hareketli işaretler enfeksiyonun olası yayılımını gösterir. İdrar akımını göstermez.',
      'In pyelonephritis, infection can spread from the bladder up the ureter to the renal pelvis and kidney tissue. The moving markers trace a possible route of infection. They do not represent urine flow.',
    ],
    source:'https://www.niddk.nih.gov/health-information/urologic-diseases/kidney-infection-pyelonephritis/definition-facts',
  },
  'vesicoureteral-reflux-upper':{
    body:'female', kind:'function', groups:upperTract, focus:0, eye:[-.46,.08,1],
    effects:[{group:0,color:'#e48243',strength:.88},{group:4,color:'#cd7244',strength:.56}],
    paths:[
      {points:[...route].reverse(),color:'#f5d47a',radius:.00068,flow:true,active:'normal'},
      {points:route,color:'#f28646',radius:.00068,flow:true,active:'case'},
    ],
    note:[
      'Normalde idrar böbrekten mesaneye iner. Bu örnekte idrarın bir kısmı sol üreter boyunca böbrek havuzcuğuna geri kaçıyor. Akış yönü reflünün derecesini göstermez.',
      'Urine normally drains from the kidney to the bladder. In this example, some urine flows back up the left ureter into the renal pelvis. Flow direction alone does not establish the reflux grade.',
    ],
    source:'https://www.niddk.nih.gov/health-information/urologic-diseases/hydronephrosis-newborns/vesicoureteral-reflux',
  },
  'radiculopathy-cervical':{
    body:'female', kind:'change', focus:0, eye:[.84,.29,-1],
    groups:[
      {ids:ids(859), tissue:'cartilage', opacity:.83, name:['C5–C6 diski','C5–C6 disc']},
      {ids:ids(865), tissue:'organ', name:['Disk çekirdeği','Nucleus pulposus']},
      {ids:ids(847), tissue:'bone', opacity:.23, name:['C5 omuru','C5 vertebra']},
      {ids:ids(848), tissue:'bone', opacity:.23, name:['C6 omuru','C6 vertebra']},
    ],
    // The local C5–C6 disc centre lies ~5 mm to the right of x=0.
    // Move only its left posterolateral margin toward the foramen.
    effects:[
      {group:0,center:mm(1,1421.6,-78.7),radius:mm(5.8,4.9,6.3),
        shift:mm(1.9,.9,-2.7),color:'#c3533d',strength:.96},
      {group:1,center:mm(0,1419.5,-75.8),radius:mm(5.8,4.9,6.3),
        shift:mm(1.45,.75,-2.4),color:'#d36947',strength:.86},
    ],
    note:[
      'C5–C6 diskinin sol arka yanındaki çıkıntı, omurlar arası delikten çıkan C6 sinir kökünü etkileyebilir. Bu görünümde disk ve komşu omurlar gösteriliyor. Sinir kökü modellenmedi.',
      'A left posterolateral C5–C6 disc protrusion can affect the C6 nerve root as it exits through the intervertebral foramen. This view shows the disc and adjacent vertebrae. The root is not modelled.',
    ],
    source:'https://www.aafp.org/pubs/afp/issues/2016/0501/p746.html',
  },
};
