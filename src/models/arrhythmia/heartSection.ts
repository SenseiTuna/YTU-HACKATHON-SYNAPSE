import {
  BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, TubeGeometry, Vector3,
} from 'three';

export type Point = [number, number, number];
export type Side = 'right' | 'left';
type Layer = 'outer' | 'inner' | 'cut';
type Row = [y: number, lateral: number, septal: number, thickness: number, depth: number];
const plane = .18;
const gate = .17;

// From apex to roof, in patient coordinates projected into the anterior view.
// The left ventricle forms the apex. Both chambers on each side share an AV inlet.
const profiles: Record<Side, Row[]> = {
  right: [
    [-1.13, .27, .28, .005, .01], [-1.04, .02, .25, .042, .14],
    [-.80, -.37, .18, .09, .31], [-.49, -.70, .09, .104, .40],
    [-.17, -.87, .016, .095, .45], [.05, -.88, -.01, .11, .43],
    [gate, -.83, -.032, .154, .42], [.31, -.88, -.042, .070, .42],
    [.56, -.91, -.07, .066, .42], [.77, -.85, -.096, .069, .34],
    [.90, -.73, -.17, .067, .24], [.976, -.52, -.35, .04, .11],
    [.992, -.43, -.429, .0002, .001],
  ],
  left: [
    [-1.36, .47, .469, .0002, .001], [-1.29, .57, .32, .075, .12],
    [-1.12, .68, .263, .142, .24], [-.83, .81, .183, .164, .35],
    [-.53, .91, .106, .172, .47], [-.18, .949, .017, .163, .51],
    [.04, .894, -.012, .132, .47], [gate, .80, -.032, .143, .43],
    [.32, .861, -.042, .069, .44], [.53, .867, -.066, .062, .42],
    [.70, .79, -.086, .063, .34], [.82, .65, -.04, .060, .27],
    [.90, .48, .07, .054, .16], [.946, .285, .284, .0002, .001],
  ],
};

function clamp(value: number) { return Math.max(0, Math.min(1, value)); }
function blend(a: number, b: number, u: number) { return a + (b - a) * u; }
function smooth(a: number, b: number, val: number) {
  const t = clamp((val - a) / (b - a));
  return t * t * (3 - 2 * t);
}
function sample(side: Side, y: number): Row {
  const rows = profiles[side];
  const index = rows.findIndex(row => row[0] >= y);
  if (index <= 0) return rows[index < 0 ? rows.length - 1 : 0];
  const a = rows[index - 1], b = rows[index];
  const u = (y - a[0]) / (b[0] - a[0]);
  const previous = rows[Math.max(0, index - 2)], next = rows[Math.min(rows.length - 1, index + 1)];
  return a.map((n, i) => {
    const d = b[i] - n;
    // Monotone Hermite slopes prevent the cavity crossing a wall near either pole.
    const gradient = (value: number) => Math.sign(d) * Math.min(Math.abs(d) * 2, Math.max(0, value * Math.sign(d)));
    const s1 = gradient((b[i] - previous[i]) / (b[0] - previous[0]) * (b[0] - a[0]));
    const s2 = gradient((next[i] - n) / (next[0] - a[0]) * (b[0] - a[0]));
    return n + d * u * u * (3 - 2 * u) + s1 * u * (1-u) ** 2 + s2 * u * u * (u-1);
  }) as Row;
}
function surface(side: Side, y: number, angle: number, inside: number): Point {
  const [, lateral, septal, thick, depth] = sample(side, y);
  const width = Math.abs(lateral-septal), sign = side === 'right' ? -1 : 1;
  const external = Math.min(thick, width * .29);
  const septalWall = Math.min(width * .28, (y < gate ? .087 : .032) * (side === 'left' ? .95 : .8));
  const edge = lateral - sign * external * inside;
  const mid = septal + sign * septalWall * inside;
  const c = Math.cos(angle), s = Math.sin(angle);
  const back = depth * (side === 'left' && y > gate ? 1.15 : 1);
  // Small ridges within the concave posterior walls catch the key light on rotation.
  const texture = (.013*Math.sin(12*angle + y*13) + .008*Math.sin(19*angle - y*23)) * s * inside;
  return [
    blend(mid, edge, (1+c)*.5),
    y,
    plane - (back * (inside ? .79 : 1.32) - texture) * s - inside * .034
      + .024*c*Math.sin(3*y) - .10 * smooth(.7,.98,y) - .12 * smooth(-.88,-1.36,y),
  ];
}

const bodyColor = {
  right: { outer: '#326678', inner: '#174956', cut: '#74a7aa' },
  left:  { outer: '#555581', inner: '#39335f', cut: '#b59fc7' },
};
interface Vertex { p:Point; tint:Color; inside:number; }
function sectionGrid(uCount:number, vCount:number, at:(u:number,v:number) => Vertex, side:Side, valve?: (p:Point,index:number)=>Point) {
  const points:number[] = [], colors:number[] = [], indices:number[] = [];
  const targets = Array.from({length:7}, () => [] as number[]);
  for (let v=0; v<=vCount; v++) for (let u=0; u<=uCount; u++) {
    const { p, tint, inside } = at(u/uCount, v/vCount);
    points.push(...p); colors.push(tint.r,tint.g,tint.b);
    const deltas = deformation(side,p,inside);
    if (valve) {
      const extra = valve(p, u);
      const closed:Point=[p[0]+extra[0],p[1]+extra[1],p[2]+extra[2]];
      const residual=deformation(side,closed,inside)[0];
      for (let k=0;k<3;k++) deltas[0][k] = residual[k]+extra[k];
    }
    deltas.forEach((delta,i) => targets[i].push(...delta));
    if (u<uCount && v<vCount) {
      const a=v*(uCount+1)+u, b=a+1, c=a+uCount+1, d=c+1;
      indices.push(a,b,c,b,d,c);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(points,3));
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  g.setIndex(indices); g.computeVertexNormals();
  g.morphTargetsRelative=true;
  g.morphAttributes.position=targets.map(t=>new Float32BufferAttribute(t,3));
  return g;
}
function deformation(side:Side, [x,y,z]:Point, inside:number): Point[] {
  const [,lat,sep]=sample(side,y), center=(lat+sep)/2;
  const vent=1-smooth(.04,.30,y), upper=smooth(.12,.40,y);
  const distance=x-center, dx=(-(x-sep)*.22 - distance*.39*inside)*vent;
  const rise= Math.max(0, .16-y)*(.13 + .10*inside)*vent;
  const squeeze:Point=[dx, rise, (plane-z)*(.17+.19*inside)*vent];
  const unfilled:Point=[dx*.34,rise*.23, squeeze[2]*.28];
  const atrial:Point=[(-(x-sep)*.15-distance*.32*inside)*upper, (.20-y)*.23*upper, (plane-z)*.29*upper];
  const theta=Math.atan2(y-.59, distance);
  const a=theta*3 + 4*z + (side==='left'?2.2:0);
  const b=theta*5 - 3.1*y + (side==='right'?1.4:0);
  const env=upper*.052*smooth(.018,.15,Math.abs(x-sep));
  const wave=(v:number, phase:number):Point=>[Math.cos(theta)*env*v, Math.sin(theta)*env*v, env*.37*phase];
  return [squeeze,unfilled,atrial,wave(Math.sin(a),Math.cos(a)),wave(Math.cos(a),Math.sin(a)),wave(Math.sin(b)*.65,0),wave(Math.cos(b)*.65,0)];
}
export function chamberParts(side:Side, atrium:boolean) {
  const rows=profiles[side], low=atrium?gate:rows[0][0], high=atrium?rows[rows.length-1][0]:gate;
  const result = [];
  for (const layer of ['outer','inner','cut'] as Layer[]) {
    const color = new Color(bodyColor[side][layer]);
    const strips = layer === 'cut' ? [0, Math.PI] : [0];
    for (const edge of strips) {
      const geometry=sectionGrid(layer==='cut'?8:32,atrium?29:40,(u,v)=>{
        const y=blend(low,high,v);
        const inside=layer==='cut'?u:layer==='inner'?1:0;
        const angle=layer==='cut'?edge:u*Math.PI;
        const p=surface(side,y,angle,inside);
        if(layer==='cut') p[2]+=.022*Math.sin(u*Math.PI);
        const thread=layer==='cut' ? Math.sin(u*21+y*16) * .11 + Math.sin(y*76 + u*9)*.057 : .12*Math.sin(8*angle + y*9) + .065*Math.sin(19*angle - y*21);
        const tint=color.clone().multiplyScalar(.94+thread);
        return {p,tint,inside};
      },side);
      result.push({geometry,layer});
    }
  }
  return result;
}
export function attachMorphs(g:BufferGeometry, side:Side, inside=1) {
  const points=g.getAttribute('position');
  const targets=Array.from({length:7},()=>[] as number[]);
  for(let i=0;i<points.count;i++) {
    const p:Point=[points.getX(i),points.getY(i),points.getZ(i)];
    deformation(side,p,inside).forEach((delta,k)=>targets[k].push(...delta));
  }
  g.morphTargetsRelative=true;
  g.morphAttributes.position=targets.map(t=>new Float32BufferAttribute(t,3));
  return g;
}
export function tube(points:Point[], r:number, length=30, ring=8) {
  return new TubeGeometry(new CatmullRomCurve3(points.map(p=>new Vector3(...p))),length,r,ring,false);
}

export function trabeculae(side:Side) {
  return Array.from({length:13},(_,i)=>{
    const high = -.06-(i%4)*.05, low = (side==='right'?-.90:-1.08) + (i%3)*.08;
    const start=.35+i*.192;
    const points:Point[]=Array.from({length:11},(_,j)=>{
      const t=j/10;
      const p=surface(side,blend(low,high,t), Math.min(3.09,Math.max(.12,start+.33*Math.sin(2*t+i*.4))),1);
      p[2]+=.003;
      return p;
    });
    return attachMorphs(tube(points,.009+(i%3)*.002,16,6),side);
  });
}
export function leaflets(side:Side) {
  const xEnds=valveHinges(side);
  const center=(xEnds[0]+xEnds[1])/2;
  return xEnds.map((x,edge)=>{
    const sign=edge===0?1:-1;
    const tint=new Color(side==='right'?'#adc8be':'#c9c1df');
    return sectionGrid(9,10,(u,v)=>{
      const reach=.09+.04*Math.sin(v*Math.PI);
      return {p:[x+sign*u*reach, gate-.24*u+.04*Math.cos(v*Math.PI), blend(.12,-.25,v)+.018*Math.sin(Math.PI*u)] as Point, inside:1, tint};
    },side,(p,u)=>[(center-x)*u/9 - sign*Math.abs(p[0]-x),.275*u/9,0]);
  });
}
function valveHinges(side: Side): [number, number] {
  // Hinges at the inner rim of each cut orifice at gate height.
  return side === 'right' ? [-.684, -.102] : [.051, .66];
}
export function valveSupports(side:Side) {
  const [left,right]=valveHinges(side), center=(left+right)/2;
  const hinges=[left,right];
  const annulus=Array.from({length:19},(_,i):Point=>{
    const angle=Math.PI*i/18;
    return [center+(right-left)*.5*Math.cos(angle),gate+.015*Math.sin(angle*2),.12-.37*Math.sin(angle)];
  });
  const ring=attachMorphs(tube(annulus,.024,22,8),side);
  const pillars=[], cords=[];
  for (const [edge,hinge] of hinges.entries()) {
    const sign=edge===0?1:-1;
    const lateral=edge===(side==='right'?0:1);
    const root=surface(side,side==='right'?-.575:-.735,lateral?.67:2.45,1);
    const tip:Point=[hinge+sign*.135,-.35,-.060];
    const belly:Point=[blend(root[0],tip[0],.54),blend(root[1],tip[1],.47),blend(root[2],tip[2],.60)];
    const pillar=tube([root,belly,tip],.045,12,8);
    const axis=new CatmullRomCurve3([root,belly,tip].map(p=>new Vector3(...p)));
    const pos=pillar.getAttribute('position'), v=new Vector3();
    for(let i=0;i<pos.count;i++) {
      const u=Math.floor(i/9)/12;
      const c=axis.getPointAt(u);
      v.fromBufferAttribute(pos,i).sub(c).multiplyScalar(.12+.88*Math.sin((.30+.70*u)*Math.PI)).add(c);
      pos.setXYZ(i,v.x,v.y,v.z);
    }
    pillar.computeVertexNormals();
    pillars.push(attachMorphs(pillar,side));
    // Each mitral papillary muscle supplies both leaflets in its own sector.
    // Use actual free-edge vertices, including the leaflet's closure morph.
    const insertions = side==='left' ? hinges : [hinge,hinge];
    for(const [i,attachment] of insertions.entries()) {
      const v=side==='left' ? (edge===0?.1:.5) : (i===0?.1:.5);
      const reach=.09+.04*Math.sin(v*Math.PI);
      const end:Point=[attachment+Math.sign(center-attachment)*reach,gate-.24+.04*Math.cos(v*Math.PI),blend(.12,-.25,v)];
      const mid:Point=[blend(tip[0],end[0],.5),blend(tip[1],end[1],.5),blend(tip[2],end[2],.5)];
      const chord=attachMorphs(tube([tip,mid,end],.0055,9,5),side);
      // attachMorphs installs all seven position targets on this geometry.
      const close=chord.morphAttributes.position![0];
      for(let i=0;i<close.count;i++) {
        const u=Math.floor(i/6)/9;
        const base=chord.getAttribute('position'), dx=(center-end[0])*u, dy=.275*u;
        const displaced:Point=[base.getX(i)+dx,base.getY(i)+dy,base.getZ(i)];
        const delta=deformation(side,displaced,1)[0];
        close.setXYZ(i,delta[0]+dx,delta[1]+dy,delta[2]);
      }
      cords.push(chord);
    }
  }
  return {ring,pillars,cords};
}
