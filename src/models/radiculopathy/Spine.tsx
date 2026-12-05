import { useMemo } from 'react';
import { DoubleSide, Matrix4, Quaternion, Vector3 } from 'three';
import { Disc, levelSpacing, type Region } from './Disc';
import { NeuralStructures } from './Nerves';
import { Vertebra } from './Vertebra';
import { BodyLocator } from './Distribution';
import { Tube, type Point } from './geometry';

const lateralPose=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(0,0,1),new Vector3(-1,0,0),new Vector3(0,-1,0)));
const vertices:Point[]=[[-1.20,-1.27,.0],[1.20,-1.27,.0],[1.20,.82,.0],[-1.20,.82,.0],[-1.20,-1.27,.0]];
const planeEdges=vertices.slice(1).map((p,i)=>[vertices[i],p]);
function LocalizingPlane() {
  return <group name="selected-axial-plane" position={[0,0,.083]}>
    <mesh position={[0,-.225,0]}><planeGeometry args={[2.4,2.09]}/><meshBasicMaterial color="#9ce9c9" transparent opacity={.085} depthWrite={false} side={DoubleSide}/></mesh>
    {planeEdges.map((p,i)=><Tube key={i} path={p} radius={.008} color="#addec9" segments={3}/>)}
  </group>;
}
export function Spine({region,amount,sagittal}:{region:Region;amount:number;sagittal:boolean}) {
  const spacing=levelSpacing(region);
  const levels=sagittal?[-1.5,-.5,.5,1.5]:[-.5];
  const skeleton=<group name="shared-osseous-reference">
    {levels.map(i=><group key={i} position={[0,0,i*spacing]}><Vertebra region={region} height={spacing-(region==='lumbar'?.162:.139)} oneSide={sagittal}/></group>)}
    {sagittal && [-1,1].map(i=><group key={i} position={[0,0,i*spacing]}><Disc region={region} amount={0}/></group>)}
    <Disc region={region} amount={amount} target/>
    <NeuralStructures region={region} amount={amount} sagittal={sagittal}/>
  </group>;
  if(!sagittal)return skeleton;
  return <>
    <BodyLocator region={region}/>
    <group position={[.17,0,0]} rotation={[.035,-.145,-.015]}>
      <group quaternion={lateralPose}>{skeleton}<LocalizingPlane/></group>
    </group>
  </>;
}
