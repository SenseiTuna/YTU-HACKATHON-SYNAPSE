import { useEffect, useMemo } from 'react';
import { CatmullRomCurve3, DoubleSide, Quaternion, Shape, Vector3 } from 'three';
import { bladderWall, forwardIn, lumen, neckY, path, refluxIn, sample, step, tunnel, tunnelPoint, ureter, urethra, type Point, type Side } from './geometry';

export interface ModelProps {
  variant:'healthy'|'diseased';
  extent:'mild'|'upper';
  progress:number;
}
const sides:Side[]=[-1,1];
const medulla='#7a7192', cortex='#807994';
const urine='#ffe0a1', glint='#fff2ca', track='#e4b777', bed='#347e85';
const extrude={depth:.21,bevelEnabled:true,bevelThickness:.055,bevelSize:.045,bevelSegments:3,curveSegments:24};
const renal=new Shape();
renal.moveTo(-.28,.30);renal.bezierCurveTo(-.60,.73,.00,.98,.32,.64);
renal.bezierCurveTo(.68,.32,.52,-.56,.20,-.75);renal.bezierCurveTo(-.24,-.99,-.56,-.47,-.36,-.27);
renal.bezierCurveTo(-.08,-.05,-.12,.12,-.28,.30);
// Each cortical base narrows towards a papilla shared with its minor calyx.
// Build in unmirrored kidney space, then mirror the complete unit together.
const pyramids=[
  [-.045,.633, .036,.331], [.342,.273, .169,.117],
  [.36,-.209, .176,-.124], [.094,-.622, .037,-.349],
].map(([x,y,tx,ty])=>{
  const base=new Vector3(x,y,.008),tip=new Vector3(tx,ty,.095);
  const axis=tip.clone().sub(base);
  return {center:base.clone().lerp(tip,.5),height:axis.length(),
    rotation:new Quaternion().setFromUnitVectors(new Vector3(0,1,0),axis.normalize()),
    calyx:path([[-.065,-.035,.005],[tx*.43,ty*.48,-.007],[tx,ty,tip.z-.14]])};
});
function Tube({p,r,color,alpha=1}:{p:CatmullRomCurve3;r:number;color:string;alpha?:number}){
 return <mesh><tubeGeometry args={[p,48,r,8,false]}/><meshStandardMaterial color={color} transparent={alpha<1} opacity={alpha} depthWrite={alpha>=1}/></mesh>;
}
function Kidney({s}:{s:Side}){
 return <group name={s<0?'ren-dexter':'ren-sinister'} position={[s*1.87,1.69,-.04]} scale={[s,1,1]}>
  <mesh position-z={-.29}><extrudeGeometry args={[renal,extrude]}/><meshStandardMaterial color={cortex} roughness={.63} side={DoubleSide}/></mesh>
  {pyramids.map(({center,rotation,height},i)=><mesh key={i} position={center} quaternion={rotation}>
    <coneGeometry args={[.115,height,20]}/><meshStandardMaterial color={medulla}/>
  </mesh>)}
  <group position-z={.14}>{pyramids.map(({calyx},i)=><Tube key={i} p={calyx} r={.044} color="#9bbab9"/>)}<mesh position={[-.065,-.035,.005]} scale={[.17,.115,.09]}><sphereGeometry args={[1,22,14]}/><meshStandardMaterial color="#79aaa9"/></mesh></group>
 </group>;
}
const outerPaths=sides.map(ureter);
const normalTunnels=sides.map(s=>tunnel(s,false)), shortTunnel=tunnel(1,true);
const up=[refluxIn(true),shortTunnel,outerPaths[1]];
const down=[forwardIn,urethra];
const mildEnd=(up[0].getLength()+up[1].getLength()+up[2].getLength()*.44)/up.reduce((sum,p)=>sum+p.getLength(),0);
function Channel({p,r,closed=0,color=bed}:{p:CatmullRomCurve3;r:number;closed?:number;color?:string}){
 const g=useMemo(()=>lumen(p,r,closed,true),[p,r,closed]);
 useEffect(()=>()=>g.dispose(),[g]);
 return <mesh geometry={g}><meshStandardMaterial color={color} roughness={.5} side={DoubleSide}/></mesh>;
}
function Packet({paths,t,forward=true,size=.058}:{paths:CatmullRomCurve3[];t:number;forward?:boolean;size?:number}){
 const a=sample(paths,t), b=sample(paths,Math.min(1,t+.001));
 const direction=(t>.998?a.clone().sub(sample(paths,t-.001)):b.sub(a)).normalize();
 if(!forward)direction.negate();
 const orient=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),direction);
 return <group position={a} quaternion={orient}>
  <mesh scale={[size,size*1.5,size]}><sphereGeometry args={[1,14,9]}/><meshBasicMaterial color={glint}/></mesh>
  <mesh position-y={-size*1.45} rotation-z={Math.PI}><coneGeometry args={[size*.76,size*2.1,10]}/><meshBasicMaterial color={urine}/></mesh>
 </group>;
}
function Trail({paths,t,limit=1}:{paths:CatmullRomCurve3[];t:number;limit?:number}){
 const u=step(t,.01,.87)*limit;
 const p=useMemo(()=>u>.001?new CatmullRomCurve3(Array.from({length:54},(_,i)=>sample(paths,u*i/53))):null,[paths,u]);
 return p&&<group>{<Tube p={p} r={.020} color={track} alpha={.86}/>}
  <Packet paths={paths} t={u}/></group>;
}
const zoomAt=(t:number)=>step(t,.09,.32)*(1-step(t,.59,.86));
function pose(t:number){const z=zoomAt(t);return {scale:1+.61*z,dx:-.20*z,dy:1.15*z}}
function Wall({diseased,compression}:{diseased:boolean;compression:number}){
 const surfaces=useMemo(()=>[bladderWall(diseased,false),bladderWall(diseased,true)],[diseased]);
 useEffect(()=>()=>surfaces.forEach(g=>g.dispose()),[surfaces]);
 return <group name="vesica-urinaria">
  {surfaces.map((g,i)=><mesh key={i} geometry={g} morphTargetInfluences={[compression]}><meshStandardMaterial vertexColors side={DoubleSide} roughness={.53}/></mesh>)}
 </group>;
}
export function Model({variant,extent,progress}:ModelProps){
 const diseased=variant==='diseased', poseNow=pose(progress);
 const compression=step(progress,.34,.56);
 const voiding=step(progress,.48,.94), fill=step(progress,.02,.34);
 return <group name="vesicoureteral-reflux" position={[poseNow.dx,poseNow.dy,0]} scale={poseNow.scale}>
  {sides.map(s=><Kidney key={s} s={s}/>)}
  <Wall diseased={diseased} compression={compression}/>
  {sides.map((s,i)=>{
    const short=diseased&&s===1;
    const local=short?shortTunnel:normalTunnels[i], open=1-(short?.16:.96)*compression;
    const q=tunnelPoint(0,s,short);
    const fillPaths=[local,outerPaths[i]];
    return <group key={s} name={s<0?'ureter-dexter':'ureter-sinister'}>
     <Channel p={outerPaths[i]} r={.111} color="#79ada8"/>
     <Channel p={local} r={.115} closed={1-open} color={short?'#75b1a5':'#68a7a6'}/>
     <mesh position={q} scale={[.140*open,.084,.044]} rotation-z={s*.48}><sphereGeometry args={[1,18,10]}/><meshStandardMaterial color="#163e49"/></mesh>
     {fill>0&&fill<1&&<Packet paths={fillPaths} t={1-fill} forward={false} size={.046}/>}
    </group>;
  })}
  <Channel p={urethra} r={.129} color="#79aaa9"/>
  {voiding>0&&<><Trail paths={down} t={voiding}/>{diseased&&<Trail paths={up} t={voiding} limit={extent==='upper'?1:mildEnd}/>}</>}
 </group>
}
export function anchorsFor(p:ModelProps){
 const s=pose(p.progress), short=p.variant==='diseased', ostium=tunnelPoint(0,1,short);
 const anchors:[string,string,Point][]=[
 ['ureter','Ureter (üreter)',[1.38,.32,.02]],
 ['ostium','Ostium ureteris (üreter ağzı)',ostium],
 ['trigonum','Trigonum vesicae (mesane üçgeni)',[0,-1.71,-.28]],
 ['detrusor','Musculus detrusor vesicae (mesane kası)',[-1.16,-.84,.10]],
 ['urethra','Urethra (üretra)',[.03,-2.43,.03]],
 ];
 return anchors.map(([id,label,[x,y,z]])=>({id,label,position:[s.dx+s.scale*x,s.dy+s.scale*y,s.scale*z] as Point}));
}
export default Model;
