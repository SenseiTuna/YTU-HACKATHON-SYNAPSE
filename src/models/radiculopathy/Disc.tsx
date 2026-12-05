import { useMemo } from 'react';
import { Color, Float32BufferAttribute, Vector3, type BufferGeometry } from 'three';
import { clamp, ease, mix, surface, tau, Tissue, type Point } from './geometry';

export type Region='lumbar'|'cervical';
export type Variant='healthy'|'affected';
export type View='sagittal'|'axial'|'distribution';
// Native axial convention: +X patient left, +Y anterior, +Z caudal (towards viewer).
export const discAngle=(r:Region)=>r==='lumbar'?-1.15:-.56;
export const levelSpacing=(r:Region)=>r==='lumbar'?.72:.62;
export const planeZ=.081;
export function basalPoint(region:Region,a:number,r:number):Point {
  const lumbar=region==='lumbar',c=Math.cos(a),s=Math.sin(a);
  const width=lumbar?.79:.755,depth=lumbar?.51:.445;
  const indent=.061*Math.exp(-((c/.48)**2))*Math.max(-s,0)**3;
  return [r*width*c*(1+.017*Math.cos(3*a-.22)),.15+r*(depth*s+indent),0];
}
export function discPoint(region:Region,a:number,r:number,amount:number,z:number):Point {
  const p=basalPoint(region,a,r);
  const delta=Math.atan2(Math.sin(a-discAngle(region)),Math.cos(a-discAngle(region)));
  const width=region==='lumbar'?.275:.245;
  const nose=Math.exp(-((delta/width)**2))*amount;
  const weight=r**1.48;
  p[0]+=weight*nose*(region==='lumbar'?.054:.145);
  p[1]-=weight*nose*(region==='lumbar'?.282:.218);
  p[2]=z;
  return p;
}
export function rootContact(region:Region,amount:number) {
  const a=discAngle(region), tip=new Vector3(...discPoint(region,a,1,1,planeZ));
  const before=discPoint(region,a-.0004,1,1,planeZ),after=discPoint(region,a+.0004,1,1,planeZ);
  const tangent=new Vector3(after[0]-before[0],after[1]-before[1],0).normalize();
  const normal=new Vector3(tangent.y,-tangent.x,0);
  const radius=region==='lumbar'?.069:.056;
  const relaxedTip=tip.clone().addScaledVector(normal,radius-.022);
  const center=relaxedTip.addScaledVector(normal,.022*ease((amount-.70)/.30));
  return {tip,normal,tangent,center,radius};
}
function moving(cols:number,rows:number,position:(u:number,v:number,d:number)=>Point,tint:(u:number,v:number)=>Color) {
  const g=surface(cols,rows,(u,v)=>position(u,v,0),tint);
  const base=g.getAttribute('position'),delta:number[]=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const p=position(i/cols,j/rows,1),k=j*(cols+1)+i;
    delta.push(p[0]-base.getX(k),p[1]-base.getY(k),p[2]-base.getZ(k));
  }
  g.morphTargetsRelative=true;g.morphAttributes.position=[new Float32BufferAttribute(delta,3)];
  return g;
}
function discGeometry(region:Region) {
  const thickness=region==='lumbar'?.162:.139;
  const nucleusRadius=(a:number)=>.535+.035*Math.sin(2*a-.2)-.025*Math.sin(a);
  const top=(r:number)=>planeZ+.005*(1-r*r);
  const nucleus=moving(108,18,(u,v,d)=>{
    const a=u*tau,r=Math.max(.0005,v)*nucleusRadius(a);
    return discPoint(region,a,r,d,top(r));
  },(u,v)=>new Color('#9d95b6').lerp(new Color('#c0b3c7'),.34+.12*Math.sin(v*8+2*Math.sin(u*tau*3))+.045*Math.cos(u*87+12*v)));
  const annulus=moving(128,30,(u,v,d)=>{
    const a=u*tau,r=mix(nucleusRadius(a),1,v);
    return discPoint(region,a,r,d,top(r));
  },(u,v)=>new Color('#728c9e').lerp(new Color('#b4bbc2'),.28+.22*Math.sin(v*27+1.8*Math.sin(3*u*tau))**2));
  const rings=[.09,.28,.49,.69,.87].map(k=>moving(128,2,(u,v,d)=>{
    const a=u*tau,spacing=k+.018*Math.sin(a*4+k*9);
    const r=mix(nucleusRadius(a),1,spacing+.015*v);
    return discPoint(region,a,r,d,top(r)+.0017);
  },()=>new Color('#bac8c3')));
  const shell=moving(128,12,(u,v,d)=>{
    const r=.984+.020*Math.sin(Math.PI*v);
    return discPoint(region,u*tau,r,d,mix(planeZ-thickness,planeZ,v));
  },(u,v)=>new Color('#677f95').lerp(new Color('#9bafb1'),.22+.20*Math.sin(v*29+1.8*Math.sin(tau*u*3))**2));
  return [nucleus,annulus,...rings,shell];
}
import { useEffect } from 'react';
function DiscSurface({g,amount}:{g:BufferGeometry;amount:number}) {
  useEffect(()=>()=>g.dispose(),[g]);
  return <mesh geometry={g} morphTargetInfluences={[amount]}>
    <meshStandardMaterial vertexColors side={2} roughness={.78} metalness={.025}/>
  </mesh>;
}
export function Disc({region,amount,target=false}:{region:Region;amount:number;target?:boolean}) {
  const parts=useMemo(()=>discGeometry(region),[region]);
  return <group name="discus-intervertebralis">
    {parts.map((g,i)=><DiscSurface key={i} g={g} amount={clamp(amount)}/>)}
    {target && <>
      <group name="anchor:disc" position={discPoint(region,2.28,.88,amount,planeZ)}/>
      <group name="anchor:annulus" position={discPoint(region,.72,.81,amount,planeZ)}/>
      <group name="anchor:nucleus" position={discPoint(region,1.9,.22,amount,planeZ)}/>
    </>}
  </group>;
}
