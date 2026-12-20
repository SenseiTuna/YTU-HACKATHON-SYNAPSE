import { BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, LatheGeometry, MathUtils, SphereGeometry, TubeGeometry, Vector2, Vector3 } from 'three';

type Point = [number, number, number];
type Route = CatmullRomCurve3;
const curve = (...p: Point[]) => new CatmullRomCurve3(p.map(v => new Vector3(...v)));
const fork: Point = [-.76,.35,0];
const inlet = curve([-.86,1.48,0],[-.83,.97,0],[-.79,.59,0],fork);
const open = curve(fork,[-1.02,.07,0],[-1.26,-.36,0],[-1.43,-.78,0]);
const distal = curve(fork,[-.53,.08,0],[-.35,-.26,.01],[-.17,-.60,.03],[.05,-.86,.05]);
const airway = curve([.61,1.46,.03],[.58,.96,.02],[.61,.48,.02],[.7,-.06,.02],[.64,-.47,.02]);
const airL = curve([.64,-.47,.02],[.52,-.59,.05],[.36,-.71,.05],[.25,-.86,.04]);
const airR = curve([.64,-.47,.02],[.84,-.55,.03],[1.0,-.69,.03],[1.13,-.84,.02]);
const cross = (t: Vector3) => new Vector3(-t.y,t.x,0).normalize();
function wall(c:Route,r:number) {
  const g=new BufferGeometry(), pos:number[]=[], ix:number[]=[];
  // Open the anterior wall lengthwise, retaining its intima and both cut edges.
  for(let i=0;i<=60;i++){
    const p=c.getPointAt(i/60), n=cross(c.getTangentAt(i/60));
    for(let j=0;j<=49;j++){
      const k=j<=24?j:49-j, a=.19+(Math.PI+2*.19)*k/24-.38;
      const rr=j<=24?r:r*.84;
      pos.push(p.x+n.x*Math.cos(a)*rr,p.y+n.y*Math.cos(a)*rr,p.z-Math.sin(a)*rr);
    }
  }
  for(let i=0;i<60;i++)for(let j=0;j<50;j++){const a=50*i+j,b=50*i+(j+1)%50; ix.push(a,b,a+50,b,b+50,a+50);}
  g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g;
}
const vessels=[inlet,open,distal,airway,airL,airR];
const radii=[.206,.126,.123,.183,.084,.086];
const walls=vessels.map((c,i)=>wall(c,radii[i]));
const rims=vessels.flatMap((c,i)=>[-1,1].map(side=>{
  const pts=c.getSpacedPoints(60).map((p,j)=>p.addScaledVector(cross(c.getTangentAt(j/60)),side*.975*radii[i]).add(new Vector3(0,0,.19*radii[i])));
  return new TubeGeometry(new CatmullRomCurve3(pts),60,.009,6,false);
}));
const ribs=Array.from({length:9},(_,i)=>{
 const u=.045+i*.1,p=airway.getPointAt(u),n=cross(airway.getTangentAt(u));
 const pts=Array.from({length:26},(_,j)=>{const a=-.16+3.46*j/25;return p.clone().addScaledVector(n,.19*Math.cos(a)).add(new Vector3(0,0,-.19*Math.sin(a)));});
 return new TubeGeometry(new CatmullRomCurve3(pts),26,.018,8,false);
});
const redCell=new LatheGeometry([[0,.009],[.017,.012],[.035,.018],[.048,.009],[.049,0],[.045,-.014],[.023,-.015],[0,-.008]].map(([x,y])=>new Vector2(x,y)),20);
const sacCenters:Point[]=[[.20,-1.01,.01],[.50,-1.14,-.07],[.28,-1.29,.02],[.89,-1.08,-.07],[1.16,-1.03,0],[1.23,-1.29,0],[.95,-1.32,.02]];
const sac=new SphereGeometry(.208,30,22);
const capPaths=sacCenters.map(([x,y,z])=>curve(...Array.from({length:36},(_,j):Point=>{
 const a=-2.5+j/35*5.4,lat=.32*Math.sin(a*2.7);return [x+.213*Math.cos(a)*Math.cos(lat),y+.213*Math.sin(a)*Math.cos(lat),z+.066+.16*Math.sin(lat)];
})));
// Connect the distal branch to the surface plexus, never across an air space.
const feeder=curve([.05,-.86,.05],[.09,-.82,.08],capPaths[0].getPoint(.82).toArray());
function anastomosis(a:Route,b:Route){
  const from=a.getSpacedPoints(48), to=b.getSpacedPoints(48);
  let start=from[0],end=to[0];
  for(const p of from)for(const q of to){
    if(p.distanceToSquared(q)<start.distanceToSquared(end)){start=p;end=q;}
  }
  return new CatmullRomCurve3([start,end]);
}
const capillaries=[feeder,...capPaths.slice(0,3),anastomosis(capPaths[0],capPaths[1]),
  anastomosis(capPaths[0],capPaths[2])].map(c=>new TubeGeometry(c,64,.013,6,false));
const clotGeo=new SphereGeometry(1,30,24);
const v=clotGeo.attributes.position;
for(let i=0;i<v.count;i++){const x=v.getX(i),y=v.getY(i),z=v.getZ(i);const k=1+.075*Math.sin(8*x+3*y)*Math.cos(7*z-4*y);v.setXYZ(i,x*k,y*k,z*k);}
clotGeo.computeVertexNormals();
function Blood({route,time,count}:{route:Route;time:number;count:number}){
 return <>{Array.from({length:count},(_,i)=>{const t=(i/count+time)%1,p=route.getPointAt(t);return <mesh key={i} geometry={redCell} position={p} rotation={[.9,.32,i*1.3+t]}><meshStandardMaterial color="#fc9793" roughness={.54}/></mesh>;})}</>;
}
function Air({route,advance,count}:{route:Route;advance:number;count:number}){
 return <>{Array.from({length:count},(_,i)=>{const p=route.getPointAt((i/count+advance+2)%1);return <mesh key={i} position={p} rotation={[.12,.24,.12]}><torusGeometry args={[.035,.008,8,20]}/><meshBasicMaterial color="#d8fff1"/></mesh>;})}</>;
}
export function Segment({diseased,phase}:{diseased:boolean;phase:number}){
 const blocked=diseased && phase>=.4, clock=phase*4, breath=(1-Math.cos((phase-.5)*Math.PI*8))/2;
 const seat=distal.getPointAt(.21);
 return <group name="segmental-section">
  <object3D name="artery" position={seat}/><object3D name="bronchus" position={airway.getPointAt(.37)}/><object3D name="capillaries" position={capPaths[0].getPointAt(.62)}/>
  {walls.map((g,i)=><mesh key={i} geometry={g}><meshStandardMaterial side={DoubleSide} color={i<3?'#536daa':'#487e71'} roughness={.45} metalness={.11}/></mesh>)}
  {rims.map((g,i)=><mesh key={i} geometry={g}><meshStandardMaterial color={i<6?'#a4b9df':'#a7d8bd'}/></mesh>)}
  {ribs.map((g,i)=><mesh key={i} geometry={g}><meshStandardMaterial color="#92bdaf"/></mesh>)}
  <Blood route={inlet} time={clock%1} count={6}/><Blood route={open} time={clock%1} count={6}/>
  {!blocked && <Blood route={distal} time={clock%1} count={6}/>}
  {blocked && <mesh name="embolus" position={seat} rotation={[.09,-.1,.49]} scale={[.119,.199,.122]} geometry={clotGeo}><meshStandardMaterial color="#af4357" roughness={.87}/></mesh>}
  {[airway,airL,airR].map((r,i)=><Air key={i} route={r} count={i?2:5} advance={breath*.65}/>)}
  {sacCenters.map((p,i)=><mesh key={i} name="alveolus" geometry={sac} position={p} scale={.9+.1*breath}><meshPhysicalMaterial color="#afdbcc" transparent opacity={.32} depthWrite={false} roughness={.28} metalness={.1} clearcoat={.6}/></mesh>)}
  {capillaries.map((g,i)=><mesh key={i} geometry={g}><meshStandardMaterial color={blocked?'#807797':'#bd899e'}/></mesh>)}
  {!blocked && capPaths.slice(0,3).map((c,i)=><mesh key={i} position={c.getPointAt(MathUtils.euclideanModulo(clock+i*.27,1))}><sphereGeometry args={[.021,12,8]}/><meshBasicMaterial color="#ffc8bd"/></mesh>)}
 </group>;
}
