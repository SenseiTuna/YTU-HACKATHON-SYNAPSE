import { CatmullRomCurve3, SphereGeometry, TubeGeometry, Vector3, type BufferGeometry } from 'three';
import type { Point } from '../anatomy/geometry';
import type { OrganId } from './organCatalog';

// The two secretory ducts meet just before the major papilla in this common variant.
export const ampulla: Point = [-.298,-.98,.014];
export const laryngealInlet: Point = [0,2.31,-.044];
export const pharyngoesophagealJunction: Point = [0,2.12,-.116];

export function nasopharynx(side: number): Point {
  return [side*.049,2.684,.035];
}

// Patient's left is +X and anterior is +Z, matching the body model.
export function addExpansionGeometry(add: (id: OrganId, geometry: BufferGeometry, detail?: boolean) => void) {
  const oval = (id: OrganId, center: Point, radii: Point, detail = false) => {
    const g = new SphereGeometry(1, 20, 14);
    g.scale(...radii); g.translate(...center); add(id, g, detail);
  };
  const path = (id: OrganId, points: Point[], radius: number, detail = false) => {
    add(id, new TubeGeometry(new CatmullRomCurve3(points.map(p => new Vector3(...p))), Math.max(8, points.length * 5), radius, 8, false), detail);
  };
  // Pancreas: broad head at the duodenal curve, tapering toward the patient's left.
  path('pancreas', [[-.35,-.92,-.10],[-.25,-.88,-.10],[0,-.83,-.13],[.30,-.76,-.15],[.56,-.70,-.17]], .085);
  oval('pancreas',[-.31,-.94,-.10],[.13,.16,.10]);
  path('pancreas',[[.53,-.70,-.163],[.32,-.75,-.143],[0,-.83,-.122],[-.235,-.88,-.09],
    [-.281,-.941,-.061],ampulla],.012,true);
  // Midline axial structures and branching vessel/lymphatic networks.
  for (let i=0;i<5;i++) {
    const y=-.72-i*.23;
    oval('lumbar-spine',[0,y,-.37],[.17,.105,.13]);
    path('lumbar-spine',[[-.16,y,-.38],[0,y,-.43],[.16,y,-.38]],.035,true);
  }
  path('vessels',[[0,1.0,-.20],[0,.15,-.27],[0,-.75,-.24],[0,-1.65,-.22],[0,-2.12,-.20]],.065);
  path('lymphatics',[[.10,1.35,-.23],[.08,.50,-.26],[.07,-.45,-.25],[.10,-1.40,-.23],[0,-2.05,-.20]],.025);
  for (const side of [-1,1]) {
    path('vessels',[[0,-2.05,-.20],[side*.30,-2.35,-.17],[side*.48,-3.0,-.12],[side*.43,-4.8,-.09],[side*.43,-6.55,.02]],.042);
    path('vessels',[[0,.90,-.18],[side*.65,1.20,-.13],[side*1.6,1.20,-.12],[side*2.9,1.20,-.08],[side*4.2,1.2,-.02]],.035);
    path('vessels',[[side*.08,.95,-.18],[side*.13,1.65,-.15],[side*.15,2.35,-.10],[side*.20,2.75,-.05]],.032);
    path('lymphatics',[[0,-1.8,-.22],[side*.32,-2.15,-.15],[side*.48,-2.45,-.10],[side*.48,-3.3,-.10],[side*.43,-4.7,-.08]],.018);
    path('lymphatics',[[.08,.95,-.22],[side*.45,1.18,-.18],[side*.9,1.23,-.12],[side*1.8,1.2,-.10],[side*3.25,1.2,-.05]],.018);
    for (const [x,y,z] of [[.32,-2.16,-.12],[.42,-2.26,-.10],[.65,1.15,-.10],[.13,2.05,-.08]] as Point[]) oval('lymphatics',[side*x,y,z],[.045,.065,.035],true);
    // The body loft places the knee around y=-5.1, elbow x=2.67 and wrist x=4.18.
    // Separate femoral condyles and tibial plateau leave a visible joint space.
    for (const dx of [-.075,.075]) {
      oval('knee',[side*(.44+dx),-4.99,.01],[.085,.14,.13]);
      oval('knee',[side*(.44+dx),-5.20,.005],[.085,.07,.12]);
      path('knee',[[side*(.44+dx-.06),-5.13,-.06],[side*(.44+dx),-5.13,.015],[side*(.44+dx+.06),-5.13,-.06]],.018,true);
    }
    oval('knee',[side*.44,-5.09,.16],[.11,.13,.045],true);
    oval('shoulder',[side*1.18,1.25,-.09],[.19,.20,.18]);
    oval('shoulder',[side*.99,1.32,-.10],[.17,.08,.14],true);
    path('shoulder',[[side*.95,1.42,-.06],[side*1.10,1.44,-.04],[side*1.22,1.38,-.02]],.027,true);
    oval('elbow',[side*2.67,1.25,-.11],[.16,.17,.15]);
    // Radial is superior in the T-pose. The pisiform lies on the palmar face of the triquetrum.
    for (const [x,y,z,rx,ry] of [
      [4.137,1.351,-.05,.045,.04],[4.14,1.28,-.076,.038,.035],
      [4.137,1.209,-.061,.036,.036],[4.141,1.204,-.006,.024,.023],
      [4.224,1.366,-.034,.04,.032],[4.219,1.311,-.066,.033,.025],
      [4.221,1.256,-.079,.046,.034],[4.226,1.19,-.046,.039,.035],
    ]) oval('wrist',[side*x,y,z],[rx,ry,.035]);
    // A retinaculum over the concave floor, with 4 deep, 4 superficial and 1 thumb flexor tendon.
    for (const x of [4.14,4.167,4.194,4.221]) {
      path('wrist',[[side*x,1.203,.005],[side*x,1.265,.036],[side*x,1.31,.035],[side*x,1.35,.001]],.014);
    }
    for (const [y,z] of [
      [1.235,-.029],[1.257,-.033],[1.279,-.033],[1.301,-.028],
      [1.237,-.008],[1.259,-.011],[1.281,-.011],[1.303,-.006],[1.324,-.016],
    ]) path('wrist',[[side*4.015,y,-.045],[side*4.135,y,z],[side*4.221,y,z],[side*4.333,y,.002]],.008,true);
    path('wrist',[[side*4.015,1.295,-.008],[side*4.13,1.295,.012],[side*4.222,1.296,.012],
      [side*4.36,1.30,.017]],.011,true);
    // In adults, active red marrow is concentrated in axial bones and proximal femur.
    oval('bone-marrow',[side*.45,-1.94,-.16],[.25,.28,.065]);
    oval('bone-marrow',[side*.43,-2.65,-.08],[.13,.18,.11]);
    oval('bone-marrow',[side*.35,-2.48,-.08],[.12,.10,.10]);
    oval('eyes',[side*.205,2.81,.29],[.105,.085,.095]);
    oval('eyes',[side*.205,2.81,.375],[.039,.039,.015],true);
    // Lens is posterior to the iris, along the anterior-posterior axis.
    oval('eyes',[side*.205,2.81,.344],[.034,.034,.018],true);
    oval('ears',[side*.45,2.78,-.01],[.075,.17,.065]);
    path('ears',[[side*.46,2.88,.045],[side*.50,2.82,.05],[side*.46,2.74,.05]],.014,true);
    // Auditory canal, tympanic membrane and ossicular chain in the middle ear.
    path('ears',[[side*.44,2.78,.00],[side*.35,2.78,-.01],[side*.29,2.78,-.02]],.018,true);
    oval('ears',[side*.29,2.78,-.02],[.012,.045,.04],true);
    path('ears',[[side*.28,2.79,-.02],[side*.25,2.81,-.025],[side*.225,2.79,-.03],[side*.20,2.80,-.03]],.009,true);
    // The pharyngotympanic tube descends medially and anteriorly from the middle ear.
    oval('ears',[side*.265,2.781,-.019],[.023,.035,.026]);
    path('ears',[[side*.266,2.772,-.012],[side*.21,2.745,.004],[side*.13,2.715,.022],nasopharynx(side)],.012,true);
    const ear = (x:number,y:number,z:number): Point => [side*x,y,z];
    oval('ears',ear(.20,2.8,-.035),[.023,.025,.026],true);
    // The anterior and posterior canals share a common crus. The lateral canal has its own ends.
    const common = ear(.173,2.837,-.071);
    path('ears',[common,ear(.185,2.819,-.054),ear(.19,2.812,-.045)],.008,true);
    path('ears',[ear(.21,2.813,-.025),ear(.23,2.85,-.027),ear(.222,2.889,-.042),
      ear(.19,2.892,-.066),common],.006,true);
    path('ears',[ear(.194,2.794,-.05),ear(.213,2.767,-.09),ear(.224,2.798,-.128),
      ear(.20,2.835,-.118),common],.006,true);
    path('ears',[ear(.214,2.807,-.032),ear(.253,2.817,-.063),ear(.245,2.812,-.105),
      ear(.207,2.807,-.097),ear(.203,2.799,-.054)],.006,true);
    const cochlea:Point[] = [ear(.19,2.795,-.016)];
    for(let i=0;i<=40;i++){
      const angle=i*Math.PI/8, radius=.036-.00072*i;
      cochlea.push(ear(.185+radius*Math.sin(angle),2.776-i*.0008,.019-radius*Math.cos(angle)));
    }
    path('ears',cochlea,.0065,true);
    // Female reproductive organs are independent targets for filtering by the host.
    oval('ovaries',[side*.31,-2.25,-.03],[.105,.07,.055]);
    // The infundibulum opens beside the ovary, rather than tunnelling into its cortex.
    const ostium:Point=[side*.401,-2.177,-.005];
    path('uterus',[[side*.113,-2.236,.02],[side*.192,-2.19,.01],[side*.275,-2.14,-.018],
      [side*.354,-2.13,-.023],ostium],.016,true);
    for (const spread of [-1,0,1]) path('uterus',[ostium,[side*(.408+.014*spread),-2.192,.008*spread],
      [side*(.399+.025*spread),-2.21,.015+.02*spread]],.006,true);
    oval('testes',[side*.105,-2.92,.15],[.075,.11,.07]);
    path('testes',[[side*.16,-3.00,.12],[side*.18,-2.91,.12],[side*.16,-2.82,.12],[side*.13,-2.73,.08]],.018,true);
    for (const offset of [-.018,0,.018]) path('testes',[[side*(.13+offset),-2.82,.08],[side*(.14-offset),-2.73,.05],[side*(.12+offset),-2.64,.02]],.008,true);
    oval('breast',[side*.48,.68,.27],[.29,.30,.18]);
    // Major muscle masses give the body a readable bilateral system at low mesh cost.
    oval('skeletal-muscle',[side*.55,.75,.16],[.36,.42,.15]);
    oval('skeletal-muscle',[side*1.62,1.20,0],[.38,.14,.13]);
    oval('skeletal-muscle',[side*.48,-3.48,.03],[.18,.70,.16]);
    oval('skeletal-muscle',[side*.43,-5.48,-.04],[.14,.55,.13]);
    oval('adipose',[side*.46,-1.25,.15],[.24,.66,.12]);
    oval('adipose',[side*.57,-2.65,.02],[.18,.33,.14]);
  }
  // Adult dentition without third molars. The two incisors, canine, two premolars
  // and two molars in each quadrant follow a U-shaped arch.
  const quadrant: Point[] = [[.032,.349,.031],[.093,.333,.029],[.144,.301,.031],
    [.185,.252,.032],[.209,.193,.033],[.221,.123,.04],[.227,.043,.04]];
  for (const y of [2.53,2.45]) for(const side of [-1,1]) for(const [x,z,r] of quadrant) {
    oval('teeth',[side*x,y,z],[r,.037,r]);
    oval('teeth',[side*x,y+(y>2.49 ? .052 : -.052),z],[r*.57,.049,r*.57],true);
  }
  oval('nose',[0,2.70,.43],[.075,.105,.10]);
  for(const side of [-1,1]){
    path('nose',[[side*.034,2.657,.425],[side*.04,2.71,.334],
      [side*.044,2.707,.195],nasopharynx(side)],.038);
  }
  path('pharynx',[[0,2.76,.02],[0,2.68,.021],[0,2.55,-.04],[0,2.31,-.096],pharyngoesophagealJunction],.085);
  for (const side of [-1,1]) oval('thyroid',[side*.095,2.09,.10],[.075,.15,.05]);
  path('thyroid',[[-.10,2.07,.11],[0,2.06,.13],[.10,2.07,.11]],.025);
  // A muscular sling surrounding the pelvic outlets.
  for(const side of [-1,1]) path('pelvic-floor',[[side*.34,-2.45,-.15],[side*.28,-2.62,.04],[side*.14,-2.73,.15],[0,-2.75,.12]],.065);
  oval('uterus',[0,-2.35,.015],[.16,.20,.08]);
  path('uterus',[[0,-2.45,.02],[0,-2.60,.02]],.055);
  oval('prostate',[0,-2.67,.12],[.12,.085,.10]);
  // Standalone schematic placental disc; no gravid uterus or gestational scale implied.
  oval('placenta',[0,-2.19,-.015],[.20,.095,.045]);
  // Skin is a sparse translucent envelope, avoiding a solid occluder over internal organs.
  oval('skin',[0,.05,-.01],[.82,1.45,.36]);
  oval('skin',[0,-1.65,0],[.64,.95,.31]);
}
