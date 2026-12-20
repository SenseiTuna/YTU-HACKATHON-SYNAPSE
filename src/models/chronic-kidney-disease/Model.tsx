
import { CatmullRomCurve3, DoubleSide, Vector3 } from 'three';
import { bean, capsule, cx, cy, curve, ductLips, ductWall, ease, filters, inlet, lips, loops, outlet, plexus, tubule, type Point } from './geometry';
export interface ModelProps {variant:'healthy'|'diseased'; progress:number; stage:number}
const organShape=bean();
const extrude={depth:.58,bevelEnabled:true,bevelThickness:.16,bevelSize:.11,bevelSegments:5,curveSegments:24};
const gold='#e19275', blood='#bc696f', arterial='#aa6475', rim='#91d4cb', water='#c5fff1', scar='#b6abb9';
function Tube({path,r,color,opacity=1}:{path:CatmullRomCurve3;r:number;color:string;opacity?:number}){
 return <mesh><tubeGeometry args={[path,60,r,8,false]}/><meshStandardMaterial color={color} roughness={.55} transparent={opacity<1} opacity={opacity} depthWrite={opacity===1}/></mesh>
}
function Dot({p,r,color,cell=false}:{p:Vector3;r:number;color:string;cell?:boolean}){
 return <mesh position={p} scale={cell?[1,.53,1]:[1,1,1]} rotation-z={cell?.39:0}><sphereGeometry args={[r,10,7]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={cell?.09:.38}/></mesh>;
}
const trunkPaths=[
 curve([[.12,.12,0],[.79,.13,.04],[1.35,.35,.04],[2.06,.31,.04]]),
 curve([[.17,-.10,.08],[.75,-.07,.13],[1.48,.10,.12],[2.06,.08,.13]]),
 curve([[.15,-.28,.03],[.68,-.51,.12],[.89,-1.03,.05],[.91,-1.81,.04],[1.04,-2.31,0]])];
const medulla=[[-.30,1.29,.18],[-.87,.85,.70],[-1.05,.03,1.1],[-.94,-.73,1.72],[-.48,-1.34,2.6]];
// The glomerular focus is in the superior cortex, clear of medullary pyramids.
const focusX=.36, focusY=1.34;
function Organ(){
 return <group name="ren-section">
  <mesh position-z={-.71}><extrudeGeometry args={[organShape,extrude]}/><meshStandardMaterial color="#5b9899" roughness={.65}/></mesh>
  {medulla.map(([x,y,a],i)=><mesh key={i} position={[x,y,.01]} rotation-z={a+Math.PI} scale={[.34,.63,.15]}><coneGeometry args={[1,1.7,32]}/><meshStandardMaterial color="#897d9a"/></mesh>)}
  {trunkPaths.map((p,i)=><Tube key={i} path={p} r={i===2?.11:.12} color={[arterial,'#628db3','#ccb28d'][i]}/>)}
  <mesh position={[focusX,focusY,.10]}><ringGeometry args={[.18,.206,40]}/><meshBasicMaterial color={water}/></mesh>
  <mesh position={[focusX,focusY,.08]}><boxGeometry args={[.59,.018,.12]}/><meshBasicMaterial color={rim}/></mesh>
 </group>
}
const cellsPaths=loops.map(l=>[inlet,l,outlet]);
function sample(paths:CatmullRomCurve3[],t:number){
 const lengths=paths.map(p=>p.getLength());let d=(t%1)*lengths.reduce((a,b)=>a+b);
 for(let i=0;i<paths.length;i++){if(d<=lengths[i])return paths[i].getPointAt(d/lengths[i]);d-=lengths[i]}
 return paths[paths.length-1].getPointAt(1);
}

const bridgeSets=loops.map((lane,i)=>Array.from({length:7},(_,j)=>{
 const f=.16+j*.095;
 const a=lane.getPointAt(f);
 const b=loops[Math.min(3,i+1)].getPointAt(f+.055);
 const m=a.clone().lerp(b,.5);m.y+=.024*Math.sin(j+1);
 return new CatmullRomCurve3([a,m,b]);
}));
function Fibrosis({closedFrom}:{closedFrom:number}){
 return <group name="segmental-glomerulosclerosis">
 {bridgeSets.flatMap((paths,i)=>i<closedFrom?[]:paths.map((p,j)=><Tube key={i+"-"+j} path={p} r={.018+.008*(j%3)} color={j%2?"#c4abb9":"#a69cac"}/>))}
 </group>;
}
function Unit({severity,time}:{severity:number;time:number}){
 const n=Math.max(1,4-Math.round(3*severity));
 return <group name="corpusculum-renale">
  <mesh geometry={capsule}><meshStandardMaterial color="#63acaa" transparent opacity={.33} side={DoubleSide} depthWrite={false}/></mesh>
  {lips.map((p,i)=><Tube key={i} path={p} color={rim} r={.033}/>)}
  <mesh geometry={ductWall}><meshStandardMaterial color="#399f9a" side={DoubleSide} roughness={.48}/></mesh>
  {ductLips.map((p,i)=><Tube key={i} path={p} r={.026} color={rim}/>)}
  <Tube path={inlet} color={arterial} r={.142} opacity={.47}/><Tube path={outlet} color={blood} r={.104} opacity={.45}/>
  <Tube path={plexus} color={blood} r={.054} opacity={.55}/>
  {loops.map((p,i)=><Tube key={i} path={p} color={i<n?blood:scar} r={i<n?.093:.103} opacity={i<n?.52:1}/>)}
  {n<4&&<Fibrosis closedFrom={n}/>}
  {cellsPaths.slice(0,n).flatMap((p,i)=>Array.from({length:i===0?11:4},(_,j)=><Dot key={i+'-'+j} p={sample(p,time*.69+j/(i===0?11:4)+.115*i)} r={.074} color={gold} cell/>))}
  {[0,1,2].map(i=><Dot key={i} p={plexus.getPointAt((time*.91+i/3)%1)} r={.039} color={gold} cell/>)}
  {filters.slice(0,n).flatMap((p,i)=>Array.from({length:severity>.6?5:8},(_,j)=><Dot key={i+'-'+j} p={sample([p,tubule],time*.82+j/(severity>.6?5:8)+.042*i)} r={.041} color={water}/>))}
 </group>
}
function Mini({x,y,scarred,t}:{x:number;y:number;scarred:boolean;t:number}){
 return <group position={[x,y,-.08]}>
  <mesh geometry={capsule}><meshStandardMaterial color="#75a8ae" side={DoubleSide} transparent opacity={.36}/></mesh>
  {lips.map((p,i)=><Tube key={i} path={p} color={rim} r={.055}/>)}
  {loops.map((p,i)=><Tube key={i} path={p} r={.097} color={scarred&&i>0?scar:blood}/>)}
  {scarred&&<Fibrosis closedFrom={1}/>}
  <mesh geometry={ductWall}><meshStandardMaterial color="#399f9a" side={DoubleSide}/></mesh>
  {ductLips.map((p,i)=><Tube key={i} path={p} r={.038} color={rim}/>)}
  {Array.from({length:scarred?1:4},(_,i)=><Dot key={i} p={tubule.getPointAt((t+i*.25)%1)} color={water} r={.09}/>)}
 </group>
}
const neighbors=[[-4.8,2.7],[.1,3.05],[5.0,2.7],[-4.9,-.75],[5.15,-.48],[-3.20,-3.18],[2.25,-3.21]];
function settings(p:ModelProps){
 const entry=ease(.06,.23,p.progress), back=ease(.68,.88,p.progress);
 return {entry,back,scale:(.045+.955*entry)*(1-.635*back),x:focusX*(1-entry),y:focusY*(1-entry)};
}
export function Model(p:ModelProps){
 const {entry,back,scale,x,y}=settings(p),sev=p.variant==='diseased'?Math.min(1,Math.max(0,p.stage)):0,t=p.progress*6;
 return <group>
 {entry<.88&&<group position={[-focusX*entry*5,-focusY*entry*5,-.15]} scale={1+entry*4}><Organ/></group>}
 <group position={[x,y,.13]} scale={scale}><Unit severity={sev} time={t}/>
 {back>.1&&<group scale={ease(.1,.65,back)}>
 <mesh position={[0,0,-1.38]}><boxGeometry args={[16,10,.46]}/><meshStandardMaterial color="#264750" roughness={.94}/></mesh>
 {neighbors.map(([a,b],i)=><Mini key={i} x={a} y={b} scarred={sev>([.28,1.1,.77,.52,1.1,1.1,.91][i])} t={t+i*.13}/>)}</group>}
 </group></group>;
}
export function anchorsFor(p:ModelProps){
 const q=settings(p);if(q.entry<.52||q.back>.82)return [{id:'cortex',label:'Cortex renalis (böbrek korteksi)',position:(q.entry<.52?[q.x,q.y,.17]:[-2.06,1.41,-.34]) as Point}];
 const capillary=plexus.getPointAt(.86);
 return [
 ['glomerulus','Glomerulus (kapiller yumak)',cx,.18,.3],
 ['capsula','Capsula glomeruli (glomerül kapsülü)',cx,1.11,0],
 ['tubulus','Tubulus proximalis (proksimal tübül)',1.48,.60,.1],
 ['peritubular','Vasa capillaria peritubularia (peritübüler kılcal damarlar)',capillary.x,capillary.y,capillary.z]
 ].map(([id,label,a,b,c])=>({id:String(id),label:String(label),position:[q.x+Number(a)*q.scale,q.y+Number(b)*q.scale,.13+Number(c)*q.scale] as Point}));
}
export default Model;
