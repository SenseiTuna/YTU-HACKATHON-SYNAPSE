import { BufferGeometry, CatmullRomCurve3, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BODY_HEART_CENTER, type Point } from '../anatomy/geometry';
import type { OrganId } from './organCatalog';

// Patient's left is +X, anterior is +Z. Positions use the existing T-pose's thorax and pelvis.
export const organFocus: Record<OrganId, Point> = {
  heart: BODY_HEART_CENTER, lungs: [0,.52,-.08], airways: [0,1.2,0], pleura: [0,.55,-.05],
  esophagus: [.02,.58,-.21], stomach: [.36,-.65,.15], liver: [-.40,-.60,.10],
  gallbladder: [-.35,-.91,.19], intestines: [0,-1.65,.11], kidneys: [0,-1.08,-.21],
  ureters: [0,-1.72,-.18], bladder: [0,-2.49,.20], brain: [0,3.02,-.025],
  'spinal-cord': [0,.54,-.35], nerves: [0,-1.84,-.32],
};

export const organColors: Record<OrganId, string> = {
  heart: '#61f4df', lungs: '#64ceea', airways: '#bcf5e4', pleura: '#93a8ff',
  esophagus: '#a3ddc1', stomach: '#c1a5ff', liver: '#8c89ec', gallbladder: '#c0e780',
  intestines: '#9e9be5', kidneys: '#5ad9b0', ureters: '#84e6c5', bladder: '#71ccc2',
  brain: '#b8a0ff', 'spinal-cord': '#c4a4fa', nerves: '#ab95df',
};

function ellipsoid(center: Point, radius: Point, deform?: (x: number, y: number, z: number) => Point) {
  const geometry = new SphereGeometry(1, 32, 24);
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

type Piece = { id: OrganId; geometry: BufferGeometry; detail: boolean };
function buildOrgans() {
  const pieces: Piece[] = [];
  const add = (id: OrganId, geometry: BufferGeometry, detail=false) => pieces.push({id,geometry,detail});
  const line = (id: OrganId, points: Point[], r: number, detail=true) => add(id,tube(points,r),detail);

  for (const side of [-1,1]) {
    // Narrow superior apex, broad diaphragmatic base, concave mediastinal edge and left cardiac notch.
    const lung = ellipsoid([side*.68,.48,-.10],[.45,.96,.43],(x,y,z) => {
      const t=(y+1)/2;
      const width=(1.23-.49*t);
      const notch=(side===1 ? .50 : .25)*Math.exp(-((y+.23)**2)/.19)*Math.max(0,-x*side);
      return [x*width + side*(notch-.21*t), y<-.55 ? -.55+(y+.55)*.64 : y, z*(1.05-.12*t)];
    });
    add('lungs',lung);
    // A narrow window of reflected pleura leaves the parenchyma directly selectable.
    const border: Point[] = [];
    for(let i=0;i<=32;i++){
      const a=.20+i/32*(Math.PI-.40), y=Math.cos(a), t=(y+1)/2;
      border.push([side*(.68+.45*(Math.sin(a)*(1.23-.49*t)-.21*t)+.012),.48+.96*(y<-.55?-.55+(y+.55)*.64:y),-.08]);
    }
    line('pleura',border,.023);
    line('lungs',[[side*.28,.53,.08],[side*.58,.44,.32],[side*.84,.13,.24],[side*1.01,-.04,.06]],.011);
    if(side<0) line('lungs',[[-.35,.54,.12],[-.57,.62,.31],[-.93,.63,.22]],.011);
    // Each main bronchus divides into lobar and segmental branches.
    line('airways',[[0,1.03,-.045],[side*.16,.88,-.08],[side*.45,.71,-.11],[side*.66,.52,-.12]],.055);
    for(const [x,y,z] of [[.8,1.11,-.14],[.91,.57,.05],[.89,.09,-.20],[.59,-.02,.03]]){
      line('airways',[[side*.48,.70,-.11],[side*(x+.48)/2,(y+.7)/2,-.10],[side*x,y,z]],.026);
    }

    const kidneyY = side < 0 ? -1.14 : -1.01;
    add('kidneys',ellipsoid([side*.51,kidneyY,-.215],[.24,.36,.16],(x,y,z) =>
      [x+side*.58*Math.exp(-y*y/.13)*Math.max(0,-x*side)+side*.15*y,y,z]));
    // Represent the renal collecting system inside the translucent shell.
    for(const level of [-1,0,1]){
      const calyxY=kidneyY+level*.15;
      line('kidneys',[[side*.38,kidneyY,-.17],[side*.48,kidneyY+level*.08,-.18],[side*.55,calyxY,-.20]],.026);
      for(const offset of [-.046,.046])
        line('kidneys',[[side*.55,calyxY,-.20],[side*.595,calyxY+offset,-.21]],.016);
    }
    line('ureters',[[side*.38,kidneyY,-.17],[side*.34,-1.40,-.22],[side*.40,-1.84,-.25],[side*.30,-2.17,-.18],[side*.15,-2.43,.10]],.036,false);

    add('brain',ellipsoid([side*.175,3.045,-.045],[.251,.357,.35],(x,y,z)=>{
      const fold=1+.044*Math.sin(11*y+3*z)*Math.cos(9*z-3*x)+.032*Math.cos(12*x+4*y)*Math.sin(10*z);
      return [x*fold,y*fold,z*fold];
    }));
    for(let n=0;n<7;n++){
      const yy=(n-3)*.20;
      const outline: Point[]=[];
      for(let i=0;i<18;i++){
        const a=.16+i*.16, ypos=yy+.055*Math.sin(3*a+n);
        const r=Math.sqrt(1-ypos*ypos);
        outline.push([side*(.175+.252*r*Math.sin(a)),3.045+.358*ypos,-.045+.352*r*Math.cos(a)]);
      }
      line('brain',outline,.008);
    }
    add('brain',ellipsoid([side*.126,2.82,-.19],[.16,.115,.16]));
    // Roots approach the lumbosacral plexus; sciatic branches continue behind each thigh.
    for (const y of [-1.08,-1.30,-1.49]) {
      line('nerves',[[side*.035,-.98,-.30],[side*.08,y-.20,-.31],[side*.22,y-.43,-.33],[side*.41,-2.15,-.32]],.019);
    }
    line('nerves',[[side*.41,-2.15,-.32],[side*.53,-2.50,-.36],[side*.48,-3.15,-.27],[side*.43,-4.12,-.20],[side*.44,-4.92,-.17]],.034,false);
    line('nerves',[[side*.44,-4.87,-.17],[side*.53,-5.18,-.095],[side*.54,-5.82,.01],[side*.51,-6.62,.02]],.019);
    for(const yy of [1.60,1.44,1.29]) line('nerves',[[side*.04,yy,-.30],[side*.34,yy-.12,-.25],[side*.76,1.30,-.26],[side*1.28,1.23,-.23]],.018);
    line('nerves',[[side*1.2,1.23,-.23],[side*1.94,1.20,-.16],[side*2.63,1.18,-.12],[side*3.37,1.22,-.07],[side*4.44,1.22,-.03]],.028,false);
  }

  line('airways',[[0,2.26,.04],[0,1.95,.05],[0,1.52,.025],[0,1.03,-.045]],.073,false);
  for(let i=0;i<11;i++){
    const t=i/11, y=1.07+t*1.12, z=-.04+.09*Math.sin(t*Math.PI/2);
    const ring: Point[] = Array.from({length:14},(_,j) => {
      const a=-2.25+4.50*j/13;
      return [.076*Math.sin(a),y,z+.074*Math.cos(a)];
    });
    line('airways',ring,.009);
  }
  line('esophagus',[[0,2.28,-.12],[-.03,1.68,-.14],[.02,.92,-.22],[.02,.26,-.22],[.065,-.12,-.12],[.18,-.40,.065]],.069,false);
  add('stomach',ellipsoid([.38,-.60,.11],[.282,.356,.199],(x,y,z) =>
    [x*(.88+.18*y)+.40*y-.37*y*y,y+.12*x,z]));
  line('stomach',[[.36,-.76,.12],[.29,-.88,.10],[.12,-.86,.10],[-.10,-.80,.08]],.108,false);
  add('liver',ellipsoid([-.37,-.57,.02],[.61,.34,.33],(x,y,z) =>
    [x,y*(.82-.28*x)+.20*x+.06*z,z*(1-.21*x)]));
  add('gallbladder',ellipsoid([-.40,-.83,.215],[.095,.165,.068],
    (x,y,z)=>[x*(1-.28*y)+.32*y,y,z*(1-.25*y)]));
  line('gallbladder',[[-.34,-.72,.20],[-.27,-.78,.17],[-.23,-.79,.10],[-.18,-.89,.05],[-.19,-1.03,.045]],.032);
  line('gallbladder',[[-.50,-.62,.09],[-.34,-.69,.09],[-.23,-.79,.10]],.030);
  // Duodenal C-loop, jejunoileal coils and the outer colonic frame.
  line('intestines',[[-.10,-.80,.08],[-.33,-.84,.065],[-.36,-1.02,.055],[-.27,-1.15,.045],[.05,-1.16,.04],[.21,-1.03,.055]],.068);
  const coils:Point[]=[
    [.21,-1.03,.055],[.17,-1.29,.11],[.32,-1.45,.17],[.16,-1.54,.23],[.03,-1.39,.24],
    [-.12,-1.43,.15],[-.29,-1.39,.16],[-.38,-1.51,.20],[-.27,-1.62,.28],
    [-.04,-1.56,.32],[.12,-1.67,.30],[.29,-1.58,.25],[.39,-1.70,.17],
    [.28,-1.81,.13],[.13,-1.77,.13],[-.05,-1.69,.18],[-.25,-1.75,.19],
    [-.34,-1.88,.18],[-.19,-1.99,.23],[-.05,-1.85,.28],[.12,-1.92,.25],
    [.29,-2.02,.17],[.14,-2.07,.11],[-.05,-2.01,.07],[-.25,-2.05,.08],[-.46,-2.06,.095],
  ];
  line('intestines',coils,.078,false);
  const colon:Point[]=[[-.48,-2.06,.095],[-.54,-1.86,.14],[-.57,-1.40,.10],[-.5,-1.21,.08],[-.12,-1.28,.23],[.22,-1.28,.20],[.55,-1.12,.07],[.55,-1.50,.06],[.50,-1.94,.045],[.31,-2.10,.105],[.11,-2.06,.09],[0,-2.24,-.10]];
  add('intestines',tube(colon,.107));
  const bowel = new CatmullRomCurve3(colon.map(p=>new Vector3(...p)));
  for(let i=1;i<29;i++){
    const t=i/29, p=bowel.getPointAt(t), v=bowel.getTangentAt(t);
    const across=new Vector3(0,0,1).cross(v).normalize(), forward=v.clone().cross(across);
    const pts:Point[]=Array.from({length:10},(_,j)=>{
      const a=j*Math.PI/9;
      return p.clone().addScaledVector(across,.106*Math.cos(a)).addScaledVector(forward,.108*Math.sin(a)).toArray() as Point;
    });
    line('intestines',pts,.008);
  }
  add('bladder',ellipsoid([0,-2.45,.19],[.245,.21,.17],(x,y,z)=>[x*(1+.35*y),y,z*(1+.32*y)]));
  line('bladder',[[0,-2.61,.19],[0,-2.71,.16],[0,-2.79,.15]],.035);
  line('spinal-cord',[[0,2.82,-.19],[0,2.62,-.18],[0,2.28,-.23],[0,1.63,-.31],[0,.89,-.38],[0,.26,-.39],[0,-.26,-.35],[0,-.98,-.30]],.061,false);
  for(const side of [-1,1]) for(let i=0;i<6;i++)
    line('spinal-cord',[[side*.035,-.92,-.30],[side*(.03+.006*i),-1.18,-.30],[side*(.06+i*.018),-1.66-i*.051,-.30]],.012);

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
