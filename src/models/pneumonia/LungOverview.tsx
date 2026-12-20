import { useEffect, useMemo } from 'react';
import { Color, DoubleSide } from 'three';
import { buildHeartBase } from '../../anatomy/geometry';
import { breathVolume, mix, sheet, SurfaceMesh, tau, Tube, unit, type Point } from './geometry';

const blue = new Color('#31576f'), mint = new Color('#76a9a3'), violet = new Color('#747ca0');
const obliqueY = (angle: number) => -.17 - .46 * Math.sin(angle) + .38 * Math.cos(angle);
const horizontalY = (angle: number) => .12 + .045 * Math.cos(angle);
const lower = -1.29, upper = 1.18;
function lungPoint(side: number, y: number, a: number): Point {
  const t = unit((y-lower)/(upper-lower));
  const profile = Math.pow(Math.max(.00001, 1 - t ** 2.55), .56) * (.87 + .13 * Math.sin(Math.PI*t));
  const c = Math.cos(a), s = Math.sin(a);
  const notch = side === 1 ? .27 * Math.exp(-((y + .37) ** 2)/.15) * Math.max(0,-c)**2 * (.67+.33*s) : 0;
  const groove = .041*Math.exp(-((y-obliqueY(a))**2)/.0018)
    + (side === -1 && s >= -.15 && horizontalY(a) >= obliqueY(a)-.04 ? .034*Math.exp(-((y-horizontalY(a))**2)/.0015) : 0);
  const radius = profile - groove;
  const center = .64 + .08*(1-t) -.14*t;
  return [side*(center+(.63+.055*(side===-1 ? 1:0))*radius*c+notch),
    y + .09*(1-c)*Math.exp(-t*16),
    -.09 + .54*radius*s - .075*t];
}
function Lung({ side }: { side: -1|1 }) {
  const data = useMemo(() => {
    const shell = sheet(110,90, (u,v)=>lungPoint(side,mix(lower,upper,v),u*tau), (u,v)=>{
      const angle = u*tau, y=mix(lower,upper,v), sin = Math.sin(angle);
      const region = y < obliqueY(angle) ? blue : side===-1 && y<horizontalY(angle) && sin>0 ? violet : mint;
      const texture = .065*Math.sin(90*u + 9*Math.sin(17*v))*Math.cos(54*v-8*Math.cos(28*u));
      return region.clone().lerp(mint, .20 + texture);
    });
    const base = sheet(72,10,(u,v)=>{
      const edge=lungPoint(side,lower,tau*u);
      return [mix(side*.72,edge[0],v),edge[1]+.13*(1-v),mix(-.08,edge[2],v)];
    });
    function fissure(kind: 'oblique'|'horizontal') {
      const end=kind==='oblique' ? tau : Math.PI+.09;
      const start=kind==='oblique' ? 0 : .13;
      return Array.from({length:80}, (_,i)=>{
        const a=mix(start,end,i/79);
        const p=lungPoint(side,kind==='oblique'?obliqueY(a):horizontalY(a),a);
        return [p[0]+side*.042*Math.cos(a),p[1],p[2]+.042*Math.sin(a)] as Point;
      });
    }
    return {shell, base, major:fissure('oblique'), minor:fissure('horizontal')};
  },[side]);
  return <group name={side===-1?'pulmo-dexter':'pulmo-sinister'}>
    <SurfaceMesh geometry={data.shell} opacity={.44} order={3} roughness={.57}/>
    <SurfaceMesh geometry={data.base} color="#466679" opacity={.49}/>
    <Tube path={data.major} radius={.015} color="#a8c7c7" opacity={.86} detail={78}/>
    {side===-1 && <Tube path={data.minor} radius={.014} color="#adc9ce" opacity={.86} detail={60}/>}
  </group>;
}

const organBranches: {r: number; points: Point[]}[] = [
  {r:.104, points:[[0,1.58,-.04],[.008,1.24,-.065],[0,.87,-.076],[0,.50,-.075]]},
  ...([-1,1] as const).flatMap(side=>{
    const at=(x:number,y:number,z:number): Point=>[side*x,y,z];
    const hilum=at(.47,.20,-.06);
    return [
      {r:.079,points:[at(0,.51,-.075),at(.23,.40,-.075),hilum,at(.63,-.12,-.09),at(.74,-.46,-.11),at(.85,-.78,-.10)]},
      {r:.052,points:[hilum,at(.56,.39,-.05),at(.55,.61,-.08),at(.53,.77,-.1)]},
      {r:.035,points:[at(.57,.37,-.06),at(.77,.50,-.065),at(.91,.60,-.075)]},
      {r:.039,points:[at(.62,-.10,-.08),at(.88,.02,-.10),at(1.00,.10,-.12)]},
      {r:.034,points:[at(.73,-.43,-.11),at(.93,-.44,-.04),at(1.03,-.60,.00)]},
      {r:.024,points:[at(.82,-.72,-.11),at(.72,-.84,-.085),at(.65,-1.01,-.04)]},
      {r:.028,points:[at(.83,-.74,-.10),at(.97,-.84,-.03),at(1.07,-1.02,.02)]},
    ];
  }),
];
const focus: Point=[-.93,-.88,.13];
const cutCorners: Point[]=[[-.37,-.17,0],[.37,-.17,0],[.37,.17,0],[-.37,.17,0],[-.37,-.17,0]];
function SlicePlane() {
  const edges=useMemo(()=>cutCorners.slice(1).map((to,i)=>[cutCorners[i],to]),[]);
  return <group position={focus} rotation={[-.75,0,.08]} name="lower-lobe:section-plane">
    <mesh><planeGeometry args={[.74,.34]}/><meshBasicMaterial color="#a5f4dc" side={DoubleSide} opacity={.12} transparent depthWrite={false}/></mesh>
    {edges.map((edge,i)=><Tube key={i} path={edge} radius={.008} color="#b3f3df"/>)}
  </group>;
}
function Mediastinum() {
  const parts=useMemo(()=>buildHeartBase(false),[]);
  useEffect(()=>()=>parts.forEach(p=>p.geometry.dispose()),[parts]);
  return <group name="cor" position={[.105,-.40,.25]} scale={.50} rotation={[0,.04,-.15]}>
    {parts.map((p,i)=><mesh key={i} geometry={p.geometry}>
      <meshStandardMaterial color={i===0?'#686184':'#6b7592'} roughness={.8}/>
    </mesh>)}
  </group>;
}
export function LungOverview({phase,disease}: {phase:number;disease:number}) {
  const inspiration=breathVolume(phase);
  const patches=useMemo(()=>{
    const blob=sheet(48,24,(u,v)=>{
      const lat=Math.PI*(v-.5), a=u*tau;
      const r=1+.13*Math.cos(a*5+lat)*Math.cos(lat)*.7+.08*Math.sin(3*a-lat*4);
      return [.32*r*Math.cos(lat)*Math.cos(a),.18*r*Math.sin(lat)+.033*Math.cos(a)*Math.cos(lat),.13*r*Math.cos(lat)*Math.sin(a)];
    },(u,v)=>new Color('#986eac').lerp(new Color('#c4b3d1'),.24+.23*Math.sin(tau*u*6+v*9)**2));
    return blob;
  },[]);
  return <group name="pneumonia:thorax">
    <group scale={[1+.033*inspiration,1+.022*inspiration,1+.04*inspiration]}>
      <Lung side={-1}/><Lung side={1}/>
      {organBranches.map(({points,r},i)=><Tube key={i} path={points} radius={r} color={i===0?'#a6c0bd':'#7ab3ac'}/>)}
      {Array.from({length:10},(_,i)=><mesh key={i} position={[.004,.57+i*.103,-.075+.035*(i/9)**2]} rotation={[Math.PI/2,0,-.36*Math.PI]}>
        <torusGeometry args={[.106,.012,7,26,Math.PI*1.72]}/><meshStandardMaterial color="#779997"/>
      </mesh>)}
      {disease>.001 && <group position={focus} scale={.42+.58*disease} name="intraparenchymal-focus">
        <SurfaceMesh geometry={patches} opacity={.82*disease} order={4}/>
      </group>}
      <SlicePlane/>
      <group name="anchor:pulmo-dexter" position={lungPoint(-1,.65,.73)}/>
      <group name="anchor:lobus-inferior" position={focus}/>
    </group>
    <Mediastinum/>
  </group>;
}
