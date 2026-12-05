import { useMemo } from 'react';
import { Color, DoubleSide, Vector3 } from 'three';
import { clamp, curve, mix, surface, tau, Tissue, Tube, type Point } from './geometry';

// Frontal patient orientation. The descending colon lies on the viewer's right.
const colonAxis=curve([
  [-.93,-.83,.07],[-1.02,-.55,.04],[-1.03,-.17,-.01],[-1.00,.25,-.05],
  [-.96,.66,-.06],[-.82,.82,-.04],[-.52,.74,.045],[-.22,.64,.11],
  [.09,.61,.16],[.42,.70,.10],[.70,.94,-.015],[.91,.98,-.07],
  [1.02,.76,-.10],[1.02,.38,-.10],[1.00,-.02,-.10],[.97,-.39,-.08],
  [.92,-.72,-.01],[.72,-.95,.12],[.51,-.98,.19],[.33,-.81,.20],
  [.16,-.86,.10],[.09,-1.10,-.02],[.05,-1.40,-.09],
]);
const base = new Color('#607a91'), light = new Color('#92b3aa');
function radius(t:number,a:number) {
  const sac=.5-.5*Math.cos(t*tau*34+.67*Math.sin(a*3+.18*Math.sin(t*11)));
  const bulge=.034*Math.sin(Math.PI*sac/2)**1.4;
  const haustra=(1-clamp((t-.87)/.09))*(.79+.21*Math.sin(1.5*a)**2);
  const pouch=.029*Math.exp(-((t-.034)**2)/.003);
  return .137 + pouch + haustra*(bulge+.014*Math.cos(3*a));
}
function colonPoint(t:number,a:number,offset=0): Point {
  const p=colonAxis.getPointAt(t), tangent=colonAxis.getTangentAt(t);
  const inPlane=new Vector3(tangent.y,-tangent.x,0).normalize();
  const front=new Vector3().crossVectors(inPlane,tangent).normalize();
  const r=radius(t,a)+offset;
  return p.addScaledVector(inPlane,r*Math.cos(a)).addScaledVector(front,r*Math.sin(a)).toArray();
}
const ileum:Point[]=[
  [-.64,.34,-.24],[-.35,.44,-.26],[.16,.38,-.22],[.50,.46,-.19],[.65,.34,-.24],[.51,.24,-.27],
  [.08,.19,-.25],[-.46,.23,-.23],[-.66,.13,-.23],[-.62,-.01,-.20],[-.34,-.035,-.17],
  [.15,.025,-.21],[.49,-.07,-.29],[.60,-.18,-.28],[.46,-.27,-.26],[.10,-.23,-.19],
  [-.29,-.17,-.18],[-.57,-.22,-.23],[-.63,-.36,-.18],[-.37,-.46,-.16],
  [.065,-.39,-.20],[.38,-.44,-.22],[.44,-.57,-.18],[.20,-.63,-.17],[-.06,-.57,-.16],
  [-.32,-.54,-.16],[-.48,-.66,-.08],[-.68,-.63,-.01],[-.90,-.67,.08],
];
const appendix:Point[]=[[-.90,-.90,.08],[-.88,-1.06,.11],[-.97,-1.17,.14],[-1.03,-1.15,.16]];
const focus:Point=[1.01,-.08,.08];
const rectangle:Point[]=[[-.235,-.37,0],[.235,-.37,0],[.235,.37,0],[-.235,.37,0],[-.235,-.37,0]];
const cutEdges=rectangle.slice(1).map((p,i)=>[rectangle[i],p]);

export function ColonOverview() {
  const g=useMemo(()=>{
    const coat=surface(260,48,(u,v)=>colonPoint(u,tau*v),(u,v)=>{
      const fiber=.1*Math.sin(23*tau*u+4*Math.sin(tau*v*3))+.045*Math.sin(81*tau*u)*Math.cos(v*23);
      return base.clone().lerp(light,.39+fiber);
    });
    const bands=[.13,2.25,4.31].map(a=>surface(200,4,(u,v)=>{
      const t=.02+u*.84;
      return colonPoint(t,a+.19*Math.sin(t*7)+.145*(v-.5),.003);
    },()=>new Color('#b5bdad')));
    return {coat,bands};
  },[]);
  return <group name="ibs:colon-overview">
    <group name="ileum"><Tube path={ileum} radius={.077} color="#3c5968" segments={190}/></group>
    <group name="colon"><Tissue geometry={g.coat}/>
      {g.bands.map((b,i)=><Tissue key={i} geometry={b}/>)}
    </group>
    <mesh name="caecum" position={[-.94,-.82,.07]} rotation={[.06,.02,.15]} scale={[.185,.195,.160]}>
      <sphereGeometry args={[1,38,25]}/><meshStandardMaterial color="#719397" roughness={.75}/>
    </mesh>
    <Tube path={appendix} radius={.030} color="#648494"/>
    <group position={focus} rotation={[0,-.33,-.01]} name="colon-descendens:section-plane">
      <mesh><planeGeometry args={[.47,.74]}/><meshBasicMaterial color="#b3f9d5" transparent opacity={.15} depthWrite={false} side={DoubleSide}/></mesh>
      {cutEdges.map((p,i)=><Tube key={i} path={p} radius={.009} color="#c5f4d8"/>)}
    </group>
    <group name="anchor:colon" position={colonPoint(.34,Math.PI/2)}/>
    <group name="anchor:descending" position={focus}/>
  </group>;
}
