import { useMemo } from 'react';
import { Color, DoubleSide, Vector3 } from 'three';
import { bowelPath, frameAt, outerRadius, point } from './anatomy';
import { Mesentery } from './Mesentery';
import { curve, mix, surface, tau, Tissue, Tube, type Point } from './geometry';

const colon=curve([
  [-.96,-.77,-.04],[-1.04,-.44,-.09],[-1.04,.11,-.13],[-.98,.56,-.13],[-.86,.79,-.11],
  [-.56,.76,-.07],[-.18,.65,.025],[.17,.65,.034],[.53,.77,-.04],[.83,.91,-.12],[.99,.77,-.135],
  [1.03,.45,-.15],[1.03,-.09,-.15],[.98,-.58,-.10],[.76,-.86,.02],[.51,-.94,.11],
  [.27,-.81,.12],[.12,-.89,.04],[.055,-1.29,-.065],
]);
const spareJejunum:Point[]=[[.40,.74,-.21],[.57,.53,-.20],[.51,.39,-.19],[.16,.37,-.25],
  [-.26,.43,-.22],[-.55,.50,-.17],[-.72,.40,-.13],[-.59,.28,-.13],[-.29,.24,-.17],
  [.11,.23,-.14],[.42,.18,-.15],[.54,.10,-.12],[.36,.06,-.107],[-.08,.095,-.10],
  [-.49,.18,-.105],[-.72,.20,-.08],[-.755,.115,.01]];
const distalIleum:Point[]=[[.75,-.51,-.002],[.83,-.61,-.015],[.73,-.72,-.025],[.48,-.74,-.075],
  [.21,-.68,-.11],[-.07,-.68,-.12],[-.21,-.77,-.08],[-.39,-.82,-.025],[-.62,-.72,.005],[-.91,-.63,-.015]];
const rect:Point[]=[[-.28,-.22,0],[.28,-.22,0],[.28,.22,0],[-.28,.22,0],[-.28,-.22,0]];
const edges=rect.slice(1).map((p,i)=>[rect[i],p]);
export function Overview() {
  const g=useMemo(()=>{
    const coat=surface(200,35,(u,v)=>{
      const p=colon.getPointAt(u),t=colon.getTangentAt(u),a=v*tau;
      const side=new Vector3(-t.y,t.x,0).normalize();
      const r=.122+.029*(.5-.5*Math.cos(31*tau*u+.66*Math.sin(3*a)))**.7;
      return p.addScaledVector(side,r*Math.cos(a)).add(new Vector3(0,0,r*Math.sin(a))).toArray();
    },(u,v)=>new Color('#486577').lerp(new Color('#748b89'),.29+.09*Math.sin(u*174+v*9)));
    const loop=surface(120,40,(u,v)=>point(u,'healthy',v*tau,outerRadius(u,'healthy',0)),
      (u,v)=>new Color('#708b92').lerp(new Color('#9bb5ab'),.32+.12*Math.sin(u*91+3*v)));
    return {coat,loop};
  },[]);
  return <group name="bowel-obstruction:abdominal-overview">
    <Tissue geometry={g.coat} opacity={.70}/>
    <mesh name="caecum" position={[-.966,-.748,-.041]} scale={[.147,.179,.143]}>
      <sphereGeometry args={[1,26,18]}/><meshStandardMaterial color="#667f8a"/>
    </mesh>
    <Tube path={spareJejunum} radius={.076} color="#64838b" segments={144}/>
    <Tube path={distalIleum} radius={.075} color="#6e8d93" segments={98}/>
    <group position={[0,-.25,0]} scale={.5}>
      <Mesentery variant="healthy" amount={0}/>
      <Tissue geometry={g.loop}/>
      <group name="anchor:small-bowel" position={frameAt(.29,'healthy').c}/>
    </group>
    <group name="regional-cut-plane" position={[.086,-.16,.112]} rotation={[.13,-.23,0]}>
      <mesh><planeGeometry args={[.56,.44]}/><meshBasicMaterial color="#9ee7cc" transparent opacity={.14} side={DoubleSide} depthWrite={false}/></mesh>
      {edges.map((p,i)=><Tube key={i} path={p} radius={.006} color="#b5e5cc"/>)}
    </group>
  </group>;
}
