import { useEffect, useLayoutEffect, useMemo } from 'react';
import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Vector3 } from 'three';
import Limb, { thirdMetacarpalInsertion, wristPivot } from './Limb';

type Point = [number,number,number];
export interface ModelProps { diseased:boolean; t:number; opacity:number; monochrome:boolean }
export const anchors: {id:string;label:string;labelEn:string;point:Point}[] = [
  {id:'epicondyle',label:'Epicondylus lateralis humeri (humerusun dış epikondili)',labelEn:'Lateral epicondyle of humerus',point:[-1.55,.10,.36]},
  {id:'common-tendon',label:'Ortak ekstansör tendon',labelEn:'Common extensor tendon',point:[-1.27,.14,.412]},
  {id:'ecrb',label:'Musculus extensor carpi radialis brevis (kısa radyal el bileği ekstansörü)',labelEn:'Extensor carpi radialis brevis',point:[-.22,.14,.35]},
  {id:'metacarpal',label:'Os metacarpale III (üçüncü el tarak kemiği)',labelEn:'Third metacarpal',point:insertion(0)},
];
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const smooth=(x:number)=>clamp(x)**2*(3-2*clamp(x));
const tau=2*Math.PI;
export function mechanics(t:number) {
  const cycle=clamp((t-.18)/.25);
  const effort=cycle>0 && cycle<1 ? Math.sin(tau*cycle)**2 : 0;
  return {effort,angle:.57*effort,remodeling:smooth((t-.62)/.26)};
}
function insertion(angle:number):Point {
  const [x,y,z]=thirdMetacarpalInsertion;
  return [wristPivot[0]+x*Math.cos(angle)-y*Math.sin(angle),x*Math.sin(angle)+y*Math.cos(angle),z];
}
export function posedAnchors({t}:ModelProps) {
  return anchors.map(a=>a.id==='metacarpal'?{...a,point:insertion(mechanics(t).angle)}:a);
}

// Tube cross-sections can be broad ribbons. All fibres have a common footprint
// on the epicondyle and merge distally with the proximal ECRB aponeurosis.
type Sample=(s:number,theta:number)=>Point;
function sweep(sample:Sample,segments:number,sides:number,variant?:Sample) {
  const vertices:number[]=[],target:number[]=[],indices:number[]=[];
  for(let i=0;i<=segments;i++) for(let j=0;j<=sides;j++){
    const u=i/segments, theta=tau*j/sides;
    vertices.push(...sample(u,theta));
    if(variant) target.push(...variant(u,theta));
    if(i<segments && j<sides) {
      const a=i*(sides+1)+j,b=a+sides+1;
      indices.push(a,a+1,b, a+1,b+1,b);
    }
  }
  const g=new BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new Float32BufferAttribute(vertices,3));
  g.computeVertexNormals();
  if(variant) {
    const altered=g.clone();
    altered.setAttribute('position',new Float32BufferAttribute(target,3));
    altered.computeVertexNormals();
    g.morphAttributes.position=[altered.getAttribute('position')];
    g.morphAttributes.normal=[altered.getAttribute('normal')];
  }
  return g;
}
const fiberGeometry:BufferGeometry[]=[];
const fiberCount=16;
function bundlePoint(u:number,lane:number,phase:number,change:number) {
  const startX=-1.623+.055*lane**2;
  const endX=-.54-.125*lane**2+.037*Math.cos(phase);
  const x=startX+(endX-startX)*u;
  const muscleU=clamp((x+1.01)/1.83);
  const spindle=Math.sin(Math.PI*muscleU)**.76;
  const muscleY=.122+.024*Math.sin(Math.PI*muscleU)-.026*muscleU;
  const muscleZ=.27+.013*Math.sin(Math.PI*muscleU)-.047*muscleU;
  const join=smooth((u-.57)/.43);
  const targetY=muscleY+lane*(.034+.158*spindle)*.84;
  const targetZ=muscleZ+(.025+.099*spindle)*Math.sqrt(1-(lane*.84)**2);
  const focus=Math.sin(Math.PI*u)**.9*Math.exp(-(((u-.34)/.27)**2))*change;
  const warpY=.055*Math.sin(u*11+phase)+.022*Math.sin(u*21+phase*.55);
  const warpZ=.023*Math.cos(u*12+phase)+.010*Math.sin(u*23+phase);
  const y=(.103+.042*Math.sin(Math.PI*u)+lane*(.078+.043*u))*(1-join)+targetY*join;
  const z=(.37+.025*Math.sin(Math.PI*u)-.031*lane**2-.095*(1-smooth(u/.14)))*(1-join)+targetZ*join;
  return {x,y:y+focus*warpY,z:z+focus*warpZ,focus};
}
// A continuous tendon core remains under the visible fascicles in both states.
function tendonCore(change:number):Sample {
  return (u,a)=>{
    const lane=Math.cos(a);
    const v=bundlePoint(u,lane,0,0);
    const lesion=change*Math.sin(Math.PI*u)**2*Math.exp(-(((u-.34)/.28)**2));
    const stop=1-.91*smooth((u-.67)/.33);
    return [v.x,v.y+lane*.016*lesion,
      v.z+(.020+.006*lesion)*Math.sin(a)*stop-.022*stop-.005];
  };
}
const tendonMatrix=sweep(tendonCore(0),82,42,tendonCore(1));
for(let i=0;i<fiberCount;i++) {
  const lane=(i/(fiberCount-1)-.5)*2;
  const phase=i*2.399;
  function fiber(change:number):Sample {
    return (u,a)=>{
      const {x,y,z,focus}=bundlePoint(u,lane,phase,change);
      // Each fascicle blends into a different point on the superficial muscle surface.
      const taper=(.48+.52*smooth(u/.09))*(1-.93*smooth((u-.70)/.30));
      const radius=(.0076+.0017*Math.cos(phase+u*3))*taper*(1+focus*(.23+.54*Math.cos(phase+u*13)));
      return [x,y+radius*Math.cos(a)+.0018*Math.sin(16*u+phase),z+radius*.68*Math.sin(a)];
    };
  }
  const g=sweep(fiber(0),74,9,fiber(1));
  const tones:number[]=[];
  for(let j=0;j<=74;j++) {
    const fade=smooth((j/74-.62)/.38);
    for(let k=0;k<=9;k++){
      const tone=.79+.14*Math.sin(phase+3*k/9+.48*Math.sin(j/12));
      tones.push(tone*(1-.16*fade),tone*(1-.32*fade),tone*(1-.21*fade));
    }
  }
  g.setAttribute('color',new Float32BufferAttribute(tones,3));
  fiberGeometry.push(g);
}
// Muscle belly and the long distal tendon share their myotendinous junction.
function belly(active:boolean):Sample {
  return (u,a)=>{
    const spindle=Math.sin(Math.PI*u)**.76;
    const x=-1.01+(1.83-(active?.032:0))*u;
    const y=.122+.024*Math.sin(Math.PI*u)-.026*u;
    const z=.27+.013*Math.sin(Math.PI*u)-.047*u;
    const w=(.034+.158*spindle)*(1+(active?.09:0)*spindle);
    return [x,y+w*Math.cos(a),z+(.025+.099*spindle)*Math.sin(a)];
  };
}
const muscle=sweep(belly(false),76,40,belly(true));
const grain:number[]=[];
const pigment=new Color();
for(let i=0;i<=76;i++) for(let j=0;j<=40;j++) {
  const u=i/76, a=tau*j/40;
  const v=.65+.21*(.5+.5*Math.sin(a*12-u*9))+.09*Math.sin(Math.PI*u);
  pigment.setRGB(v,v,v);
  grain.push(pigment.r,pigment.g,pigment.b);
}
muscle.setAttribute('color',new Float32BufferAttribute(grain,3));

// The dorsal wrist acts as a guide for the distal tendon. The last control
// point is on the rotating third metacarpal, not on a fixed point in space.
function distal(angle:number):Sample {
  const end=insertion(angle);
  const path=new CatmullRomCurve3([
    new Vector3(.56-.032*angle/.57,.11,.26),new Vector3(.85,.11,.224),
    new Vector3(1.10,.13,.187),new Vector3(1.28,.14,.155),
    new Vector3(1.36+.04*Math.cos(angle),.12+.075*Math.sin(angle),.13),new Vector3(...end),
  ]);
  const guide=Array.from({length:45},(_,i)=>path.getPoint(i/44));
  return (u,a)=>{
    const p=guide[Math.round(u*44)], w=.018+.035*(1-smooth(u/.39))-.005*smooth((u-.94)/.06);
    return [p.x,p.y+w*Math.cos(a),p.z+.70*w*Math.sin(a)];
  };
}
function DistalTendon({angle,monochrome}:{angle:number;monochrome:boolean}) {
  const geometry = useMemo(() => sweep(distal(0), 44, 12), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  // Linear interpolation between the two extreme poses would leave the arc
  // traced by the metacarpal. Follow the rotated insertion in every pose.
  useLayoutEffect(() => {
    const sample = distal(angle);
    const positions = geometry.getAttribute('position');
    for (let i = 0; i <= 44; i++) {
      for (let j = 0; j <= 12; j++) {
        positions.setXYZ(i * 13 + j, ...sample(i / 44, tau * j / 12));
      }
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }, [angle, geometry]);
  return <mesh name="distal-ecrb-tendon" geometry={geometry}>
    <meshStandardMaterial color={monochrome?'#d7d7d7':'#d1cba8'} roughness={.45}/>
  </mesh>;
}
const arrowColor='#a0e2d1';
export default function Model({diseased,t,opacity,monochrome}:ModelProps) {
  const {effort,angle,remodeling}=mechanics(t);
  const altered=useMemo(()=>[diseased?remodeling:0],[diseased,remodeling]);
  const contracted=useMemo(()=>[effort],[effort]);
  return <group name="lateral-elbow-extensor-chain">
    <Limb angle={angle} opacity={opacity} monochrome={monochrome}/>
    <mesh geometry={muscle} morphTargetInfluences={contracted}>
      <meshStandardMaterial vertexColors color={monochrome?'#858585':'#a8798f'} roughness={.72}/>
    </mesh>
    <DistalTendon angle={angle} monochrome={monochrome}/>
    <group name="common-extensor-origin">
      <mesh geometry={tendonMatrix} morphTargetInfluences={altered}>
        <meshStandardMaterial color={monochrome?'#939393':'#a09e89'} roughness={.73}/>
      </mesh>
      {fiberGeometry.map((g,i)=><mesh key={i} geometry={g} morphTargetInfluences={altered}>
        <meshStandardMaterial vertexColors={!monochrome} color={monochrome?(i%3?'#dadada':'#bfbfbf'):(i%3?'#dbd2af':'#b5b79d')} roughness={.57}/>
      </mesh>)}
    </group>
    {effort>.035 && <group name="symbolic-tendon-pull" position={[-1.48,.36,.44]} rotation={[0,0,-1.51]} scale={[1,.65+.35*effort,1]}>
      <mesh position={[0,.20,0]}><cylinderGeometry args={[.016,.016,.40,12]}/><meshBasicMaterial color={monochrome?'#eee':arrowColor}/></mesh>
      <mesh position={[0,.44,0]}><coneGeometry args={[.057,.11,12]}/><meshBasicMaterial color={monochrome?'#eee':arrowColor}/></mesh>
    </group>}
  </group>;
}
