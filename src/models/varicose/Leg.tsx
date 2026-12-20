import { useMemo } from 'react';
import { CatmullRomCurve3, Color, DoubleSide, MathUtils, TubeGeometry, Vector3, type MeshStandardMaterial } from 'three';
import { surfaceGeometry, type Point } from '../../anatomy/geometry';

// Medial view: the toes point left, the observer is on the +Z side.
// Each section records height, anterior and posterior extents, and transverse radius.
const sections = [
  [-2,-.98,.24,.115],[-1.96,-1.06,.28,.18],[-1.88,-1.08,.29,.21],
  [-1.80,-.93,.285,.20],[-1.72,-.71,.25,.168],[-1.62,-.48,.20,.145],
  [-1.50,-.29,.168,.143],[-1.38,-.205,.15,.168],[-1.25,-.172,.15,.136],
  [-1,-.162,.19,.149],[-.75,-.175,.245,.18],[-.48,-.198,.318,.214],
  [-.12,-.237,.417,.27],[.24,-.259,.473,.315],[.46,-.274,.439,.306],
  [.70,-.269,.34,.259],[.84,-.294,.28,.244],[.99,-.342,.264,.26],
  [1.12,-.337,.24,.259],[1.25,-.279,.236,.234],[1.46,-.266,.255,.249],
  [1.76,-.298,.293,.278],[2.02,-.328,.32,.303],
];
function section(y:number) {
  let i=1;
  while(i<sections.length-1 && sections[i][0]<y) i++;
  const a=sections[i-1], b=sections[i], p=sections[Math.max(0,i-2)], n=sections[Math.min(sections.length-1,i+1)];
  const d=b[0]-a[0], t=MathUtils.clamp((y-a[0])/d,0,1);
  return [1,2,3].map(k=> (2*t**3-3*t*t+1)*a[k]+(t**3-2*t*t+t)*d*(b[k]-p[k])/(b[0]-p[0])+
    (-2*t**3+3*t*t)*b[k]+(t**3-t*t)*d*(n[k]-a[k])/(n[0]-a[0]));
}
function medialDepth(x:number,y:number) {
  const [a,b,r]=section(y);
  return r*Math.sqrt(Math.max(.02,1-((x-(a+b)/2)/((b-a)/2))**2));
}
const shell=surfaceGeometry((y,theta)=>{
  const [a,b,r]=section(y);
  return [(a+b)/2+(b-a)/2*Math.sin(theta),y,r*Math.cos(theta)];
},-2,2.02,126,76);
const ankle=section(-2);
const thigh=section(2.02);
const skinShader: MeshStandardMaterial['onBeforeCompile']=shader=>{
  shader.vertexShader='varying vec3 vLeg;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLeg=position;');
  shader.fragmentShader='varying vec3 vLeg;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  float window = smoothstep(.015,.12,vLeg.z)*smoothstep(-1.91,-1.48,vLeg.y)*(1.-smoothstep(1.17,1.62,vLeg.y));
  float rim = pow(1.-abs(dot(normalize(vNormal),vec3(0.,0.,1.))),3.);
  diffuseColor.a *= mix(.94,.12,window) + .10*rim*window;
  diffuseColor.rgb *= .965+.035*sin(vLeg.y*160.+vLeg.x*17.);
  `);
};
type Sites = [number,number][];
function route(points:Sites, inset=.024) {
  return new CatmullRomCurve3(points.map(([x,y])=>new Vector3(x,y,medialDepth(x,y)-inset)));
}
const trunkSites:Sites=[[-.88,-1.86],[-.62,-1.78],[-.36,-1.61],[-.128,-1.39],[-.105,-1.17],[-.104,-.92],[-.1,-.60],[-.084,-.27],[-.067,.10],[-.044,.38],[.014,.64],[.10,.89],[.152,1.06],[.124,1.28],[.09,1.54],[.041,1.84],[.015,2.018]];
const normalSites:Sites=[[.012,-1.19],[.047,-.95],[.081,-.72],[.093,-.49],[.122,-.22],[.126,.08],[.126,.29],[.11,.45],[.08,.57],[.014,.64]];
const varixSites:Sites=[[.012,-1.19],[.047,-.95],[.117,-.80],[.01,-.67],[.05,-.56],[.206,-.52],[.231,-.43],[.101,-.34],[.039,-.24],[.102,-.16],[.123,-.07],[.126,.08],[.135,.18],[.233,.26],[.254,.35],[.13,.426],[.083,.54],[.014,.64]];
const saphena=route(trunkSites,.018);
const normal=route(normalSites,.022);
const varix=route(varixSites,.022);
export const valveTarget:Point=[.126,.08,medialDepth(.126,.08)-.022];
const deepArtery=new CatmullRomCurve3([new Vector3(.045,-1.51,-.046),new Vector3(.059,-1.11,-.055),new Vector3(.059,-.51,-.079),new Vector3(.086,.24,-.084),new Vector3(.109,.97,-.063),new Vector3(.058,1.61,-.075)]);
const tube=(c:CatmullRomCurve3,r:number)=>new TubeGeometry(c,100,r,14,false);
const trunkTube=tube(saphena,.031), healthyTube=tube(normal,.024), varixTube=tube(varix,.043), arterialTube=tube(deepArtery,.027);
const fibers=Array.from({length:11},(_,i)=>{
  const dx=(i-5)*.028;
  return tube(new CatmullRomCurve3([
    new Vector3(.10+dx*.26,-.98,.012),new Vector3(.122+dx*.70,-.57,.037),
    new Vector3(.16+dx,.02,.05),new Vector3(.17+dx*.98,.40,.033),new Vector3(.17+dx*.37,.75,.018)
  ]),.009);
});
function fractionAtValve(c:CatmullRomCurve3) {
  const points=c.getSpacedPoints(400);
  return points.reduce((best,p,i)=>Math.abs(p.y-valveTarget[1])<Math.abs(points[best].y-valveTarget[1])?i:best,0)/400;
}
const smooth=(p:number,a:number,b:number)=>MathUtils.smoothstep(p,a,b);
export function Leg({diseased,phase}:{diseased:boolean;phase:number}) {
  const selected=diseased?varix:normal;
  const origin=useMemo(()=>fractionAtValve(selected),[selected]);
  const forward=smooth(phase,.13,.52), back=smooth(phase,.54,.90);
  const pump=Math.sin(Math.PI*smooth(phase,.11,.70));
  return <group name="crus-mediale">
    <mesh name="skin-window" geometry={shell} renderOrder={3}>
      <meshStandardMaterial color="#699ba1" transparent depthWrite={false} side={DoubleSide} roughness={.69} onBeforeCompile={skinShader}/>
    </mesh>
    {[{s:ankle,y:-2},{s:thigh,y:2.02}].map(({s,y})=><mesh key={y} position={[(s[0]+s[1])/2,y,0]} rotation={[-Math.PI/2,0,0]} scale={[(s[1]-s[0])/2,s[2],1]}>
      <circleGeometry args={[1,72]}/><meshStandardMaterial color="#62868e" side={DoubleSide}/>
    </mesh>)}
    <mesh geometry={arterialTube} name="femoral-popliteal-posterior-tibial-axis"><meshStandardMaterial color="#996c78" roughness={.65}/></mesh>
    <group scale={[1+pump*.065,1,1+pump*.13]} name="musculus-triceps-surae">
      <mesh position={[.139,-.075,-.036]} rotation={[0,0,-.07]} scale={[.166,.834,.128]}>
        <sphereGeometry args={[1,32,40]}/><meshStandardMaterial color="#486875" roughness={.76}/>
      </mesh>
      {fibers.map((g,i)=><mesh key={i} geometry={g}><meshStandardMaterial color="#68858b" roughness={.68}/></mesh>)}
    </group>
    <mesh geometry={trunkTube} name="vena-saphena-magna"><meshStandardMaterial color="#48beb3" roughness={.39} metalness={.1}/></mesh>
    <mesh geometry={diseased?varixTube:healthyTube} name="ramus-superficialis"><meshStandardMaterial color={diseased?'#9a85c0':'#6aa7c0'} roughness={.4} transparent opacity={.52} depthWrite={false}/></mesh>
    <group name="valve-overview" position={valveTarget}>
      {[-1,1].map(side=><mesh key={side} position={[side*(diseased?.027:.014),0,.008]} rotation={[0,0,side*(diseased?.20:.45)]} scale={[.006,.025,.021]}>
        <sphereGeometry args={[1,16,12]}/><meshStandardMaterial color="#e4dfbb" side={DoubleSide}/>
      </mesh>)}
    </group>
    {[-1,0,1].map((lane,i)=>{
      const travel=origin-.14+forward*.205-back*(diseased && i!==2?.19:.018)+i*.012;
      const p=selected.getPointAt(MathUtils.clamp(travel,0,1));
      return <mesh key={i} position={[p.x+lane*.008,p.y,p.z+.008]} scale={[.009,.013,.009]}><sphereGeometry args={[1,12,8]}/><meshBasicMaterial color="#f0ffce"/></mesh>;
    })}
    <object3D name="cutis" position={[-.21,.31,.18]}/><object3D name="saphena" position={saphena.getPointAt(.49)}/>
  </group>;
}
