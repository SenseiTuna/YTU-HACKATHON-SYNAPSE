import type {Mechanism} from './types.ts';
import * as T from 'three';

type P = Mechanism['center'];
type XY = [number,number];
type Update = (t:number)=>void;
const {cos,sin,sqrt,abs,exp,PI}=Math;
const smooth=T.MathUtils.smoothstep;
const mm=(x:number,y:number,z:number)=>new T.Vector3(x*.001,y*.001,z*.001);
const bell=(x:number,y:number,rx:number,ry:number)=>exp(-(x*x/(rx*rx)+y*y/(ry*ry)));
const left=(id:string)=>id.endsWith('M');
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);

// Posterior dissection. FJ3309 ends at the lambdoid suture. The head
// continuation is an illustrative occipitofrontalis / galeal layer above
// the measured occipital contour, not another atlas or an inferred lesion.
// Rows: level above the floor, transverse radius, posterior radius (mm).
const crown=new T.CatmullRomCurve3([
  [1576,65,85],[1584,68,92],[1596,71,99],[1613,74,105],
  [1630,75,108],[1646,72,107],[1661,65,100],[1676,54,84],
  [1687,40,62],[1694,25,39],[1697.5,12,18.6],[1698.5,.45,.68],
].map(([y,x,z])=>V(x,y,z)));

function scalpPoint(u:number,a:number){
  const r=crown.getPoint(u);
  // Blend the inferior rim into the nuchal insertion measured across
  // FJ3309 and the two trapezius surfaces at y=1574 mm.
  const edge=exp(-((u/.063)**2));
  const x=sin(a)*(r.x-5*edge);
  const y=r.y-2*edge;
  const tension=smooth(y,1571,1585)*(1-smooth(y,1621,1639));
  const belly=tension*smooth(abs(a),.13,.29)*(1-smooth(abs(a),1.09,1.34));
  const rim=-31-59*sqrt(Math.max(0,1-(x/61)**2));
  // Measured occipital prominences and inferior lateral ridges of
  // FJ3309. Keep the galea outside the bone and project the nerves anew.
  const relief=2.75*bell(x+38,y-1633,13,11)+2.94*bell(x+56,y-1611,11,13)
    +1.48*bell(x-38,y-1633,13,11)+6.2*bell(x+57,y-1580,8,5.7)+2.8*bell(x-56,y-1580,8,5.7);
  const z=T.MathUtils.lerp(-18-r.z*cos(a)-2.7*belly,rim,edge)-relief;
  return {x,y,z,belly};
}

function scalp(root:T.Group){
  const p:number[]=[],ix:number[]=[],rgb:number[]=[];
  const lateral=104,rows=68, stride=lateral+1;
  const tendon=new T.Color(0xd9bfa4), fibres=new T.Color(0xb45945);
  for(let i=0;i<=rows;i++)for(let j=0;j<=lateral;j++){
    const u=i/rows,a=(j/lateral-.5)*PI;
    const {x,y,z,belly}=scalpPoint(u,a);
    const band=.034*cos(91*a-6*u)+.05*sin(137*a+4*u)+.023*cos(31*a+19*u);
    const w=(.95+band)*(.89+.11*cos(a))*(1-.14*smooth(u,.79,1));
    const tint=tendon.clone().lerp(fibres,belly).multiplyScalar(w);
    const k=i*stride+j;
    p.push(x*.001,y*.001,z*.001);rgb.push(tint.r,tint.g,tint.b);
    if(i&&j)ix.push(k-stride-1,k-1,k,k-stride-1,k,k-stride);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setIndex(ix);g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.68});
  const cover=new T.Mesh(g,mat);
  cover.name='Occipital bellies and galea';root.add(cover);return cover;
}

// Shade intact tissue at its native vertices. Colour is a report of
// tenderness / pressure, and does not change the anatomy or muscle length.
function distribution(m:T.Mesh,scalp:boolean):Update{
  const id=m.name;
  const g=m.geometry,p=g.getAttribute('position'),n=p.count;
  const base=new Float32Array(3*n),delta=new Float32Array(3*n);
  const material=m.material as T.MeshStandardMaterial;
  const tint=new T.Color(scalp?0xd98a4e:0xf2b360);
  const color=new T.Color(),origin=new T.Color(
    id.includes('1521')?0xb55749:id.includes('1545')?0x9c4c47:0x944540);
  const prior=g.getAttribute('color');
  for(let i=0;i<n;i++){
    const x=1000*p.getX(i),l=abs(x),y=1000*p.getY(i),z=1000*p.getZ(i);
    const offset=x>0?1:-1;
    if(scalp)color.setRGB(prior.getX(i),prior.getY(i),prior.getZ(i));
    else {
      const cross=left(id)?x:-x;
      const w=cross+.0025*(y-1570)**2;
      const grain=.033*sin(w*1.93+z*.14)+.045*sin(.94*w+z*.4)+.027*cos(.6*w+y*.19);
      const aponeurosis=id.includes('1521')?
        .64*(1-smooth(l,0,12))+.22*smooth(y,1564,1581):.28*smooth(y,1543,1573);
      color.copy(origin).lerp(new T.Color(0xdbc1a6),aponeurosis).multiplyScalar(.94+grain);
    }
    color.toArray(base,i*3);
    const weight=scalp?
      (.93*bell(l-32,y-1612-2*offset,24,20)+.49*bell(l-56,y-1602,21,20)):
      (.96*bell(l-23,y-1550-2*offset,19,26)+.61*bell(l-41,y-1556,17,22)+
        .42*bell(l-33,y-1513,17,29))*smooth(-z,26,62);
    tint.clone().sub(color).multiplyScalar(Math.min(1,weight)).toArray(delta,i*3);
  }
  material.vertexColors=true;material.color.setHex(0xffffff);material.needsUpdate=true;
  const c=new T.BufferAttribute(base.slice(),3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('color',c);
  return t=>{
    const gain=scalp?smooth(t,.43,.78)*(1-.91*smooth(t,.8,1)):
      smooth(t,.025,.245)*(1-.85*smooth(t,.66,1));
    for(let i=0;i<base.length;i++)c.array[i]=base[i]+gain*delta[i];
    c.needsUpdate=true;
  };
}

// Intersect the supplied posterior muscles, occipital bone and galea.
// The sensory projections follow the exposed surfaces at this scale.
// The deep end dives into the nuchal tissue, without a fabricated spinal cord.
function posteriorSurface(parts:T.Mesh[]){
  const ray=new T.Raycaster(V(0,0,-.25),V(0,0,1),0,.34);
  const hits:T.Intersection[]=[];
  for(const m of parts)m.updateMatrixWorld(true);
  return (x:number,y:number,lift:number)=>{
    hits.length=0;
    ray.ray.origin.set(.001*x,.001*y,-.25);
    ray.intersectObjects(parts,false,hits);
    if(!hits.length)throw Error('Missing posterior surface at '+x+', '+y);
    return hits[0].point.clone().addScaledVector(ray.ray.direction,-.001*lift);
  };
}

type Branch = {path:XY[]; ends:[number,number]; widths:[number,number]; dive?:boolean};
const routes:Branch[]=[
  // Occipital afferent, then contributions from adjacent soft tissues.
  {path:[[34,1659],[30,1641],[32,1624],[26,1604],[25,1594],[21,1581],
    [20,1571],[17,1558],[12,1548],[11,1537]],ends:[0,1],widths:[.22,1.32],dive:true},
  {path:[[55,1644],[49,1632],[44,1622],[39,1614],[26,1604]],ends:[0,.45],widths:[.15,.88]},
  {path:[[9,1646],[15,1636],[17,1627],[24,1614],[26,1604]],ends:[.02,.45],widths:[.18,.76]},
  {path:[[43,1650],[41,1639],[36,1633],[32,1624]],ends:[.015,.285],widths:[.14,.63]},
  {path:[[10,1622],[13,1612],[19,1605],[25,1594]],ends:[.2,.535],widths:[.19,.7]},
  {path:[[60,1611],[49,1609],[41,1601],[32,1596],[25,1594]],ends:[.15,.535],widths:[.21,.86]},
  {path:[[51,1625],[53,1617],[49,1609]],ends:[.12,.3],widths:[.13,.45]},
  {path:[[36,1573],[30,1579],[21,1581]],ends:[.4,.65],widths:[.23,.72]},
  {path:[[32,1529],[30,1541],[25,1552],[17,1558]],ends:[.415,.8],widths:[.25,.88]},
  {path:[[8,1568],[12,1564],[17,1558]],ends:[.58,.8],widths:[.17,.6]},
  {path:[[34,1555],[30,1559],[25,1552]],ends:[.5,.715],widths:[.18,.62]},
  {path:[[28,1511],[25,1521],[25,1532],[20,1543],[12,1548]],ends:[.44,.88],widths:[.15,.81]},
  {path:[[14,1521],[16,1529],[20,1543]],ends:[.54,.815],widths:[.16,.52]},
  {path:[[22,1527],[26,1535],[30,1541]],ends:[.51,.56],widths:[.14,.46]},
];

// One indexed mesh for both branching trees. Phase increases from the
// peripheral endings toward the upper neck. Collateral branches share
// their junction position and phase with the parent trunk.
function afferents(root:T.Group,project:ReturnType<typeof posteriorSurface>){
  const pos:number[]=[],indices:number[]=[],time:number[]=[],gain:number[]=[];
  const sides=9;
  for(const sign of [-1,1])for(const branch of routes){
    const {path,widths,ends}=branch;
    const curve=new T.CatmullRomCurve3(path.map(([x,y])=>V(
      sign*(x+.72*sin(.16*y+sign)+.54*sin(.37*x)),y+.85*cos(.28*x+sign),0)));
    const count=6*(path.length-1);
    const centers:T.Vector3[]=[],radii:number[]=[];
    for(let i=0;i<=count;i++){
      const u=i/count;
      const q=curve.getPoint(u);
      const r=T.MathUtils.lerp(widths[0],widths[1],u**.8);
      const sink=branch.dive?10*smooth(u,.856,1):0;
      centers.push(project(q.x,q.y,.58+r*.67-sink));
      radii.push(r*.001);
    }
    const start=pos.length/3;
    for(let i=0;i<=count;i++){
      const u=i/count;
      const tangent=centers[Math.min(i+1,count)].clone().sub(centers[Math.max(0,i-1)]).normalize();
      const n=tangent.clone().cross(V(0,0,-1)).normalize(),b=tangent.clone().cross(n);
      for(let j=0;j<sides;j++){
        const a=j*2*PI/sides;
        const pt=centers[i].clone().addScaledVector(n,radii[i]*cos(a)).addScaledVector(b,radii[i]*sin(a));
        pos.push(pt.x,pt.y,pt.z);
        time.push(T.MathUtils.lerp(ends[0],ends[1],u));
        gain.push(.86+.11*cos(a*3+.33*sin(i*.2)));
        if(i){
          const k=start+i*sides+j,l=start+i*sides+(j+1)%sides;
          indices.push(k-sides,l-sides,k,l-sides,l,k);
        }
      }
    }
    for(let j=1;j<sides-1;j++)indices.push(start,start+j+1,start+j);
  }
  const g=new T.BufferGeometry();
  const rgb=new T.Float32BufferAttribute(new Float32Array(pos.length),3).setUsage(T.DynamicDrawUsage);
  g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',rgb);g.computeVertexNormals();
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.44,side:T.DoubleSide});
  const tree=new T.Mesh(g,m);tree.name='Upper cervical sensory projections';root.add(tree);
  const idle=new T.Color(0xd8b580),active=new T.Color(0x318e8d);
  const front=new T.Color(0xffedb8),color=new T.Color();
  return (t:number)=>{
    const along=(t-.25)/.408;
    const traffic=smooth(t,.19,.32)*(1-smooth(t,.69,.82));
    const residual=smooth(t,.25,.47)*(1-smooth(t,.78,.98));
    for(let k=0;k<time.length;k++){
      const lag=along-time[k];
      const pulse=traffic*(1-smooth(Math.min(abs(lag),abs(lag-.27),abs(lag-.54)),.008,.084));
      color.copy(idle).lerp(active,residual*smooth(lag,-.2,.015)).lerp(front,pulse)
        .multiplyScalar(gain[k]*(1+.22*pulse));
      rgb.setXYZ(k,color.r,color.g,color.b);
    }
    rgb.needsUpdate=true;
  };
}

function build(root:T.Group,parts:ReadonlyMap<string,T.Mesh>){
  const sources:T.Mesh[]=[],updates:Update[]=[];
  for(const id of ['FJ3309','FJ1521','FJ1521M','FJ1545','FJ1545M','FJ1538','FJ1538M']){
    const m=parts.get(id);
    if(!m)throw Error('Missing neck surface '+id);
    root.add(m);sources.push(m);
    if(id!=='FJ3309')updates.push(distribution(m,false));
  }
  const galea=scalp(root);
  sources.push(galea);updates.push(distribution(galea,true));
  updates.push(afferents(root,posteriorSurface(sources)));
  const set=(t:number)=>{for(const fn of updates)fn(t)};
  set(0);
  return set;
}

const point=(x:number,y:number,z:number):P=>mm(x,y,z).toArray();

export const mechanism:Mechanism = {
  atlas:true,kind:'function',
  title:['Perikraniyal hassasiyet ve ağrı sinyalleri','Pericranial tenderness and pain signalling'],
  note:[
    'Gerilim tipi baş ağrısı çok etkenlidir. Atlasın ense kasları ve oksipital kemiği üzerine eklenen saçlı deri katmanı ve duyu yolları temsilîdir. Renkler hasar veya kasılma ölçüsü değildir.',
    'Tension-type headache is multifactorial. The scalp layer and sensory pathways over the atlas neck muscles and occipital bone are illustrative. Colour does not measure injury or muscle contraction.',
  ],
  sources:[
    ['International Headache Society · ICHD-3','https://ichd-3.org/2-tension-type-headache/'],
    ['Bendtsen & Fernández-de-la-Peñas · Role of muscles','https://pubmed.ncbi.nlm.nih.gov/21735049/'],
    ['Current Pain and Headache Reports · Peripheral and central mechanisms','https://pubmed.ncbi.nlm.nih.gov/37889466/'],
    ['NCBI Bookshelf · Occipital anatomy','https://www.ncbi.nlm.nih.gov/books/NBK541093/'],
  ],
  eye:[0,.045,-1],center:[0,1.531,-.069],size:[.269,.342],
  steps:[
    {at:0,title:['Ense ve başın arka yüzü','Posterior neck and scalp'],
      text:['İki yandaki trapez kasları kafatasının tabanına uzanır. İnce dallar, yüzeyel dokulardan duyu taşıyan lifleri temsil eder.',
        'The upper trapezius muscles reach the base of the skull. Fine branches represent sensory fibres from superficial tissues.'],
      point:point(21,1570,-86)},
    {at:.245,title:['Basıya hassasiyet','Tenderness to pressure'],
      text:['Bazı kişilerde ense ve baş çevresindeki yumuşak dokular basıya daha duyarlıdır. Sıcak renkler bu örnekte hassas bölgeleri gösterir.',
        'Some people have greater tenderness to pressure in the soft tissues of the head and neck. Warm colours mark tender areas in this example.'],
      point:point(-25,1552,-73.1)},
    {at:.51,title:['Duyusal iletim','Sensory input'],
      text:['Doku duyarlılığı artarsa duyu uçlarından üst boyun düzeyine daha fazla sinyal ulaşabilir. Hareket bir olası iletim yolunu gösterir.',
        'Increased sensitivity may lead to greater sensory input from nerve endings to the upper cervical region. The moving bands illustrate one possible route.'],
      point:point(21.39,1573.51,-88.62)},
    {at:.77,title:['İki taraflı baskı hissi','Bilateral pressure'],
      text:['Beyin ve omurilikte ağrı sinyallerinin işlenişi de duyarlılığı etkileyebilir. İki yandaki renk, kişinin tarif ettiği baskı hissini örnekler.',
        'Pain processing in the brain and spinal cord can also influence sensitivity. Colour on both sides illustrates a reported feeling of pressure.'],
      point:point(-36,1614,-112.4)},
    {at:1,title:['Baskının hafiflemesi','Pressure eases'],
      text:['Bu örnekte duyarlılık ve baskı hissi azalır. Dokuların biçimi değişmedi. Ağrı tek bir kasın gerginliğiyle açıklanamaz.',
        'In this example, tenderness and pressure ease without any change in tissue shape. Tension in one muscle alone cannot explain the headache.'],
      point:point(25,1552,-73.2)},
  ],
  build,
};
