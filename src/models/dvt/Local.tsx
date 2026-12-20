import { BufferGeometry, DoubleSide, Float32BufferAttribute, Color } from 'three';

type Point = [number, number, number];
export type LocalSection = 'long' | 'cross' | 'location';
export const localAnchors: Record<LocalSection, Point> = { long:[.57,.9,.04], cross:[.77,.14,.18], location:[.03,.06,.39] };
export interface LocalProps { healthy:boolean; section:LocalSection; time:number; detached?:boolean }

const tau=Math.PI*2;
export const calfPumpPhases = { contraction:.70, relaxation:2.10 } as const;
const calfPeriod=2.8;
function calfContraction(time:number){return .5+.5*Math.sin(time*tau/calfPeriod);}
function venousTravel(time:number){return time*.295+.072*(1-Math.cos(time*tau/calfPeriod));}
function sheet(point:(u:number,v:number)=>Point, base:string, texture=0) {
  const vertices:number[]=[], shades:number[]=[], indices:number[]=[];
  const color=new Color(base);
  const cols=40,rows=42;
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows;
    vertices.push(...point(u,v));
    const grain=1+texture*(.5*Math.sin(19*u+23*v)+.32*Math.cos(48*v-18*u)+.18*Math.sin(61*u+27*v));
    shades.push(color.r*grain,color.g*grain,color.b*grain);
    if(j<rows && i<cols){const k=j*(cols+1)+i; indices.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);}
  }
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(vertices,3));g.setAttribute('color',new Float32BufferAttribute(shades,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
const rad=.64;
const axis=(y:number)=>-.1+.035*Math.sin(2*y);
function wall(cross:boolean,artery:boolean){
  const radius=artery?.218:rad,thick=artery?.061:.065;
  const len=cross?.28:3.12;
  const angles=(v:number)=>artery||cross?tau*v:Math.PI+Math.PI*v;
  const p=(y:number,a:number,r:number):Point=>[axis(y)+(artery?.999:0)+Math.cos(a)*r,y,(artery?-.42:0)+Math.sin(a)*r];
  const skin=artery?'#836e9b':'#487f95',lining=artery?'#51425d':'#254f65',cut=artery?'#bea7ca':'#92c1cb';
  return [
    sheet((u,v)=>p(len*(u-.5),angles(v),radius+thick),skin,.12),
    sheet((u,v)=>p(len*(u-.5),angles(v),radius),lining,.12),
    ...[-1,1].map(s=>sheet((u,v)=>p(s*len/2,angles(v),radius+thick*u),cut,.06)),
    ...(!cross&&!artery?[0,1].map(s=>sheet((u,v)=>p(len*(v-.5),angles(s),radius+thick*u),cut,.08)):[])
  ];
}
function taper(y:number){return Math.max(0,1-(y/.99)**2)**.69;}
function clotPoint(y:number,s:number,w:number):Point{
  const z=rad*.92*s,edge=-Math.sqrt(rad**2-z**2);
  const thickness=.88*taper(y)*(1-s*s)**.73*(1+.032*Math.sin(y*18+s*7)+.023*Math.cos(s*13-y*5));
  return [axis(y)+edge+w*thickness,y,z];
}
function clot(cross:boolean){
  const y=(v:number)=>cross?(v-.5)*.28:(v-.5)*1.98;
  const s=(u:number)=>cross?2*u-1:u-1;
  return [
    sheet((u,v)=>clotPoint(y(v),s(u),1),'#9b507d',.24),
    sheet((u,v)=>clotPoint(y(v),s(u),0),'#773c60',.12),
    ...(cross?[-1,1].map(n=>sheet((u,v)=>clotPoint(n*.14,s(u),v),'#c57a9d',.14)):
      [sheet((u,v)=>clotPoint(y(v),0,u),'#ba7395',.19)])
  ];
}
const long={vein:wall(false,false),artery:wall(false,true),clot:clot(false)};
const cross={vein:wall(true,false),artery:wall(true,true),clot:clot(true)};
function Surfaces({parts}:{parts:BufferGeometry[]}){return <>{parts.map((g,i)=><mesh key={i} geometry={g}><meshStandardMaterial side={DoubleSide} vertexColors roughness={.72}/></mesh>)}</>;}
function Oval({p,r,c,rot=0}:{p:Point;r:Point;c:string;rot?:number}){
  return <mesh position={p} scale={r} rotation={[0,0,rot]}><sphereGeometry args={[1,24,16]}/><meshStandardMaterial color={c} roughness={.65}/></mesh>;
}
function Cells({time,healthy,transverse}:{time:number;healthy:boolean;transverse:boolean}){
  return <group name="retour-veineux">{Array.from({length:24},(_,i)=>{
    const lane=i%4, t=(venousTravel(time)+Math.floor(i/4)/6+lane*.063)%1;
    const y=(t-.5)*3.06;
    const baseline=-.48+lane*.29;
    // Leave room for both the tracer and its trailing tip at the clot shoulders.
    const bend=healthy?0:taper(Math.max(0,Math.abs(y)-.14));
    const x=axis(y)+baseline*(1-bend)+(.35+.06*lane)*bend;
    const z=-.045-.048*(i%3);
    if(transverse){
      if(i>9)return null;
      const a=i*2.4, rr=.45*Math.sqrt((i+.5)/10);
      const cx=healthy?-.1+rr*Math.cos(a):.344+.105*Math.cos(a);
      const cz=healthy?rr*Math.sin(a):.29*Math.sin(a);
      return <Oval key={i} p={[cx,.16+.045*Math.sin(t*tau),cz]} r={[.034,.023,.034]} c="#91ebdf"/>;
    }
    return <group key={i} position={[x,y,z]}><mesh scale={[.034,.069,.026]}><sphereGeometry args={[1,10,8]}/><meshBasicMaterial color="#91ebdf"/></mesh>
      <mesh position={[0,-.081,0]} scale={[.015,.041,.014]}><sphereGeometry args={[1,8,6]}/><meshBasicMaterial color="#509caa"/></mesh></group>;
  })}</group>;
}
function Knee({healthy,time}:{healthy:boolean;time:number}){
  const pump=calfContraction(time);
  return <group name="fossa-poplitea">
    <Oval p={[0,1.17,-.56]} r={[.24,1.25,.23]} c="#758688" rot={-.09}/>
    <Oval p={[-.23,.17,-.53]} r={[.30,.36,.34]} c="#94a29b"/><Oval p={[.27,.18,-.53]} r={[.29,.34,.32]} c="#94a29b"/>
    <Oval p={[.03,-1.04,-.51]} r={[.24,1.08,.22]} c="#84948f"/><Oval p={[0,-.16,-.53]} r={[.46,.18,.3]} c="#99a39b"/>
    <Oval p={[.48,-1.13,-.57]} r={[.085,.98,.1]} c="#738083" rot={-.055}/>
    <Oval p={[-.52,-.93,-.23]} r={[.24+.047*pump,.80-.056*pump,.18+.035*pump]} c="#425a60" rot={-.12}/><Oval p={[.49,-.91,-.25]} r={[.23+.046*pump,.78-.052*pump,.20+.036*pump]} c="#425a60" rot={.14}/>
    <group position={[.032,0,.27]} scale={[.20,1.12,.22]}><Surfaces parts={long.artery}/><Surfaces parts={long.vein}/>{!healthy&&<Surfaces parts={long.clot}/>}<Cells time={time} healthy={healthy} transverse={false}/></group>
  </group>;
}
export function Local({healthy,section,time,detached=false}:LocalProps){
  const release = detached ? Math.max(0,Math.min(1,(time-.24)/.76)) : 0;
  if(section==='location')return <Knee healthy={healthy} time={time}/>;
  const transverse=section==='cross', parts=transverse?cross:long;
  return <group rotation={[transverse?Math.PI/2:0,0,0]} scale={transverse?1.32:1} dispose={null}>
    <group name="arteria-poplitea"><Surfaces parts={parts.artery}/></group>
    <group name="vena-poplitea"><Surfaces parts={parts.vein}/></group>
    {!healthy&&<group name="thrombus"><Surfaces parts={parts.clot}/>
      {!transverse&&<group name="embolus-fragment"><Oval p={[-.31+.11*release,.79+.64*release,.01+.04*release]} r={[.092,.135,.075]} c="#f4a9c0" rot={-.45}/></group>}
    </group>}
    <Cells time={time} healthy={healthy} transverse={transverse}/>
  </group>;
}
