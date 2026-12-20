import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, SphereGeometry, TubeGeometry, Vector3, type MeshPhongMaterial } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BODY_HEART_CENTER, type Point } from '../anatomy/geometry.ts';
import type { OrganId } from './organCatalog';
import { addExpansionGeometry, ampulla, laryngealInlet, pharyngoesophagealJunction } from './expansionGeometry.ts';

// Patient's left is +X, anterior is +Z. Positions use the existing T-pose's thorax and pelvis.
export const organFocus: Record<OrganId, Point> = {
  heart: BODY_HEART_CENTER, lungs: [0,.52,-.08], airways: [0,1.2,0], pleura: [0,.55,-.05],
  esophagus: [.02,.58,-.21], stomach: [.36,-.65,.15], liver: [-.40,-.60,.10],
  gallbladder: [-.35,-.91,.19], intestines: [0,-1.65,.11], kidneys: [0,-1.08,-.21],
  ureters: [0,-1.72,-.18], bladder: [0,-2.49,.20], brain: [0,3.02,-.025],
  'spinal-cord': [0,.54,-.35], nerves: [0,-1.84,-.32],
  pancreas: [.08,-.82,-.11], knee: [0,-5.1,0], teeth: [0,2.49,.28],
  'bone-marrow': [0,-2.3,-.1], eyes: [0,2.81,.30], vessels: [0,-1.45,-.15],
  nose: [0,2.70,.43], pharynx: [0,2.43,-.04], 'pelvic-floor': [0,-2.62,.02],
  wrist: [4.18,1.28,-.075], 'lumbar-spine': [0,-1.18,-.37], shoulder: [-1.18,1.25,-.09],
  elbow: [-2.67,1.25,-.11], skin: [0,-.55,0], adipose: [0,-1.45,.1], thyroid: [0,2.08,.1],
  lymphatics: [0,-.55,-.15], uterus: [0,-2.36,.02], ovaries: [0,-2.25,-.03],
  prostate: [0,-2.67,.12], testes: [0,-2.92,.15], ears: [0,2.78,0],
  placenta: [0,-2.19,0], breast: [0,.68,.27], 'skeletal-muscle': [0,-1.65,0],
};

// Frontal width and height, including enough clearance for an oblique view.
// Paired internal targets keep both sides in frame; the shoulder and elbow match the right-sided reference models.
export const organFraming: Partial<Record<OrganId, readonly [width: number, height: number]>> = {
  lungs: [2.82,2.42], airways: [2.50,2.95], pleura: [2.82,2.42],
  esophagus: [1.10,3.55], stomach: [1.45,1.38], liver: [1.98,1.58],
  gallbladder: [1.50,1.40], intestines: [1.85,2.30], kidneys: [1.95,1.55],
  ureters: [1.55,2.13], bladder: [1.05,1.18], brain: [1.31,1.26],
  pancreas: [1.45,.8], knee: [1.45,.8], teeth: [.9,.5], 'bone-marrow': [1.8,1.7],
  'spinal-cord': [3,5.2], nerves: [9.35,10.1],
  eyes: [.85,.5], vessels: [9.2,10.75], nose: [.9,.5], pharynx: [.5,1.15],
  'pelvic-floor': [1.05,.65], wrist: [.65,.65], 'lumbar-spine': [.75,1.6],
  shoulder: [.85,.85], elbow: [.7,.7], skin: [2.2,4.3], adipose: [1.8,3.3],
  thyroid: [.55,.55], lymphatics: [7.3,8.75], uterus: [1,.8], ovaries: [1,.5],
  prostate: [.5,.45], testes: [.65,.65], ears: [1.35,.65], placenta: [.7,.5],
  breast: [1.8,.9], 'skeletal-muscle': [4.5,9.25],
};

export const organColors: Record<OrganId, string> = {
  heart: '#61f4df', lungs: '#64ceea', airways: '#bcf5e4', pleura: '#93a8ff',
  esophagus: '#a3ddc1', stomach: '#c1a5ff', liver: '#8c89ec', gallbladder: '#c0e780',
  intestines: '#9e9be5', kidneys: '#5ad9b0', ureters: '#84e6c5', bladder: '#71ccc2',
  brain: '#b8a0ff', 'spinal-cord': '#c4a4fa', nerves: '#ab95df',
  pancreas: '#e5a59f', knee: '#c8d6e6', teeth: '#f4eede', 'bone-marrow': '#db858b',
  eyes: '#a9dcf4', vessels: '#ee8797', nose: '#e9b0ac', pharynx: '#d8a3b6',
  'pelvic-floor': '#cf8da0', wrist: '#c8d6e6', 'lumbar-spine': '#d9d5cf',
  shoulder: '#c8d6e6', elbow: '#c8d6e6', skin: '#d9b0a5', adipose: '#e9cb87',
  thyroid: '#e3a7b0', lymphatics: '#a8d996', uterus: '#d990aa', ovaries: '#e2b1bf',
  prostate: '#cda9b0', testes: '#d2afad', ears: '#d9aaa6', placenta: '#c57e90',
  breast: '#e5b0b4', 'skeletal-muscle': '#dc8f9d',
};

// The face-on tissue stays translucent so that the hilar, collecting and ductal trees
// remain visible. Grazing angles preserve the contour as the camera rotates.
export const shadeOrganSurface: MeshPhongMaterial['onBeforeCompile'] = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
    float edge = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 1.8);
    diffuseColor.a *= mix(0.48, 0.98, edge);
    outgoingLight = outgoingLight * 0.71 + diffuseColor.rgb * (0.04 + 0.40 * edge);
    #include <opaque_fragment>
  `);
};

function ellipsoid(center: Point, radius: Point, deform?: (x: number, y: number, z: number) => Point, resolution = 32) {
  const geometry = new SphereGeometry(1, resolution, Math.round(resolution * .70));
  const vertices = geometry.attributes.position;
  for (let i=0; i<vertices.count; i++) {
    const x=vertices.getX(i), y=vertices.getY(i), z=vertices.getZ(i);
    const p = deform ? deform(x,y,z) : [x,y,z];
    vertices.setXYZ(i, center[0]+radius[0]*p[0], center[1]+radius[1]*p[1], center[2]+radius[2]*p[2]);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function tube(points: Point[], radius: number, segments = points.length * 4) {
  const curve = new CatmullRomCurve3(points.map(p => new Vector3(...p)));
  return new TubeGeometry(curve, segments, radius, 8, false);
}

// Start from the same swept surface used for the ducts, but allow the radius of each
// cross section to change. A single mesh carries the organ's silhouette and folds.
function profiledTube(points: Point[], radius: (position: number, angle: number) => number,
  segments: number, sides = 16, depthScale = 1) {
  const curve = new CatmullRomCurve3(points.map(point => new Vector3(...point)));
  const geometry = new TubeGeometry(curve, segments, 1, sides, false);
  const vertices = geometry.attributes.position;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const center = curve.getPointAt(t);
    for (let j = 0; j <= sides; j++) {
      const index = i * (sides + 1) + j;
      const r = radius(t, j * Math.PI * 2 / sides);
      vertices.setXYZ(index,
        center.x + (vertices.getX(index) - center.x) * r,
        center.y + (vertices.getY(index) - center.y) * r,
        center.z + (vertices.getZ(index) - center.z) * r * depthScale);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

const gaussian = (distance: number, width: number) => Math.exp(-((distance / width) ** 2));

function lungPoint(side: number, x: number, y: number, z: number): Point {
  const superior = (y + 1) / 2;
  const medial = Math.max(0, -side * x);
  const oblique = gaussian(y - (.08 - .69 * z - .08 * side * x), .060);
  const horizontal = side < 0 ? gaussian(y - (.23 + .06 * z), .048) * Math.min(1, Math.max(0, (z + .24) * 3)) : 0;
  const fissure = 1 - .09 * Math.max(oblique, horizontal);
  const hilarIndent = .28 * gaussian(y - .09, .34) * gaussian(z + .1, .65);
  const cardiacNotch = side > 0 ? .89 * gaussian(y + .13, .34) * Math.max(0, z + .32) : 0;
  const width = (side < 0 ? .49 : .45) * (1.22 - .47 * superior);
  const basalSurface = y < -.51 ? -.51 + (y + .51) * .57 + .13 * y ** 6 : y;
  return [side * (.68 - .10 * superior) + width * (x * fissure + side * medial * (hilarIndent + cardiacNotch)),
    .47 + (side < 0 ? .95 : .99) * basalSurface,
    -.08 + .43 * z * fissure * (1.08 - .22 * superior) - .055 * superior];
}

// Sulcal courses on the lateral hemisphere, in anterior/superior coordinates.
// The two long furrows separate the major lobes; the shorter courses remain discontinuous.
const sulcalCurves: [number,number][][] = [
  [[.86,-.27],[.66,-.27],[.45,-.18],[.23,-.13],[.03,-.15],[-.22,-.08],[-.46,-.035],[-.71,.15]],
  [[-.12,.97],[-.075,.74],[-.01,.60],[-.05,.49],[.045,.39],[.035,.26],[.15,.14]],
  [[.15,.91],[.16,.70],[.26,.58],[.22,.44],[.28,.35],[.27,.23]],
  [[-.33,.86],[-.28,.70],[-.35,.52],[-.29,.42],[-.39,.26],[-.46,.18]],
  [[.80,.48],[.67,.51],[.58,.44],[.45,.47],[.36,.39]],
  [[.90,.15],[.76,.15],[.69,.25],[.54,.23],[.45,.30]],
  [[.86,-.07],[.72,-.04],[.58,-.12],[.47,-.07],[.38,-.02]],
  [[-.47,.73],[-.52,.57],[-.47,.46],[-.57,.36],[-.59,.23]],
  [[-.57,.58],[-.68,.48],[-.73,.33],[-.81,.31],[-.85,.18]],
  [[.73,-.49],[.58,-.45],[.45,-.48],[.31,-.35],[.12,-.39],[-.06,-.29],[-.26,-.32],[-.44,-.19],[-.67,-.17],[-.80,-.04]],
  [[.52,-.70],[.34,-.61],[.16,-.65],[-.02,-.51],[-.21,-.57],[-.32,-.47],[-.55,-.42],[-.69,-.31]],
  [[.23,-.81],[.05,-.76],[-.18,-.79],[-.34,-.68],[-.52,-.65]],
];
const sulcalSegments = sulcalCurves.flatMap(points=>{
  const trace=new CatmullRomCurve3(points.map(([z,y])=>new Vector3(z,y,0))).getPoints(points.length*3);
  return trace.slice(1).map((b,i)=>{
    const a=trace[i], dz=b.x-a.x, dy=b.y-a.y;
    return {z:a.x,y:a.y,dz,dy,lengthSquared:dz*dz+dy*dy};
  });
});

function cerebralHemisphere(side: number) {
  const colors:number[]=[];
  const hemisphere=ellipsoid([0,3.025,-.04],[1,.33,.414],(x,y,z) => {
    const lateral = x * side;
    let nearest=1;
    for(const segment of sulcalSegments){
      const az=z-segment.z, ay=y-segment.y;
      const t=Math.min(1,Math.max(0,(az*segment.dz+ay*segment.dy)/segment.lengthSquared));
      nearest=Math.min(nearest,(az-t*segment.dz)**2+(ay-t*segment.dy)**2);
    }
    const outer=Math.max(0,Math.min(1,4*lateral));
    const parasagittal=Math.sin(14*x+2.3*Math.sin(4*z)+1.6*Math.sin(5*y-z));
    const fold=outer*Math.exp(-nearest/.0026)+(1-outer)*gaussian(parasagittal,.35);
    const depth=(1-.14*fold)*(1+.036*z);
    const shade=1-.71*fold;
    colors.push(shade,shade,shade);
    const transverse = lateral > 0 ? .115 + .307 * lateral * depth : .115 + .108 * lateral;
    const axialScale=1-(.025+.035*(1-outer))*fold;
    return [side * transverse, y * axialScale + .065 * z - .11 * Math.max(0,lateral) * Math.max(0,-y),
      z * axialScale * (1 + .065 * y)];
  }, 96);
  hemisphere.setAttribute('color',new Float32BufferAttribute(colors,3));
  return hemisphere;
}

type Piece = { id: OrganId; geometry: BufferGeometry; detail: boolean };
function buildOrgans() {
  const pieces: Piece[] = [];
  const add = (id: OrganId, geometry: BufferGeometry, detail=false) => pieces.push({id,geometry,detail});
  const line = (id: OrganId, points: Point[], r: number, detail=true) => add(id,tube(points,r),detail);

  for (const side of [-1,1]) {
    // Narrow superior apex, broad diaphragmatic base, concave mediastinal edge and left cardiac notch.
    const lung = ellipsoid([0,0,0],[1,1,1],(x,y,z) => lungPoint(side,x,y,z), 72);
    add('lungs',lung);
    // A narrow window of reflected pleura leaves the parenchyma directly selectable.
    const border: Point[] = [];
    for(let i=0;i<=32;i++){
      const a = .20 + i / 32 * (Math.PI - .40);
      const p = lungPoint(side, side * Math.sin(a), Math.cos(a), 0);
      border.push([p[0] + side * .012, p[1], p[2]]);
    }
    line('pleura',border,.023);
    // Trace the deepest part of each cut on the same deformed shell.
    for(const horizontal of side < 0 ? [false,true] : [false]){
      const fissure: Point[]=[];
      const start=horizontal ? -.18 : -1.25, end=horizontal ? 2.28 : 2.40;
      for(let i=0;i<=42;i++){
        const a=start+(end-start)*i/42;
        let y=0;
        for(let step=0;step<5;step++){
          const latitude=Math.sqrt(Math.max(0,1-y*y));
          y=horizontal ? .23+.06*latitude*Math.sin(a) : .08-latitude*(.69*Math.sin(a)+.08*Math.cos(a));
        }
        const latitude=Math.sqrt(1-y*y);
        fissure.push(lungPoint(side,side*latitude*Math.cos(a),y,latitude*Math.sin(a)));
      }
      line('lungs',fissure,.006);
    }
    // The right upper lobe branches early. Only the middle and lower lobes
    // share the bronchus intermedius. The left main bronchus runs farther.
    const right = side < 0;
    const hilum: Point = [side * .46,right ? .64 : .75,-.11];
    const firstBranch: Point = right ? [-.235,.79,-.086] : hilum;
    add('airways',profiledTube([[0,1.03,-.045],right ? [-.118,.91,-.068] : [.225,.90,-.075],firstBranch],
      t => (right ? .067 : .059) - .014*t, 14));
    if (right) add('airways',profiledTube([firstBranch,[-.35,.705,-.10],hilum],t=>.052-.007*t,10));
    const lobes = [[.61,.95,-.11],[.68,.40,-.15]];
    if (side < 0) lobes.push([.67,.59,.07]);
    for (const [x,y,z] of lobes) {
      const branch: Point = [side*x,y,z];
      const start = y > .8 ? firstBranch : hilum;
      add('airways',profiledTube([start,[(start[0]+branch[0])/2,(start[1]+y)/2,z-.018],branch],t=>.045-.018*t,10),true);
      const direction = y > .8 ? 1 : -1;
      for (const split of [-1,1]) {
        const fork: Point = [side*(x+.074),y+direction*.12,z+split*.085];
        add('airways',profiledTube([branch,fork,[side*(x+.14),y+direction*.23,z+split*.115]],t=>.028-.014*t,10),true);
        line('airways',[fork,[side*(x+.16),y+direction*.105,z+split*.152]],.012);
      }
    }

    const kidneyY = side < 0 ? -1.14 : -1.01;
    add('kidneys',ellipsoid([side*.51,kidneyY,-.215],[.235,.37,.169],(x,y,z) => {
      const medial = Math.max(0,-side*x);
      const notch = .85 * gaussian(y+.05,.33) * (.6+.4*gaussian(z,.55));
      return [x*(1+.08*y)+side*(notch*medial-.16*y),y-.07*z,z*(1-.20*medial*gaussian(y,.36))];
    },44));
    // A short funnel narrows at the ureteropelvic junction and broadens into the calyces.
    const junction: Point=[side*.35,kidneyY-.09,-.17];
    const pelvis: Point=[side*.47,kidneyY,-.18];
    add('kidneys',profiledTube([junction,[side*.40,kidneyY-.033,-.18],pelvis],t=>.030+.035*t,14,14,.65),true);
    for(const level of [-1,0,1]){
      const calyxY=kidneyY+level*.15;
      const major: Point=[side*.55,calyxY,-.208];
      line('kidneys',[pelvis,[side*.50,kidneyY+level*.09,-.19],major],.029);
      for(const offset of [-.056,.056])
        add('kidneys',profiledTube([major,[side*.57,calyxY+offset*.52,-.205],[side*.605,calyxY+offset,-.22]],t=>.014+.016*t*t,8,10),true);
    }
    line('ureters',[junction,[side*.34,-1.40,-.22],[side*.40,-1.84,-.25],[side*.30,-2.17,-.18],[side*.15,-2.43,.10]],.030,false);

    add('brain',cerebralHemisphere(side));
    const foliaColors:number[]=[];
    const cerebellum=ellipsoid([side*.126,2.817,-.234],[.154,.111,.162],(x,y,z)=>{
      const trough=gaussian(Math.sin(13*y+1.6*z),.42);
      const folia=1-.064*trough, shade=.84-.35*trough;
      foliaColors.push(shade,shade,shade);
      return [x*folia,y,z*folia];
    },46);
    cerebellum.setAttribute('color',new Float32BufferAttribute(foliaColors,3));
    add('brain',cerebellum);
    // Roots approach the lumbosacral plexus; sciatic branches continue behind each thigh.
    for (const y of [-1.08,-1.30,-1.49]) {
      line('nerves',[[side*.035,-.98,-.30],[side*.08,y-.20,-.31],[side*.22,y-.43,-.33],[side*.41,-2.15,-.32]],.019);
    }
    line('nerves',[[side*.41,-2.15,-.32],[side*.53,-2.50,-.36],[side*.48,-3.15,-.27],[side*.43,-4.12,-.20],[side*.44,-4.92,-.17]],.034,false);
    line('nerves',[[side*.44,-4.87,-.17],[side*.53,-5.18,-.095],[side*.54,-5.82,.01],[side*.51,-6.62,.02]],.019);
    for(const yy of [1.60,1.44,1.29]) line('nerves',[[side*.04,yy,-.30],[side*.34,yy-.12,-.25],[side*.76,1.30,-.26],[side*1.28,1.23,-.23]],.018);
    line('nerves',[[side*1.2,1.23,-.23],[side*1.94,1.20,-.16],[side*2.63,1.18,-.12],[side*3.37,1.22,-.07],[side*4.44,1.22,-.03]],.028,false);
  }

  // The larynx leads into the anterior airway, separately from the posterior oesophagus.
  line('airways',[laryngealInlet,[0,2.26,.04],[0,1.95,.05],[0,1.52,.025],[0,1.03,-.045]],.073,false);
  for(let i=0;i<11;i++){
    const t=i/11, y=1.07+t*1.12, z=-.04+.09*Math.sin(t*Math.PI/2);
    const ring: Point[] = Array.from({length:14},(_,j) => {
      const a=-2.25+4.50*j/13;
      return [.076*Math.sin(a),y,z+.074*Math.cos(a)];
    });
    line('airways',ring,.009);
  }
  const cardia: Point=[.28,-.45,.075];
  const pylorus: Point=[-.11,-.78,.065];
  line('esophagus',[pharyngoesophagealJunction,[-.03,1.68,-.14],[.02,.92,-.22],[.02,.26,-.22],[.065,-.12,-.12],cardia],.057,false);
  // One lumen-shaped sweep from the fundus around the greater curvature to the pylorus.
  const gastricAxis: Point[]=[[.45,-.31,-.01],[.46,-.42,.075],[.44,-.58,.12],
    [.39,-.72,.155],[.28,-.82,.15],[.17,-.85,.135],[.045,-.81,.093],pylorus];
  const gastricRadius = (t:number) => {
    const rounding=Math.sqrt(1-Math.max(0,1-t/.22)**2);
    return (.066+.152*gaussian(t-.29,.31)+.052*gaussian(t-.62,.24))*rounding+.003;
  };
  add('stomach',profiledTube(gastricAxis,gastricRadius,64,28,.78));
  const stomachCurve=new CatmullRomCurve3(gastricAxis.map(p=>new Vector3(...p)));
  const gastricFrames=stomachCurve.computeFrenetFrames(64,false);
  for(let fold=0;fold<6;fold++){
    const ruga:Point[]=[];
    const start=8+fold%3, end=48+fold%4*2;
    for(let i=start;i<=end;i++){
      const t=i/64, a=fold*Math.PI/3+.20*Math.sin(13*t+fold)+.08*Math.sin(26*t+fold*.8);
      const normal=gastricFrames.normals[i].clone().multiplyScalar(Math.cos(a))
        .addScaledVector(gastricFrames.binormals[i],Math.sin(a));
      normal.z*=.78;
      ruga.push(stomachCurve.getPointAt(t).addScaledVector(normal,.89*gastricRadius(t)).toArray() as Point);
    }
    add('stomach',tube(ruga,.008,26),true);
  }

  // Domed diaphragmatic surface, a larger right lobe and a thin left lobe over the stomach.
  add('liver',ellipsoid([-.33,-.59,-.012],[.73,.35,.35],(x,y,z)=>{
    const taper = 1-.45*x;
    const inferior = Math.max(0,-y);
    const lobeFissure=.17*gaussian(x-.46,.075)*Math.max(0,z+.23);
    const gallbladderBed=.22*gaussian(x+.16,.27)*gaussian(z-.53,.31)*inferior;
    return [x-.06*z, y*(y>0?.90:.70)*taper+.15*x-.15*z+gallbladderBed,
      z*(1-.30*x)-lobeFissure+.13*y-.12*inferior];
  },58));
  const gallNeck: Point=[-.33,-.746,.104];
  const biliaryJunction: Point=[-.216,-.81,.009];
  const papilla: Point=[-.33,-1.01,.061];
  add('gallbladder',profiledTube([[-.474,-.90,.260],[-.445,-.858,.236],[-.419,-.824,.198],
    [-.376,-.785,.15],gallNeck],t=>.008+.078*Math.sin(Math.PI*t)**.56*(1-.40*t)+.014*t,34,18));
  line('gallbladder',[gallNeck,[-.30,-.762,.092],[-.284,-.786,.066],biliaryJunction],.022);
  const hepaticConfluence: Point=[-.20,-.67,-.04];
  for(const entry of [[-.53,-.54,-.06],[.025,-.56,-.025]] as Point[]){
    line('gallbladder',[entry,[(entry[0]+hepaticConfluence[0])/2,-.60,-.043],hepaticConfluence],.020);
    const side = entry[0] < hepaticConfluence[0] ? -1 : 1;
    for(const z of [-.09,.085]){
      const end:Point=[entry[0]+.12*side,entry[1]+.058,z];
      add('gallbladder',profiledTube([entry,[entry[0]+.064*side,entry[1]+.03,z*.72],end],t=>.017-.009*t,8,8),true);
    }
  }
  line('gallbladder',[hepaticConfluence,[-.204,-.741,-.016],biliaryJunction,[-.262,-.90,.001],ampulla,papilla],.026);
  // Duodenal C-loop, jejunoileal coils and the outer colonic frame.
  line('intestines',[pylorus,[-.31,-.81,.075],[-.365,-.89,.070],[-.36,-1.02,.055],[-.27,-1.15,.045],[.05,-1.16,.04],[.21,-1.03,.055]],.069);
  const coils:Point[]=[
    [.21,-1.03,.055],[.17,-1.29,.11],[.32,-1.45,.17],[.16,-1.54,.23],[.03,-1.39,.24],
    [-.12,-1.43,.15],[-.29,-1.39,.16],[-.38,-1.51,.20],[-.27,-1.62,.28],
    [-.04,-1.56,.32],[.12,-1.67,.30],[.29,-1.58,.25],[.39,-1.70,.17],
    [.28,-1.81,.13],[.13,-1.77,.13],[-.05,-1.69,.18],[-.25,-1.75,.19],
    [-.34,-1.88,.18],[-.19,-1.99,.23],[-.05,-1.85,.28],[.12,-1.92,.25],
    [.29,-2.02,.17],[.14,-2.07,.11],[-.05,-2.01,.07],[-.25,-2.05,.08],[-.46,-2.06,.095],
  ];
  add('intestines',profiledTube(coils,t=>.075-.014*t+.004*Math.sin(16*t),135));
  // Haustra are broad outpouchings of the colonic wall. Their grooves stop at the rectum.
  const colon:Point[]=[[-.48,-2.14,.10],[-.51,-2.03,.105],[-.54,-1.86,.14],[-.57,-1.40,.10],
    [-.50,-1.21,.08],[-.12,-1.30,.235],[.23,-1.27,.20],[.55,-1.10,.07],[.56,-1.48,.05],
    [.50,-1.94,.045],[.31,-2.10,.105],[.13,-2.04,.18],[.055,-2.08,.10],[0,-2.17,-.092],[0,-2.38,-.12]];
  add('intestines',profiledTube(colon,(t,angle)=>{
    const start=Math.min(1,Math.sqrt(t/.019));
    const pouches=Math.min(1,Math.max(0,(.91-t)/.07));
    const crease=gaussian(Math.sin(32*Math.PI*t+.33*Math.sin(3*angle)),.47);
    const taenia=.043*Math.cos(3*angle+.74*t);
    return (.112-.021*t)*start*(1+pouches*(taenia-.17*crease))+.003;
  },245,18));
  add('intestines',profiledTube([[-.467,-2.106,.105],[-.457,-2.17,.11],[-.428,-2.215,.074],
    [-.408,-2.201,.043]],t=>.023-.014*t,18,10),true);
  add('bladder',ellipsoid([0,-2.45,.19],[.245,.21,.17],(x,y,z)=>[x*(1+.35*y),y,z*(1+.32*y)]));
  line('bladder',[[0,-2.61,.19],[0,-2.71,.16],[0,-2.79,.15]],.035);
  line('spinal-cord',[[0,2.82,-.19],[0,2.62,-.18],[0,2.28,-.23],[0,1.63,-.31],[0,.89,-.38],[0,.26,-.39],[0,-.26,-.35],[0,-.98,-.30]],.061,false);
  for(const side of [-1,1]) for(let i=0;i<6;i++)
    line('spinal-cord',[[side*.035,-.92,-.30],[side*(.03+.006*i),-1.18,-.30],[side*(.06+i*.018),-1.66-i*.051,-.30]],.012);

  addExpansionGeometry(add);

  // Merge per selectable organ and material. A whole-body view needs only two draw calls per organ.
  const grouped: Piece[]=[];
  for(const id of Object.keys(organFocus) as OrganId[]) for(const detail of [false,true]){
    const geometries=pieces.filter(piece=>piece.id===id && piece.detail===detail).map(piece=>piece.geometry);
    if(!geometries.length)continue;
    const geometry=mergeGeometries(geometries);
    grouped.push({id,detail,geometry});
    for(const part of geometries)part.dispose();
  }
  return grouped;
}

export const organPieces=buildOrgans();
