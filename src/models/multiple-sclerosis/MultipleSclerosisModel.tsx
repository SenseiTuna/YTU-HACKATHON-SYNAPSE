import { memo } from 'react';
import { DoubleSide, type BufferGeometry } from 'three';
import { axis, bottom, bundleOffsets, cord, core, count, frayed, grey, internodes, lesionIndex, membraneEdges, nodeY, processes, soma, tractPoint, tube, type Point } from './axonGeometry';

type Stage='cord'|'bundle'|'axon';
export interface MultipleSclerosisModelProps {
  variant:'healthy'|'ms'; mode:'delay'|'block'; detail:number; time:number; impulses?:boolean;
}
export const msFraming:Record<Stage,{target:Point;height:number;yaw:number}>={
  cord:{target:[0,.04,0],height:4.05,yaw:.04},
  bundle:{target:[0,-.04,0],height:5.75,yaw:.06},
  axon:{target:[-.14,-.02,0],height:5.16,yaw:0},
};
const cordAngle=-.85,shift:Point=[0,-.54,-.65];
function cordWorld([x,y,z]:Point):Point {
  return [x+shift[0],y*Math.cos(cordAngle)-z*Math.sin(cordAngle)+shift[1],y*Math.sin(cordAngle)+z*Math.cos(cordAngle)+shift[2]];
}
export const msLabels:{id:string;label:string;position:Point;stage:Stage}[]=[
  {id:'cord',label:'Medulla spinalis (omurilik)',position:cordWorld([-.72,.1,1.14]),stage:'cord'},
  {id:'white',label:'Substantia alba (beyaz cevher)',position:cordWorld(tractPoint),stage:'cord'},
  {id:'bundle',label:'Akson demeti',position:[.66,.72,-.5],stage:'bundle'},
  {id:'axon',label:'Akson',position:axis(nodeY(3)),stage:'axon'},
  {id:'myelin',label:'Miyelin kılıfı',position:[axis(1.15)[0]+.16,1.15,.06],stage:'axon'},
  {id:'node',label:'Ranvier düğümü',position:axis(nodeY(1)),stage:'axon'},
  {id:'glia',label:'Oligodendrosit',position:soma,stage:'axon'},
];
const C={white:'#aabdc8',grey:'#777499',pia:'#809d9f',bone:'#687786',selection:'#bee587',axon:'#ea9564',
  mantle:['#427777','#80babe','#5caaa0'],edge:'#a7d9bd',glia:'#9e82b4',nucleus:'#665c8a',signal:'#fff49c',active:'#91edca',idle:'#516977'};
function Solid({g,color}:{g:BufferGeometry;color:string}){
  return <mesh geometry={g}><meshStandardMaterial color={color} side={DoubleSide} roughness={.52}/></mesh>;
}
function Loop({p,r,w,color,glow=false}:{p:Point;r:number;w:number;color:string;glow?:boolean}) {
  return <mesh position={p}><torusGeometry args={[r,w,8,40]}/>{glow?<meshBasicMaterial color={color} toneMapped={false}/>:<meshStandardMaterial color={color}/>}</mesh>;
}
const arch=tube([[-.93,-.68,-.37],[-1.36,-.54,-.37],[-1.48,-.08,-.37],[-1.24,.56,-.37],[-.58,1.03,-.37],[0,1.23,-.37],[.58,1.03,-.37],[1.24,.56,-.37],[1.48,-.08,-.37],[1.36,-.54,-.37],[.93,-.68,-.37]],.10);
const Macro=memo(function Macro({disease}:{disease:boolean}){
 return <group rotation={[cordAngle,0,0]} position={shift} name="Medulla spinalis cervicalis">
   <Solid g={arch} color={C.bone}/>
   <mesh position={[0,-.99,-.37]} scale={[1.2,.43,.37]}><sphereGeometry args={[1,36,22]}/><meshStandardMaterial color={C.bone}/></mesh>
   <Solid g={cord} color={C.white}/>
   <group position={[0,0,1.785]}><Solid g={grey} color={C.grey}/></group>
   <mesh position={[0,0,1.819]} scale={[.037,.021,.012]}><sphereGeometry args={[1,16,10]}/><meshStandardMaterial color={C.nucleus}/></mesh>
   <mesh position={[0,0,1.77]}><planeGeometry args={[2.57,2.08]}/><meshBasicMaterial color="#80dabd" transparent opacity={.055} depthWrite={false} side={DoubleSide}/></mesh>
   <Loop p={tractPoint} r={.14} w={.014} color={C.selection} glow/>
   {disease&&<mesh position={tractPoint} rotation={[0,0,-.4]} scale={[.101,.071,.022]}><icosahedronGeometry args={[1,2]}/><meshStandardMaterial color="#c49584"/></mesh>}
 </group>;
});
const Fibre=memo(function Fibre({damaged,detail=true}:{damaged:boolean;detail?:boolean}){
 return <group name="Akson">
   <Solid g={core} color={C.axon}/>
   {internodes.map((layers,n)=>{
     const exposed=damaged&&n===lesionIndex;
     return <group key={n} name={'Miyelin '+(n+1)}>
       {(exposed?frayed:layers).map((g,i)=>(detail||i===2)&&<Solid key={i} g={g} color={C.mantle[i]}/>)}
       {detail&&!exposed&&membraneEdges[n].map((g,i)=><Solid key={i} g={g} color={C.edge}/>)}
     </group>;
   })}
 </group>;
});
const Glia=memo(function Glia(){return <group name="Oligodendrosit">
  {processes.map((g,i)=><Solid key={i} g={g} color={C.glia}/>)}
  <mesh position={soma} scale={[.166,.188,.146]}><icosahedronGeometry args={[1,2]}/><meshStandardMaterial color={C.glia}/></mesh>
  <mesh position={[soma[0],soma[1],soma[2]+.108]} scale={[.084,.097,.05]}><sphereGeometry args={[1,16,12]}/><meshStandardMaterial color={C.nucleus}/></mesh>
</group>});
export function impulseState(time:number, disease:boolean, blocked:boolean){
  const t=Math.max(0,time),k=lesionIndex*.8;
  let position=t/.8;
  if(disease&&t>k){
    if(blocked) position=lesionIndex+Math.min(.44,(t-k)/2.8);
    else position=t<k+3.2?lesionIndex+(t-k)/3.2:lesionIndex+1+(t-k-3.2)/.8;
  }
  const arrival=disease?(blocked?Infinity:7.2):4.8;
  return {position:Math.min(count,position),arrived:t>=arrival,visible:t<=arrival&&!(disease&&blocked&&t>k+1.8)};
}
function Activity({time,disease,block}:{time:number;disease:boolean;block:boolean}){
 const {position,arrived,visible}=impulseState(time,disease,block);
  const index=Math.min(count-1,Math.floor(position));
 const y=nodeY(index)+(position-index)*(nodeY(index+1)-nodeY(index));
 const [x,,z]=axis(y);
 const fade=disease&&block?Math.min(1,Math.max(0,(lesionIndex*.8+1.8-time)/.57)):1;
 return <group name="Düğüm etkinliği">
  {visible&&<group position={[x,y,z]} scale={.65+.35*fade}>
    <mesh rotation={[1.25,0,0]}><torusGeometry args={[.213,.042,12,48]}/><meshBasicMaterial color={C.signal} toneMapped={false} transparent opacity={fade}/></mesh>
    <mesh scale={[.29,.116,.25]}><sphereGeometry args={[1,28,16]}/><meshBasicMaterial color="#ffd86c" transparent opacity={.27*fade} depthWrite={false} toneMapped={false}/></mesh>
  </group>}
  {Array.from({length:count+1},(_,n)=>{
    const distance=Math.abs(n-position);
    if(!visible||distance>.32)return null;
    const p=axis(nodeY(n));return <mesh key={n} position={p} scale={[.18,.066,.18]}><sphereGeometry args={[1,20,12]}/><meshBasicMaterial color={C.signal} toneMapped={false}/></mesh>;
  })}
  <Terminal top lit={arrived}/><Terminal top={false} lit={time<.42}/>
 </group>;
}
function Terminal({top,lit}:{top:boolean;lit:boolean}){
 const y=top?nodeY(count)+.23:bottom-.23,[x,,z]=axis(y),c=lit?C.signal:C.idle;
 return <group name={top?'Varış':'Uyarı'}><Loop p={[x,y,z]} r={.168} w={lit?.039:.024} color={c} glow={lit}/>
 {lit&&<mesh position={[x,y,z]}><sphereGeometry args={[.118,24,14]}/><meshBasicMaterial color={c} toneMapped={false}/></mesh>}</group>;
}
export function MultipleSclerosisModel({variant,mode,detail,time,impulses=true}:MultipleSclerosisModelProps){
 const disease=variant==='ms',zoom=Math.max(0,Math.min(2,detail)),stage=zoom<.5?'cord':zoom<1.5?'bundle':'axon';
 if(stage==='cord')return <group name="Servikal kesit"><Macro disease={disease}/></group>;
 const spread=1+Math.max(0,zoom-1)*2;
 return <group name="Merkezî sinir sistemi beyaz cevheri">
  {stage==='bundle'&&bundleOffsets.map(([x,,z],i)=><group key={i} position={[x*spread,((i%3)-1)*.13,z*spread]} scale={[.77,.96,.77]}><Fibre damaged={false} detail={false}/></group>)}
  <Glia/><Fibre damaged={disease}/>
  {stage==='axon'&&(impulses?<Activity time={time} disease={disease} block={mode==='block'}/>:<><Terminal top lit={false}/><Terminal top={false} lit={false}/></>)}
  {msLabels.filter(l=>l.stage===stage).map(l=><object3D key={l.id} name={'anchor:'+l.id} position={l.position}/>)}
 </group>;
}
