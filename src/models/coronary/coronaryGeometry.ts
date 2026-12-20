import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Vector3 } from 'three';
import { buildHeartBase, heartAnterior, makeVessel, type Point } from '../../anatomy/geometry';

type XY = [number, number];
const xyz = (p: Point) => new Vector3(...p);
const surface = (x: number, y: number, lift: number) => xyz(heartAnterior(x, y, lift));
const curve = (points: Vector3[]) => new CatmullRomCurve3(points);
export const heart = buildHeartBase(true);
// Seat the pulmonary outflow below the epicardium before it emerges anteriorly.
heart[8].geometry.dispose();
heart[8].geometry = makeVessel([[.013,.135,.21],[.022,.31,.296],[.025,.48,.354],
  [.027,.644,.372],[.192,.87,.28],[.438,1.012,.12],[.704,.981,-.085],[.857,.951,-.208]],
  [.128,.192,.197,.153,.116],45,24);

// Local coordinates match the anterior interventricular groove in the atlas mesh.
// Radii are enlarged so the two cut surfaces remain readable on a phone.
const ladCoordinates: XY[] = [[.17,.52],[.216,.39],[.227,.23],[.225,.10],[.247,-.05],
  [.285,-.20],[.314,-.39],[.33,-.57],[.37,-.74],[.422,-.94]];
const lad = curve(ladCoordinates.map(([x,y], i) => surface(x,y,.081 - i*.006)));
const fork = .44;
const branchOrigin = lad.getPointAt(fork);
const diagonal = curve([branchOrigin, branchOrigin.clone().add(new Vector3(.082,-.028,-.008)),
  surface(.444,-.206,.048),surface(.526,-.295,.040),surface(.575,-.408,.030),
  surface(.593,-.51,.019),surface(.569,-.606,.013)]);
const leftMain = curve([new Vector3(.09,.57,-.05),new Vector3(.196,.59,.045),
  new Vector3(.245,.58,.147),lad.getPointAt(0)]);

export function arteryFrame(path: CatmullRomCurve3, t: number) {
  const center = path.getPointAt(t);
  const tangent = path.getTangentAt(t);
  const lateral = new Vector3(-tangent.y, tangent.x, 0).normalize();
  const front = new Vector3().crossVectors(tangent, lateral).normalize();
  return { center, lateral, front, tangent };
}

const smooth = (t: number) => {
  const n = Math.max(0, Math.min(1, t));
  return n*n*(3-2*n);
};
const mainRadius = (s: number) => (.074 - .051*s) * (1 - .45*smooth((s-.79)/.21));
const branchRadius = (s: number) => .032 - .021*s;
const lumen = .78;
// A continuous smooth mound on the patient's right (screen left) wall.
function plaqueDepth(s: number) {
  const u = (s-.296)/.115;
  return Math.abs(u) < 1 ? .69 * (1-u*u)**2 : 0;
}
interface Vessel {
  path: CatmullRomCurve3;
  radius: (s: number) => number;
  main: boolean;
}
const main: Vessel = { path: lad, radius: mainRadius, main: true };
const branch: Vessel = { path: diagonal, radius: branchRadius, main: false };

function patch(rows: number, cols: number, point: (s: number, v: number) => Vector3) {
  const vertices: number[] = [], indices: number[] = [];
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= cols; j++) {
      vertices.push(...point(i/rows, j/cols).toArray());
      if (i === rows || j === cols) continue;
      const a = i*(cols+1)+j, b = a+cols+1;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function wallPoint(vessel: Vessel, s: number, theta: number, radial: number, depth = 0) {
  const { center, lateral, front } = arteryFrame(vessel.path, s);
  const r = vessel.radius(s)*radial;
  return center.addScaledVector(lateral, r*(depth + (1-depth)*Math.cos(theta)))
    .addScaledVector(front, r*(1-depth)*Math.sin(theta));
}
const pi = Math.PI;
const mouthTop = fork-.017, mouthBottom = fork+.052, branchStart = .18;
function saddleEdge(top:boolean, v:number, r:number) {
  const s = top ? mouthTop : mouthBottom;
  if (v <= .5) return wallPoint(main,s,pi*(1.5+v),r);
  const a = wallPoint(main,s,2*pi,r), b = wallPoint(branch,branchStart,top ? 0 : pi,r);
  const t = (v-.5)*2;
  // Quadratic rounds the branch carina and upstream lip in the section plane.
  const control = a.clone().lerp(b,.52);
  control.x = a.x + .33*(b.x-a.x);
  control.y = top ? a.y+.13*(b.y-a.y) : b.y+.12*(a.y-b.y);
  return a.multiplyScalar((1-t)**2).addScaledVector(control,2*(1-t)*t).addScaledVector(b,t*t);
}
function saddle(r:number) {
  // One transfinite patch shares all four edges with the two cut tubes.
  const a0 = wallPoint(main,mouthTop,1.5*pi,r), a1 = wallPoint(main,mouthBottom,1.5*pi,r);
  const b0 = wallPoint(branch,branchStart,2*pi,r), b1 = wallPoint(branch,branchStart,pi,r);
  return patch(30,32,(u,v) => {
    const a = wallPoint(main,mouthTop+u*(mouthBottom-mouthTop),1.5*pi,r);
    const b = wallPoint(branch,branchStart,pi*(2-u),r);
    const boundary = saddleEdge(true,v,r).lerp(saddleEdge(false,v,r),u);
    const corners = a0.clone().lerp(a1,u).lerp(b0.clone().lerp(b1,u),v);
    return a.lerp(b,v).add(boundary).sub(corners);
  });
}
function vesselSection(vessel: Vessel, narrowed: boolean) {
  const start = vessel.main ? 0 : branchStart;
  const sideSpans = vessel.main ? [[0,mouthTop],[mouthBottom,1]] : [[start,1]];
  const wall = (s: number, a: number, r: number) => wallPoint(vessel,s,a,r);
  const segment = (start:number, end:number, a:number, b:number, r:number) =>
    patch(65,16,(u,v) => wall(start+u*(end-start),a+(b-a)*v,r));
  const lips = (theta: number, from: number, to: number) =>
    patch(60,2,(u,v) => wall(from+u*(to-from),theta,lumen+(1-lumen)*v));
  const inside = (s: number, a: number) =>
    wallPoint(vessel,s,a,lumen,narrowed && vessel.main ? plaqueDepth(s) : 0);
  const interior = [segment(start,1,pi,pi*1.5,lumen),
    ...sideSpans.map(([a,b])=>segment(a,b,1.5*pi,2*pi,lumen))];
  const outside = [segment(start,1,pi,1.5*pi,1),...sideSpans.map(([a,b])=>segment(a,b,1.5*pi,2*pi,1))];
  const edges = [lips(pi,start,1),...sideSpans.map(([a,b])=>lips(2*pi,a,b))];
  if (vessel.main) {
    interior.push(saddle(lumen));
    outside.push(saddle(1));
    for (const top of [true,false])
      edges.push(patch(24,2,(u,v)=>saddleEdge(top,.5+.5*u,lumen+v*(1-lumen))));
  }
  const roof = segment(0,1,0,pi,1);
  const deposits: {cap:BufferGeometry; face:BufferGeometry; core:BufferGeometry}[] = [];
  if (narrowed && vessel.main) {
    const along = (u:number) => .181 + .230*u;
    const cap = patch(60,26,(u,v) => inside(along(u),pi*(1+v)));
    // The observer sees the floor of the remaining lumen through the window.
    // The fibrous lining returns to normal along the opposite wall.
    const capColors:number[] = [];
    const liningTint = new Color('#153e46'), capTint = new Color('#c29c78');
    for (let i=0; i<=60; i++) {
      for (let j=0; j<=26; j++) {
        const amount = smooth(plaqueDepth(along(i/60))/.11)*(1-smooth(j/16));
        capColors.push(...liningTint.clone().lerp(capTint,amount).toArray());
      }
    }
    cap.setAttribute('color',new Float32BufferAttribute(capColors,3));
    const cut = (u:number, v:number) => {
      const s = along(u);
      const frame = arteryFrame(vessel.path,s);
      return frame.center.addScaledVector(frame.lateral, vessel.radius(s)*lumen*(-1+2*plaqueDepth(s)*v))
        .addScaledVector(frame.front,.0003);
    };
    const face = patch(60,9,cut);
    const core = patch(40,9,(u,v)=>{
      const a = .075 + .85*u;
      const point = cut(a,.18+.62*v*Math.sin(pi*u)**.45);
      return point.addScaledVector(arteryFrame(vessel.path,along(a)).front,.0005);
    });
    deposits.push({cap,face,core});
  }
  return {outside,interior,edges,roof,deposits};
}
export const sections = {
  healthy: vesselSection(main,false), stenosed: vesselSection(main,true), branch: vesselSection(branch,false),
};

function tube(points:Vector3[], radii:number[]) {
  return makeVessel(points.map(p=>p.toArray()),radii,Math.max(18,points.length*5),10,false);
}
const sideBranch = (points:XY[], radii:number[], lift=.020) =>
  tube(points.map(([x,y])=>surface(x,y,lift)),radii);
const outlet = (vessel:Vessel,s:number,right:boolean) => wallPoint(vessel,s,right ? -.48 : pi+.48,1.01);
export const trunk = tube(leftMain.points,[.056,.051,.049]);
export const circumflex = tube([lad.getPointAt(0),surface(.34,.48,.039),surface(.46,.412,.025),
  surface(.58,.353,.02),surface(.67,.26,.017),surface(.74,.167,.014)], [.038,.030,.019,.009]);
export const tributaries = [
  // Continue the right coronary from the right aortic sinus to the AV groove,
  // passing on the patient's right of the pulmonary outflow.
  tube([new Vector3(-.085,.62,-.11),new Vector3(-.23,.55,.06),
    surface(-.22,.49,.020),surface(-.4,.41,.020),surface(-.52,.26,.020),
    surface(-.60,.12,.020),surface(-.64,-.04,.020),surface(-.59,-.24,.020)],
    [.031,.028,.024,.018,.012,.005]),
  sideBranch([[-.5,.28],[-.38,.16],[-.34,.03],[-.37,-.09]],[.016,.009,.004]),
  sideBranch([[-.59,.12],[-.49,.01],[-.42,-.16],[-.46,-.26]],[.012,.008,.003]),
  sideBranch([[-.41,.40],[-.26,.35],[-.15,.26],[-.12,.20]],[.012,.008,.002]),
  tube([outlet(main,.53,false),surface(.175,-.29,.029),surface(.081,-.363,.024),
    surface(-.033,-.452,.018),surface(-.108,-.575,.01)],[.019,.013,.006,.002]),
  sideBranch([[.079,-.36],[.018,-.31],[-.108,-.30],[-.206,-.36]],[.009,.006,.002]),
  tube([outlet(main,.74,true),surface(.397,-.662,.018),surface(.455,-.766,.012),surface(.459,-.852,.008)],[.013,.007,.002]),
  tube([outlet(branch,.58,true),surface(.62,-.32,.021),surface(.665,-.366,.012),surface(.671,-.425,.009)],[.012,.007,.002]),
  tube([outlet(branch,.76,false),surface(.51,-.52,.023),surface(.475,-.61,.014),surface(.464,-.668,.009)],[.010,.006,.002]),
  sideBranch([[.58,.35],[.57,.25],[.606,.157],[.63,.095]],[.015,.008,.003]),
];

// Normalized travel phase traverses the same trunk before either destination.
// Arc length determines travel time; a short blended interval guides tracers
// through the branch ostium instead of teleporting onto a new centerline.
export interface FlowSample { point: Vector3; radius: number }
export function sampleFlow(distance: number, toBranch:boolean, narrowed:boolean, lane:number): FlowSample {
  const mainEnd = toBranch ? fork : 1;
  const upstream = mainEnd*lad.getLength();
  const onBranch = toBranch && distance > upstream;
  const vessel = onBranch ? branch : main;
  const s = onBranch ? Math.min(1,(distance-upstream)/diagonal.getLength()) : Math.min(mainEnd,distance/lad.getLength());
  const f = arteryFrame(vessel.path,s);
  const radius = vessel.radius(s)*lumen;
  const d = !onBranch && narrowed ? plaqueDepth(s) : 0;
  const blend = onBranch ? smooth(s/.1) : toBranch ? smooth((fork-s)/.06) : 1;
  const x = d + (1-d)*lane*blend;
  // Tracer diameter follows residual clearance at the eccentric narrowing.
  return {point:f.center.addScaledVector(f.lateral,radius*x),radius:radius*(1-d)};
}
export const pathLengths = { main:lad.getLength(), diagonal:fork*lad.getLength()+diagonal.getLength() };

export const coronaryFraming: Record<'heart'|'section',{target:Point;height:number}> = {
  heart:{target:[.045,.29,.16],height:3.04},
  section:{target:[.343,-.120,.466],height:1.04},
};
export const coronaryLabels: {id:string;label:string;position:Point}[] = [
  {id:'left-main',label:'Arteria coronaria sinistra (sol koroner arter)',position:leftMain.getPointAt(.65).toArray()},
  {id:'lad',label:'Ramus interventricularis anterior (ön interventriküler dal, LAD)',position:lad.getPointAt(.31).toArray()},
  {id:'myocardium',label:'Myocardium (kalp kası)',position:heartAnterior(.54,-.40,.004)},
];
