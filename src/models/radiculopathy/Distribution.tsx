import { useEffect, useLayoutEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { Color, DoubleSide, Float32BufferAttribute, type BufferGeometry } from 'three';
import { buildBody } from '../../anatomy/geometry';
import { clamp, ease } from './geometry';
import type { Region } from './Disc';

type Shape={index:number;side:number;kind:'core'|'arm'|'leg'|'foot'|'finger'|'toe'};
function catalogue(index:number): Shape {
  if(index<2)return {index,side:0,kind:'core'};
  const part=(index-2)%13;
  return {index,side:index<15?-1:1,kind:part===0?'arm':part===1?'leg':part===2?'foot':part<8?'finger':'toe'};
}
const gate=(v:number,lo:number,hi:number)=>ease((v-lo)/(hi-lo));
function dermatome(m:Shape,x:number,y:number,z:number) {
  if(m.side!==1)return 0;
  if(m.kind==='leg'){
    const center=.48+clamp((-y-5.3)/1.9)*.065;
    return gate(-y,5.10,5.62)*gate(x-center,-.018,.112)*gate(z,-.22,-.064);
  }
  if(m.kind==='foot'){
    const dorsum=gate(y,-7.55,-7.44);
    return dorsum*gate(z,-.21,-.018)*(1-.76*gate(x,.66,.78));
  }
  if(m.kind==='toe')return m.index<=24?gate(y,-7.57,-7.528):0;
  if(m.kind==='arm')return gate(x,2.68,3.12)*gate(y,1.23,1.39)*gate(z,-.21,-.10);
  if(m.kind==='finger')return m.index===18?1:0;
  return 0;
}
let cached:ReturnType<typeof prepareBody>|undefined;
function prepareBody() {
  const body=buildBody();
  // Only skin is drawn here; release the scanner layers that were built alongside it.
  [body.wire,body.contours,body.arteries,body.veins].forEach(g=>g.dispose());
  return body.surfaces.map((g,i)=>{
    const m=catalogue(i),position=g.getAttribute('position'),patch:number[]=[];
    for(let j=0;j<position.count;j++)patch.push(dermatome(m,position.getX(j),position.getY(j),position.getZ(j)));
    g.setAttribute('skinPatch',new Float32BufferAttribute(patch,1));
    return {g,...m};
  });
}
function skinShapes() {return cached??=prepareBody();}
/** The color attribute lives on this particular display mesh. Explicit upload
 * and invalidation also repaint a static frame when only its variant changes. */
function PaintedSkin({source,strength,context}:{source:BufferGeometry;strength:number;context:boolean}) {
  const {invalidate}=useThree();
  const geometry=useMemo(()=>{
    const g=source.clone();
    g.setAttribute('color',new Float32BufferAttribute(new Float32Array(g.getAttribute('position').count*3),3));
    return g;
  },[source]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  useLayoutEffect(()=>{
    const mask=geometry.getAttribute('skinPatch'), color=geometry.getAttribute('color');
    const base=new Color(context?'#647984':'#738896'), pigment=new Color('#89eeb2');
    const mixColor=new Color();
    for(let i=0;i<color.count;i++){
      const amount=Math.min(1,1.20*mask.getX(i))*strength;
      mixColor.copy(base).lerp(pigment,amount);
      color.setXYZ(i,mixColor.r,mixColor.g,mixColor.b);
    }
    color.needsUpdate=true;
    invalidate();
  },[geometry,strength,context,invalidate]);
  return <mesh geometry={geometry}><meshStandardMaterial vertexColors roughness={.92} side={DoubleSide}/></mesh>;
}function Skin({region,strength,context,locator=false}: {region:Region;strength:number;context:boolean;locator?:boolean}) {
  const shapes=useMemo(skinShapes,[]);
  return <group dispose={null}>{shapes.map(({index,kind,side,g})=>{
    const arm=kind==='arm'||kind==='finger',leg=kind==='leg'||kind==='foot'||kind==='toe';
    const selected=side===1 && (region==='lumbar'?leg:arm);
    if(!context&&!selected)return null;
    const mesh=selected&&!locator
      ?<PaintedSkin source={g} strength={strength} context={context}/>
      :<mesh name={'skin:'+index} geometry={g}>
        <meshStandardMaterial color={locator?'#516772':'#647984'} roughness={.92} side={DoubleSide}/>
      </mesh>;    if(context&&arm)return <group key={index} position={[side*1.22,1.27,0]} rotation={[0,0,-side*1.26]}>
      <group position={[-side*1.22,-1.27,0]}>{mesh}</group>
    </group>;
    return <group key={index}>{mesh}</group>;
  })}</group>;
}
export function BodyLocator({region}:{region:Region}) {
  const y=region==='lumbar'?-1.40:1.99;
  return <group position={[-1.09,0,-.48]} scale={.231} rotation={[0,-.97,0]}>
    <group position={[0,2.00,0]}>
      <Skin region={region} context locator strength={0}/>
      <mesh position={[0,y,0]} rotation={[Math.PI/2,0,0]} scale={region==='lumbar'?[.85,.48,1]:[.36,.28,1]}>
        <torusGeometry args={[1,.028,8,42]}/><meshBasicMaterial color="#a2e8c9"/>
      </mesh>
    </group>
  </group>;
}
export function Distribution({region,affected,phase}:{region:Region;affected:boolean;phase:number}) {
  const strength=affected?.32+.68*ease(phase/.55):0;
  return <group name="representative-skin-distribution">
    <group position={[-.73,0,-.16]} scale={.185} rotation={[.045,-.18,0]}>
      <group position={[0,2,0]}><Skin region={region} strength={strength} context/></group>
    </group>
    {region==='lumbar'?<group position={[.30,.02,0]} rotation={[.41,-.54,.04]} scale={.545}>
      <group position={[-.53,4.79,0]}>
        <Skin region={region} strength={strength} context={false}/>
        <group name="anchor:skin-proximal" position={[.68,-6.29,.035]}/>
        <group name="anchor:skin-distal" position={[.53,-7.44,.31]}/>
      </group>
    </group>:<group position={[.31,.015,0]} rotation={[.13,-.13,-1.48]} scale={.65}>
      <group position={[-3.21,-1.27,0]}>
        <Skin region={region} strength={strength} context={false}/>
        <group name="anchor:skin-proximal" position={[3.51,1.42,.023]}/>
        <group name="anchor:skin-distal" position={[4.68,1.53,.041]}/>
      </group>
    </group>}
  </group>;
}
