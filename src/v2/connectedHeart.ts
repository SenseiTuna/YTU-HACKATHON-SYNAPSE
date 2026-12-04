import { BufferAttribute, CatmullRomCurve3, DynamicDrawUsage, Vector3, type MeshPhongMaterial } from 'three';
import {
  BODY_HEART_CENTER, BODY_HEART_SCALE, heartAnterior, heartPosterior, makeVessel, thoracicPorts,
  type AnatomySurface, type Point,
} from '../anatomy/geometry.ts';

// Anatomy in the scanner's patient frame: +X is the patient's left, +Z anterior.
function fromHeart(x: number, y: number, z: number): Point {
  return [BODY_HEART_CENTER[0] + x * BODY_HEART_SCALE, BODY_HEART_CENTER[1] + y * BODY_HEART_SCALE,
    BODY_HEART_CENTER[2] + z * BODY_HEART_SCALE];
}

function toHeart([x, y, z]: Point): Point {
  return [(x - BODY_HEART_CENTER[0]) / BODY_HEART_SCALE, (y - BODY_HEART_CENTER[1]) / BODY_HEART_SCALE,
    (z - BODY_HEART_CENTER[2]) / BODY_HEART_SCALE];
}

const arch1 = fromHeart(-.01, 1.29, -.20);
const arch2 = fromHeart(.16, 1.41, -.26);
const arch3 = fromHeart(.36, 1.43, -.34);
const pulmonaryFork: Point = [.32, .73, .19];
const rightHilum: Point = [-.51, .65, -.10];
const leftHilum: Point = [.60, .79, -.13];
const brachiocephalicFork: Point = [-.09, 1.18, .035];
const cavalJunction: Point = [-.23, 1.10, -.04];
const rightVenousAngle: Point = [-.29, 1.30, -.07];
const leftVenousAngle: Point = [.28, 1.30, -.05];
const aorticBifurcation: Point = [.073,-2.16,-.211];
const iliacConfluence: Point = [-.117,-2.12,-.137];

interface VesselPath {
  name: string;
  points: Point[];
  radii: number[]; // body units
  color: string;
  // Pulsation at the ostium gradually yields to the fixed thoracic attachments.
  attachment: 'chamber' | 'thorax' | 'epicardium';
}

const arterial = '#e47768';
const venous = '#799fd8';
const pulmonaryArtery = '#739ed0';
const pulmonaryVein = '#d58796';
const paths: VesselPath[] = [];
function add(name: string, points: Point[], radii: number[], color: string, attachment: VesselPath['attachment'] = 'thorax') {
  paths.push({ name, points, radii, color, attachment });
}

add('Aorta', [fromHeart(.078,.447,-.137), fromHeart(-.042,.79,-.173), fromHeart(-.062,1.12,-.195),
  arch1, arch2, arch3, fromHeart(.617,1.175,-.47), fromHeart(.59,.843,-.54),
  [.42,.44,-.21],[.23,.24,-.25],[.143,-.11,-.281],thoracicPorts.descendingAorta,
  [.102,-1.23,-.223],[.09,-1.77,-.233],aorticBifurcation],
  [.095,.109,.09,.077,.071,.066,.061,.056], arterial, 'chamber');
add('Truncus brachiocephalicus', [arch1,[.075,1.075,.064],brachiocephalicFork], [.058,.052,.046], arterial);
add('A. carotis communis dextra', [brachiocephalicFork,[-.133,1.31,.013],thoracicPorts.rightCarotid,[-.164,1.791,.013],[-.167,2.16,.022],[-.211,2.44,.04]], [.037,.029,.023,.008], arterial);
add('A. subclavia dextra', [brachiocephalicFork,[-.245,1.264,.008],thoracicPorts.rightSubclavian,[-.824,1.293,-.037],[-1.21,1.196,-.042],[-1.581,1.235,-.053]], [.042,.033,.024,.009], arterial);
add('A. carotis communis sinistra', [arch2,[.24,1.20,.006],thoracicPorts.leftCarotid,[.164,1.791,.013],[.167,2.16,.022],[.211,2.44,.04]], [.042,.031,.023,.008], arterial);
add('A. subclavia sinistra', [arch3,[.436,1.146,-.053],thoracicPorts.leftSubclavian,[.824,1.293,-.037],[1.21,1.196,-.042],[1.581,1.235,-.053]], [.043,.033,.024,.009], arterial);

add('V. cava superior et v. brachiocephalica dextra', [fromHeart(-.49,.52,-.22),[-.207,.60,.044],[-.246,.84,.010],cavalJunction,[-.255,1.19,-.042],rightVenousAngle],
  [.101,.093,.081,.066,.045], venous, 'chamber');
add('V. cava inferior', [fromHeart(-.46,.28,-.25),fromHeart(-.49,.03,-.39),
  [-.10,-.13,-.102],[-.121,-.28,-.093],thoracicPorts.inferiorCava,[-.169,-1.18,-.172],[-.176,-1.70,-.159],iliacConfluence], [.101,.091,.084,.075,.062], venous, 'chamber');
add('V. brachiocephalica sinistra', [cavalJunction,[.005,1.19,.083],leftVenousAngle], [.060,.051,.044],venous);
for (const [side, angle, jugular, subclavian] of [
  ['dextra', rightVenousAngle, thoracicPorts.rightJugular, thoracicPorts.rightSubclavianVein],
  ['sinistra', leftVenousAngle, thoracicPorts.leftJugular, thoracicPorts.leftSubclavianVein],
] as const) {
  const s = side === 'sinistra' ? 1 : -1;
  add('V. jugularis interna ' + side, [angle,jugular,[s*.22,1.69,-.09],[s*.205,2.04,-.066],[s*.239,2.33,-.075]], [.038,.028,.023,.008], venous);
  add('V. subclavia ' + side, [angle,subclavian,[s*1.044,1.265,-.101],[s*1.49,1.112,-.113]], [.042,.033,.023,.009], venous);
  add('A. iliaca communis ' + side, [aorticBifurcation,[s*.30,-2.29,-.19],[s*.424,-2.54,-.137],[s*.446,-2.9,-.06]], [.045,.040,.028,.010], arterial);
  add('V. iliaca communis ' + side, [iliacConfluence,[s*.286,-2.37,-.104],[s*.337,-2.61,-.012],[s*.34,-3.12,.047]], [.049,.042,.032,.012], venous);
}

add('Truncus pulmonalis et a. pulmonalis sinistra', [fromHeart(-.06,.42,.24), fromHeart(.025,.64,.35),
  fromHeart(.12,.82,.30),pulmonaryFork,[.43,.805,.072],[.525,.83,-.039],leftHilum], [.109,.119,.105,.083,.068,.057], pulmonaryArtery, 'chamber');
add('A. pulmonalis dextra', [pulmonaryFork,[.20,.76,-.047],[-.025,.745,-.164],[-.26,.70,-.15],rightHilum],
  [.077,.067,.061,.058], pulmonaryArtery);
for (const side of [-1, 1]) {
  const lung = side < 0 ? 'dextra' : 'sinistra';
  const hilum = side < 0 ? rightHilum : leftHilum;
  const upperBranch: Point = [side*.65,.83,-.17];
  const lowerBranch: Point = [side*.75,.33,-.21];
  add('Ramus superior ' + lung, [hilum,upperBranch,[side*.75,1.04,-.13],[side*.69,1.21,-.095]], [.048,.033,.017,.002], pulmonaryArtery);
  add('Ramus anterior superior ' + lung, [upperBranch,[side*.79,.93,-.044],[side*.91,1.02,.002]], [.028,.016,.002], pulmonaryArtery);
  add('Ramus inferior ' + lung, [hilum,[side*.69,.46,-.22],lowerBranch,[side*.83,.15,-.22],[side*.86,-.07,-.15]], [.050,.041,.029,.018,.002], pulmonaryArtery);
  add('Ramus basalis lateralis ' + lung, [lowerBranch,[side*.90,.27,-.09],[side*1.00,.10,-.014]], [.025,.014,.002], pulmonaryArtery);
  // Two separate posterior ostia per lung. Superior and inferior veins enter the left atrium.
  for (const upper of [true,false]) {
    const root = fromHeart(.35+side*.156, upper ? .58 : .36, upper ? -.446 : -.466);
    const y = upper ? .49 : .25;
    const tributary: Point = [side*.67,y+(upper?.09:-.06),-.18];
    const reach = tributary[0] - root[0];
    add('V. pulmonalis ' + (upper ? 'superior ' : 'inferior ') + lung,
      [root,[root[0]+.34*reach,y,-.135],[root[0]+.71*reach,y+.02,-.19],tributary,
        [side*.80,y+(upper?.32:-.30),-.108],[side*.82,y+(upper?.53:-.46),-.055]],
      [.061,.057,.049,.035,.017,.002], pulmonaryVein, 'chamber');
    add('V. segmentalis ' + (upper ? 'superior ' : 'basalis ') + lung,
      [tributary,[side*.82,y+(upper?.12:-.15),-.03],[side*.96,y+(upper?.22:-.22),.02]],
      [.030,.017,.002], pulmonaryVein);
  }
}

// Coronary ostia above the aortic valve join the detailed epicardial grooves.
const anterior = (x: number,y: number,lift = .02) => fromHeart(...heartAnterior(x,y,lift));
const lca = fromHeart(.14,.63,-.101);
add('A. coronaria sinistra', [lca,fromHeart(.204,.621,.022),fromHeart(.22,.59,.17),anterior(.13,.55,.025)],
  [.022,.021,.019], '#f0bf96', 'epicardium');
add('A. coronaria dextra', [fromHeart(-.143,.665,-.107),fromHeart(-.208,.612,.065),fromHeart(-.29,.576,.175),anterior(-.33,.535)],
  [.022,.020,.017], '#efb48f', 'epicardium');
add('Ramus coni arteriosi', [anterior(-.33,.535),anterior(-.25,.53),anterior(-.17,.48)],
  [.012,.010,.008], '#deb498', 'epicardium');
add('Ramus circumflexus', [anterior(.13,.55,.025),anterior(.32,.52),anterior(.54,.42),anterior(.70,.30),
  fromHeart(.78,.24,-.05),fromHeart(...heartPosterior(.67,.22,.018))], [.020,.016,.012,.006], '#deb498', 'epicardium');
add('Ramus marginalis sinister', [anterior(.54,.42),anterior(.60,.29),anterior(.66,.12),anterior(.65,-.07),anterior(.59,-.27)], [.012,.010,.006,.002], '#dfb39d', 'epicardium');
add('Sinus coronarius', [fromHeart(...heartPosterior(-.46,.36,.029)),fromHeart(-.50,.32,-.39),fromHeart(-.46,.29,-.27)],
  [.029,.033,.035], '#a79be0', 'epicardium');

export const thoracicVesselPaths: readonly VesselPath[] = paths;

// Fine, non-measured relief follows the long axis of the cardiac shell.
// It stays on the tissue as the camera turns and leaves the vessel walls smooth.
export const shadeCardiacTissue: MeshPhongMaterial['onBeforeCompile'] = shader => {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 epicardialPoint;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nepicardialPoint = position;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 epicardialPoint;')
    .replace('#include <color_fragment>', `#include <color_fragment>
      float s = epicardialPoint.x + .32*epicardialPoint.y + .33*epicardialPoint.z;
      float strand = 102.0*s + 3.4*sin(7.0*epicardialPoint.y + 5.0*epicardialPoint.x);
      float veinlets = sin(strand) * sin(strand*.52 + epicardialPoint.y*7.4);
      float relief = veinlets / (1.0 + fwidth(strand)*2.0);
      diffuseColor.rgb *= .98 + .095*relief;`);
};

export function buildThoracicVessels(coarse: boolean) {
  const deformable = paths.map(path => {
    const points = path.points.map(toHeart);
    const columns = coarse ? 8 : 16;
    const rows = Math.max(8, (points.length - 1) * (coarse ? 3 : 6));
    const geometry = makeVessel(points, path.radii.map(r => r / BODY_HEART_SCALE), rows, columns, false);
    geometry.name = path.name;
    const vertices = geometry.getAttribute('position');
    const rest = new Float32Array(vertices.array);
    const length = new CatmullRomCurve3(path.points.map(p => new Vector3(...p))).getLength();
    const fixed = Array.from({ length: rows+1 }, (_, row) => {
      const distance = length * row / rows;
      const pulmonaryInflow = path.name.startsWith('V. pulmonalis');
      const t = Math.max(0,Math.min(1,pulmonaryInflow ? (distance-.045)/.10 : (distance-.11)/.20));
      return path.attachment === 'thorax' ? 1 : path.attachment === 'epicardium' ? 0 : t*t*(3-2*t);
    });
    geometry.computeBoundingSphere();
    geometry.boundingSphere!.radius += .35;
    if (vertices instanceof BufferAttribute) vertices.setUsage(DynamicDrawUsage);
    return { geometry, rest, fixed, columns, path };
  });
  const surfaces: AnatomySurface[] = deformable.map(({geometry,path}) => ({geometry, color:path.color,
    coronary:path.attachment==='epicardium'}));
  let previous: number[] = [];
  function pose(scale: readonly number[]) {
    if (scale.every((v,i) => v === previous[i])) return;
    previous = [...scale];
    for (const {geometry, rest, fixed, columns, path} of deformable) {
      if (path.attachment === 'epicardium') continue;
      const vertices = geometry.attributes.position;
      const positions = vertices.array;
      for (let row=0; row<fixed.length; row++) {
        const weight = fixed[row];
        const x = 1+weight*(1/scale[0]-1), y=1+weight*(1/scale[1]-1), z=1+weight*(1/scale[2]-1);
        for (let col=0; col<columns; col++) {
          const i=(row*columns+col)*3;
          positions[i]=rest[i]*x; positions[i+1]=rest[i+1]*y; positions[i+2]=rest[i+2]*z;
        }
      }
      vertices.needsUpdate=true;
    }
  }
  return { surfaces, pose };
}
