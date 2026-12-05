import { memo, useMemo } from 'react';
import { Color, DoubleSide, Vector3, type BufferGeometry, type MeshStandardMaterial } from 'three';
import { tract, tube, gutter, bladder, leftUreter, urethra, cortex, medulla, calyces, pyramids, kidneyRoof,
  kidneyShell, ureterWall, ureterLips, urethralWall, vesicalBowl, vesicalRim, vesicalBack,
  vesicalRoof, folds, inflamedFolds, renalSpeckles, type Point } from './utiGeometry';

export type UtiSite='cystitis'|'pyelonephritis';
export interface UtiModelProps {variant:'healthy'|'uti';site:UtiSite;time:number;detail:number;particles?:boolean}
export const utiFraming:Record<'overview'|UtiSite,{target:Point;height:number;yaw:number}>={
  overview:{target:[0,-.05,0],height:5.63,yaw:0},
  cystitis:{target:[0,-1.58,0],height:2.26,yaw:0},
  pyelonephritis:{target:[1.02,1.60,0],height:2.07,yaw:0},
};
export const utiLabels:{id:string;label:string;position:Point}[]=[
  {id:'urethra',label:'Urethra (üretra)',position:[.076,-2.22,.02]},
  {id:'bladder',label:'Vesica urinaria (mesane)',position:bladder(.9,1.7,true)},
  {id:'ureter',label:'Ureter (üreter)',position:leftUreter.getPointAt(.44).toArray()},
  {id:'pelvis',label:'Pelvis renalis (böbrek havuzcuğu)',position:[.89,1.58,.09]},
  {id:'parenchyma',label:'Böbrek parankimi',position:[1.50,1.93,.028]},
];
const ease=(n:number)=>{n=Math.min(1,Math.max(0,n));return n*n*(3-2*n);};
function Part({g,color,opacity=1}:{g:BufferGeometry;color:string;opacity?:number}){
  return <mesh geometry={g}><meshStandardMaterial color={color} roughness={.68} side={DoubleSide} transparent={opacity<1} depthWrite={opacity>=1} opacity={opacity}/></mesh>;
}
const pelvisBowl=tube([[.757,1.43,.04],[.82,1.56,.05],[.89,1.61,.05],[1,1.62,.04]],.083);
function TissueSurface({g,color,extent,renal}:{g:BufferGeometry;color:string;extent:number;renal?:boolean}){
  const shader=useMemo(()=>{
    const strength={value:0};
    const tint={value:new Color(renal?'#df897c':'#d47c83')};
    const mask=renal?
      'vec2 q=(p-vec2(1.35,1.85)); float longitudinal=dot(q,vec2(.76,.65)); float crosswise=dot(q,vec2(-.65,.76)); float d=length(vec2(longitudinal/.435,crosswise/(.13+.14*clamp(longitudinal+.45,0.,1.))));':
      'vec2 q=p-vec2(-.06,-1.23); float d=length(vec2(q.x/.52,(q.y+.10*sin(5.1*p.x))/.23));';
    const compile:MeshStandardMaterial['onBeforeCompile']=s=>{
      s.uniforms.uExtent=strength;s.uniforms.uTint=tint;
      s.vertexShader='varying vec2 tissueXY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n tissueXY=position.xy;');
      s.fragmentShader='uniform float uExtent; uniform vec3 uTint; varying vec2 tissueXY;\n'+s.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\n vec2 p=tissueXY; '+mask+
        'float noise=sin(p.x*29.+sin(p.y*20.))*cos(p.y*27.); d+=.085*noise; diffuseColor.rgb=mix(diffuseColor.rgb,uTint*(1.+.08*noise),uExtent*(1.-smoothstep(.52,1.19,d)));');
    };
    return {strength,compile};
  },[renal]);
  shader.strength.value=extent;
  return <mesh geometry={g}><meshStandardMaterial color={color} roughness={.70} side={DoubleSide}
    onBeforeCompile={shader.compile} customProgramCacheKey={()=>renal?'uti-renal':'uti-vesical'}/></mesh>;
}
const Kidney=memo(function Kidney({side,roof,extent=0}:{side:number;roof:number;extent?:number}){
  return <group name={side===1?'Ren sinister':'Ren dexter'} position={[0,side===1?0:-.14,0]} scale={[side,1,1]}>
    <Part g={kidneyShell} color="#817399"/><TissueSurface g={cortex} color="#a18cae" extent={extent} renal/>
    <TissueSurface g={medulla} color="#766b93" extent={extent} renal/>
    {pyramids.map((g,i)=><TissueSurface key={i} g={g} color="#978aaf" extent={extent} renal/>)}
    <group name="Pelvis renalis"><Part g={pelvisBowl} color="#90cec2"/>
      {calyces.map((g,i)=><Part key={i} g={g} color="#92d7c4"/>)}</group>
    {roof>.005&&<Part g={kidneyRoof} color="#9bc5cf" opacity={roof}/>}
  </group>;
});
const Bladder=memo(function Bladder({roof,extent}:{roof:number;extent:number}){
  return <group name="Vesica urinaria">
    <Part g={vesicalBack} color="#606d99"/><TissueSurface g={vesicalBowl} color="#696d98" extent={extent}/><TissueSurface g={vesicalRim} color="#a4a4c7" extent={extent}/>
    {folds.map((g,i)=><TissueSurface key={i} g={g} color="#a19eb7" extent={extent}/>)}
    {[-1,1].map(side=><mesh key={side} position={[side*.36,-1.54,-.20]} scale={[.044,.021,.009]}><sphereGeometry args={[1,16,8]}/><meshStandardMaterial color="#314e59"/></mesh>)}
    {roof>.005&&<Part g={vesicalRoof} color="#aac5d3" opacity={roof}/>}
  </group>;
});
const lowerRoute=tract([[0,-1.94,-.008],[.03,-1.80,-.04],[-.07,-1.50,-.09],[-.13,-1.24,-.15],[.05,-1.13,-.19]]);
const junctionRoute=tract([[0,-1.94,-.008],[.07,-1.79,-.04],[.22,-1.56,-.06],leftUreter.getPointAt(1).toArray()]);
const renalRoute=tract([leftUreter.getPointAt(0).toArray(),[.89,1.59,.09],[1.07,1.64,.09],[1.23,1.77,.08]]);
const shapeWarm='#ffad76', shapeCool='#9ef7d7';
function location(site:UtiSite,t:number){
  if(site==='cystitis') return t<2 ? urethra.getPointAt(ease(t/2)):lowerRoute.getPointAt(ease((t-2)/2));
  if(t<2) return urethra.getPointAt(ease(t/2));
  if(t<3) return junctionRoute.getPointAt(ease(t-2));
  if(t<6) return leftUreter.getPointAt(1-ease((t-3)/3));
  return renalRoute.getPointAt(ease((t-6)/1.1));
}
function Ascent({site,time}:{site:UtiSite;time:number}){
  const stop=site==='cystitis'?4:7.1;
  return <group name="Şematik yükseliş">
    {Array.from({length:7},(_,i)=>{
      const t=time-i*.16;
      if(t<0||t>stop+.3)return null;
      const p=location(site,t);p.z+=.027;
      return <mesh key={i} position={p} rotation={[.12,0,.45*Math.sin(i*1.78)]} scale={[.019,.035,.019]}>
        <capsuleGeometry args={[1,1,3,8]}/><meshBasicMaterial color={shapeWarm}/>
      </mesh>;
    })}
  </group>;
}
const urinePath=(side:number,u:number)=>{
  const p=leftUreter.getPointAt(u);
  if(side===-1){p.x*=-1;p.y-=.14*(1-u);}
  p.x+=side*.026;p.z+=.018;return p;
};
function Urine({time}:{time:number}){
  return <group name="Böbrekten mesaneye idrar akışı">
    {[-1,1].flatMap(side=>Array.from({length:6},(_,i)=>{
      const u=(time*.24+i/6+.037*(side+1))%1;
      const p=urinePath(side,u);
      return <mesh key={side+':'+i} position={p} scale={[.024,.029,.024]}>
        <sphereGeometry args={[1,9,7]}/><meshBasicMaterial color={shapeCool}/>
      </mesh>;
    }))}
  </group>;
}
// The right renal hilum sits slightly lower; the right ureter still ends at
// its own bladder orifice, not below it.
const rightUreter=tract(Array.from({length:35},(_,i)=>{
  const u=i/34,p=leftUreter.getPointAt(u);return [-p.x,p.y-.14*(1-u),p.z] as Point;
}));
const rightWall=gutter(rightUreter,.075,Math.PI,Math.PI*2);
const rightLips=[-1,1].map(side=>tube(Array.from({length:35},(_,i)=>{
  const u=i/34,p=rightUreter.getPointAt(u),v=rightUreter.getTangentAt(u);
  return p.addScaledVector(new Vector3(-v.y,v.x,0).normalize(),side*.075).toArray();
}),.009));
const pelvicBrim=[-1,1].map(s=>tube([[s*.22,-.91,-.69],[s*.65,-.76,-.65],[s*.99,-.68,-.51],
  [s*1.20,-.81,-.41],[s*1.06,-1.22,-.40],[s*.87,-1.50,-.49],[s*.69,-1.77,-.58]],.068));
const Tissue=memo(function Tissue({detail,bladderExtent,kidneyExtent}:{detail:number;bladderExtent:number;kidneyExtent:number}){
  const roof=.22*(1-ease(detail));
  return <group>
    <group name="Pelvik kemik sınırı">
      {pelvicBrim.map((g,i)=><Part key={i} g={g} color="#728098" opacity={.26-.14*ease(detail)}/>)}
    </group>
    <Kidney side={-1} roof={roof}/><Kidney side={1} roof={roof} extent={kidneyExtent}/>
    <Bladder roof={roof} extent={bladderExtent}/><Part g={urethralWall} color="#8f85a4"/>
    {[ureterWall,rightWall].map((g,i)=><Part key={i} g={g} color="#357f7a"/>)}
    {[...ureterLips,...rightLips].map((g,i)=><Part key={i} g={g} color="#a5dbcb"/>)}
    {detail<.35&&<mesh position={[0,-.02,.20]} rotation={[-.08,.09,0]}>
      <planeGeometry args={[3.65,5.14]}/><meshBasicMaterial color="#79d8c1" transparent opacity={.04*(1-detail/.35)} depthWrite={false} side={DoubleSide}/></mesh>}
  </group>;
});
export function UtiModel({variant,site,time,detail,particles=true}:UtiModelProps){
  const t=Math.min(8,Math.max(0,time));
  const lower=site==='cystitis', extent=variant==='healthy'?0:ease(lower?(t-3.2)/2.2:(t-6)/1.55);
  return <group name={'uti-'+variant} dispose={null}>
    <Tissue detail={detail} bladderExtent={lower?extent:0} kidneyExtent={lower?0:extent}/>
    {extent>.002&&(lower?<group name="Mesane mukozası ve duvarı">
      {inflamedFolds.filter((_,i)=>i>1&&i<10).map((g,i)=><Part key={i} g={g} color="#cb8791" opacity={extent*.65}/>)}
    </group>:<group name="Havuzcuk ve parankim tutulumu">
      <group position={[0,0,.012]}><Part g={pelvisBowl} color="#e8a185" opacity={extent}/></group>
      {renalSpeckles.map((p,i)=><mesh key={i} position={p} scale={[.014,.022,.012]}>
        <sphereGeometry args={[1,7,6]}/><meshBasicMaterial color="#f6bc99" transparent opacity={extent}/></mesh>)}
    </group>)}
    {particles&&<><Urine time={t}/>{variant==='uti'&&<Ascent site={site} time={t}/>}</>}
    {utiLabels.map(a=><object3D key={a.id} name={'anchor:'+a.id} position={a.position}/>)}
  </group>;
}
