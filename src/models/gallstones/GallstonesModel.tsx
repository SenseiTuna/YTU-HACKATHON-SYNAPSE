import { memo, useLayoutEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { CatmullRomCurve3, DoubleSide, IcosahedronGeometry, InstancedMesh, Object3D, Vector3 } from 'three';
import { bowel, common, commonStone, cystic, cysticStone, gut, hepatic, left, liver, right, sac, tree, type Point } from './biliaryGeometry';

export type StoneSite='free'|'cystic'|'common';
export interface GallstonesModelProps {
  variant:'healthy'|'gallstones'; site:StoneSite; detail:number; time:number; particles?:boolean;
}
export const gallstonesFraming:Record<'overview'|'section',{target:Point;height:number;yaw:number}>={
  overview:{target:[-.12,.18,-.15],height:5.35,yaw:-.09},
  section:{target:[-.12,.11,0],height:4.24,yaw:0},
};
export const gallstonesLabels:{id:string;label:string;position:Point}[]=[
  {id:'sac',label:'Vesica biliaris (safra kesesi)',position:[-1.58,.16,0]},
  {id:'cystic',label:'Ductus cysticus (sistik kanal)',position:cystic.path.getPointAt(.46).toArray()},
  {id:'hepatic',label:'Ductus hepaticus communis (ortak hepatik kanal)',position:hepatic.path.getPointAt(.40).toArray()},
  {id:'common',label:'Ductus choledochus (koledok)',position:common.path.getPointAt(.44).toArray()},
  {id:'gut',label:'Duodenum (onikiparmak bağırsağı)',position:[-.67,-1.34,.07]},
];
const gem=new IcosahedronGeometry(1,1);
const pos=gem.getAttribute('position');
for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),r=1+.087*Math.sin(11*x+2*y)*Math.cos(6*z-5*y);
  pos.setXYZ(i,x*r,y*r,z*r);
}
gem.computeVertexNormals();
const outlet=new CatmullRomCurve3([common.path.getPointAt(1),new Vector3(-.58,-1.07,.006),new Vector3(-.64,-1.18,-.012),new Vector3(-.63,-1.32,-.033)]);
type Route = { pieces:CatmullRomCurve3[]; length:number; cumulative:number[] };
function route(pieces:CatmullRomCurve3[]):Route{
  let length=0;const cumulative=pieces.map(p=>length+=p.getLength());return {pieces,length,cumulative};
}
const routes=[
  route([right.path,hepatic.path,common.path,outlet]),
  route([left.path,hepatic.path,common.path,outlet]),
  route([sac.path,cystic.path,common.path,outlet]),
];
const object=new Object3D(),p=new Vector3(),direction=new Vector3(),up=new Vector3(0,1,0);
function sample(r:Route,d:number){
  const i=r.cumulative.findIndex(s=>s>=d),index=i<0?r.pieces.length-1:i;
  const previous=index?r.cumulative[index-1]:0,s=(d-previous)/(r.cumulative[index]-previous);
  r.pieces[index].getPointAt(Math.max(0,Math.min(1,s)),p);
  r.pieces[index].getTangentAt(Math.max(0,Math.min(1,s)),direction);
}
function BileFlow({site,time}:{site:StoneSite|'none';time:number}){
  const heads=useRef<InstancedMesh>(null),tails=useRef<InstancedMesh>(null);
  const invalidate=useThree(s=>s.invalidate);
  useLayoutEffect(()=>{
    if(!heads.current||!tails.current)return;
    let count=0;
    for(let j=0;j<3;j++){
      const r=routes[j],n=j===2?9:8;
      const blocked=site==='common'||(j===2&&site==='cystic');
      const stop=site==='common'?r.length-outlet.getLength()-common.path.getLength()*.56-.112:
        sac.path.getLength()+cystic.path.getLength()*.46-.095;
      for(let k=0;k<n;k++){
        // In an occluded column parcels remain upstream, with no net passage.
        const u=blocked?(k+.42+.060*Math.sin(2*Math.PI*time/3+k*.3))/n:
          (((k/n+(j*.037)+time/6)%1)+1)%1;
        sample(r,u*(blocked?stop:r.length));
        const lane=(j-1)*.018;
        p.x+=lane;p.z+=.022;
        object.position.copy(p);object.quaternion.setFromUnitVectors(up,direction);
        object.scale.set(.023,.035,.023);object.updateMatrix();heads.current.setMatrixAt(count,object.matrix);
        object.position.addScaledVector(direction,-.046);object.scale.set(.01,.022,.01);
        object.updateMatrix();tails.current.setMatrixAt(count++,object.matrix);
      }
    }
    for(const mesh of [heads.current,tails.current]){mesh.count=count;mesh.instanceMatrix.needsUpdate=true;}
    invalidate();
  },[site,time,invalidate]);
  return <group name="Safra akışı">
    <instancedMesh ref={heads} args={[undefined,undefined,32]} frustumCulled={false}><sphereGeometry args={[1,10,7]}/><meshBasicMaterial color="#ecffc3" toneMapped={false}/></instancedMesh>
    <instancedMesh ref={tails} args={[undefined,undefined,32]} frustumCulled={false}><sphereGeometry args={[1,8,6]}/><meshBasicMaterial color="#a6eaca" toneMapped={false}/></instancedMesh>
  </group>;
}
const Structure=memo(function Structure({detail}:{detail:number}){
  const roof=Math.max(0,1-detail);
  return <>
    <mesh name="Hepar" geometry={liver}><meshStandardMaterial color="#666583" roughness={.76} side={DoubleSide}/></mesh>
    <group name="Duodenum">
      <mesh renderOrder={1} geometry={gut[0]}><meshStandardMaterial vertexColors transparent color="#635775" side={DoubleSide}/></mesh>
      <mesh renderOrder={2} geometry={gut[1]}><meshStandardMaterial vertexColors transparent color="#816c91" roughness={.86} side={DoubleSide}/></mesh>
      <mesh renderOrder={3} geometry={gut[2]}><meshStandardMaterial vertexColors transparent color="#b6a4ba" side={DoubleSide}/></mesh>
      <mesh renderOrder={4} geometry={gut[3]}><meshStandardMaterial vertexColors color="#968aa5" opacity={.22*roof} transparent depthWrite={false}/></mesh>
    </group>
    <group name="Arbor biliaris">
      <mesh geometry={tree[0]}><meshStandardMaterial color="#558d89" side={DoubleSide}/></mesh>
      <mesh geometry={tree[1]}><meshStandardMaterial color="#316961" roughness={.68} side={DoubleSide}/></mesh>
      <mesh geometry={tree[2]}><meshStandardMaterial color="#a4d8af" roughness={.53} side={DoubleSide}/></mesh>
      <mesh geometry={tree[3]}><meshStandardMaterial color="#80c6a0" opacity={.26*roof} transparent depthWrite={false}/></mesh>
    </group>
    {gallstonesLabels.map(l=><object3D key={l.id} name={l.id} position={l.position}/>)}
    {roof>.03&&<mesh position={[-.12,.08,.55]}><planeGeometry args={[3.74,3.93]}/>
      <meshBasicMaterial color="#80e0ca" transparent opacity={.032*roof} side={DoubleSide} depthWrite={false}/></mesh>}
  </>;
});
export function GallstonesModel({variant,site,detail,time,particles=true}:GallstonesModelProps){
  const free=site==='free',location=free?sac.path.getPointAt(.18):site==='cystic'?cysticStone:commonStone;
  const size=site==='common'?.101:site==='cystic'?.082:.103;
  return <group name={'gallstones-'+variant} dispose={null}>
    <Structure detail={detail}/>
    {variant==='gallstones'&&<mesh name="Calculus biliaris" geometry={gem}
      position={[location.x+(free?.068+.023*Math.sin(time*Math.PI/3):0),location.y,.008]}
      rotation={[.23,.41,free?.3+.15*Math.sin(time*Math.PI/3):.35]} scale={[size*1.04,size*1.14,size]}>
      <meshStandardMaterial color="#df9a4e" emissive="#7b4216" emissiveIntensity={.24} roughness={.83} flatShading/>
    </mesh>}
    {particles&&<BileFlow time={time} site={variant==='healthy'?'none':site}/>}
  </group>;
}
