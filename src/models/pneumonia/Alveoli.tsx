import { useEffect, useMemo } from 'react';
import { Color, LatheGeometry, Quaternion, Vector2, Vector3 } from 'three';
import { breathVolume, curveThrough, mix, sheet, SurfaceMesh, tau, Tube, unit, type Point } from './geometry';

const neck = .90;
const inlet = Math.sqrt(1-neck*neck);
const front = .09;
const background = new Color('#20384b'), edge = new Color('#849baf');
const axis = new Vector3(0,1,0);
const centerAt = (q: number) => .055*Math.sin(2.7*q+.4) - .04*q;
const widthAt = (q: number) => Math.sqrt(Math.max(0,1-q*q))*(1+.034*Math.sin(3*q+.45));
const depthAt = (q: number) => .73*Math.sqrt(Math.max(0,1-q*q));
function bowl(q:number, a:number): Point {
  return [centerAt(q)+widthAt(q)*Math.cos(a),q,front+depthAt(q)*Math.sin(a)];
}
const wetLevel = (burden:number) => mix(-.98,.24,burden);
function chamberGeometry() {
  const wall = sheet(66,48,(u,v)=>bowl(mix(-.999,neck,v),mix(-Math.PI,0,u)), (u,v)=>{
    const cavity = Math.sin(Math.PI*u)**.72;
    const grain=.027*Math.sin(u*37+2*Math.sin(18*v))*Math.sin(v*51+12*u);
    return edge.clone().lerp(background,unit(.30+.68*cavity+grain));
  });
  const makeRim = (sign:number) => sheet(8,64,(u,v)=>{
    const q=mix(-.999,neck,v);
    const w=widthAt(q), x=centerAt(q)+w*sign;
    const normal=new Vector3(sign*w,q,0).normalize();
    const thickness=.047 + .009*Math.sin(v*51)**2;
    return [x+normal.x*thickness*u,q+normal.y*thickness*u,front+.011*Math.sin(Math.PI*u)];
  },(u,v)=>new Color('#a8b5c0').lerp(new Color('#74889b'),.34+.16*Math.sin(36*v+u*5)));
  return {wall,rims:[makeRim(-1),makeRim(1)]};
}

function Exudate({burden}:{burden:number}) {
  const level=wetLevel(burden);
  const surfaces=useMemo(()=>{
    const cut=sheet(50,27,(u,v)=>{
      const q=mix(-.995,level,v), span=widthAt(q)*.977;
      return [centerAt(q)+(2*u-1)*span,q,front-.017];
    },(u,v)=>{
      const speckle=.28+.15*Math.sin(v*10+5*u)+.13*Math.cos(12*u-3*v)+.047*Math.sin(125*u)*Math.sin(189*v);
      return new Color('#8675a9').lerp(new Color('#bbacd4'),speckle);
    });
    const meniscus=sheet(50,16,(u,v)=>{
      const across=2*u-1, depth=Math.sqrt(Math.max(0,1-across*across));
      return [centerAt(level)+across*widthAt(level)*.977,
        level+.018*(across*across+.28*v),
        front-.017-depth*depthAt(level)*v*.957];
    },(u,v)=>new Color('#bcb2db').lerp(new Color('#847da9'),.18+.43*v+.07*Math.sin(19*u+5*v)));
    const lip=Array.from({length:32},(_,i)=>{
      const x=2*i/31-1;
      return [centerAt(level)+x*widthAt(level)*.977,level+.018*x*x,front-.013] as Point;
    });
    return {cut,meniscus,lip};
  },[level]);
  const particles=useMemo(()=>Array.from({length:14},(_,i)=>({
    a: Math.sin(i*4.782+.13)*.77,
    h: .15+.68*((i*.618+.22)%1),
    r: .050+.016*((i*.242)%1),
    rotation:i*1.65,
  })),[]);
  return <group name="alveolus:exudate">
    <SurfaceMesh geometry={surfaces.cut} roughness={.56}/>
    <SurfaceMesh geometry={surfaces.meniscus} roughness={.37}/>
    <Tube path={surfaces.lip} radius={.012} color="#e2d6ed"/>
    {particles.map(({a,h,r,rotation},i)=>{
      const q=mix(-.96,level,h), radius=r*Math.min(1,(level+.98)*2.6);
      return <group key={i} position={[centerAt(q)+a*widthAt(q),q,front-.02]} scale={radius} rotation={[0,0,rotation]}>
        <mesh scale={[1.12,.89,.49]}><icosahedronGeometry args={[1,1]}/><meshStandardMaterial color="#c9b9d7" roughness={.91}/></mesh>
        {[[-.28,-.08],[.08,.23],[.29,-.15]].map(([x,y],k)=><mesh key={k} position={[x,y,.44]} scale={[.33,.26,.13]}>
          <icosahedronGeometry args={[1,1]}/><meshStandardMaterial color="#746485" roughness={.82}/>
        </mesh>)}
      </group>;
    })}
  </group>;
}

function webPaths() {
  // The capillary plexus follows the septum and the external wall. Its visible
  // loops anastomose on the far side of the section, outside the air space.
  const roots=[0,1,2].map(lane=>Array.from({length:65},(_,i)=>{
    const t=i/64, theta=mix(Math.PI-Math.asin(neck), 2*Math.PI+Math.asin(neck), t);
    const co=Math.cos(theta), si=Math.sin(theta);
    const r=1.068 + lane*.072 + .019*Math.sin(theta*7+lane);
    return [centerAt(si)+co*r,si*r,front-.005-lane*.085+.025*Math.sin(theta*7+lane)] as Point;
  }));
  const cross:Point[][]=[];
  for(let i=4;i<63;i+=7) {
    const a=roots[0][i], b=roots[2][i+2];
    cross.push([a,[mix(a[0],b[0],.5)*1.03,mix(a[1],b[1],.5)*1.018,mix(a[2],b[2],.5)],b]);
  }
  return {roots,cross,paths:roots.map(p=>curveThrough(p))};
}
function redCellMesh() {
  // Biconcave disc, flattened in the section's depth axis.
  const profile = [[0,.12],[.28,.20],[.58,.33],[.82,.32],[1,.13],[1,-.11],
    [.82,-.31],[.58,-.33],[.28,-.20],[0,-.12]].map(([r,h])=>new Vector2(r,h));
  return new LatheGeometry(profile,20);
}
function Capillaries({perfusion}:{perfusion:number}) {
  const cells=useMemo(redCellMesh,[]);
  useEffect(()=>()=>cells.dispose(),[cells]);
  const routes=useMemo(webPaths,[]);
  return <group name="alveolus:capillary-plexus">
    {routes.roots.map((p,i)=><Tube key={i} path={p} radius={i===0?.059:.031} color={i===0?'#a16584':'#856585'} opacity={i===0?.48:.74} detail={82}/>)}
    {routes.cross.map((p,i)=><Tube key={i} path={p} radius={.025} color="#986e8b" detail={8}/>)}
    {routes.paths.slice(0,2).map((path,lane)=>Array.from({length:4},(_,i)=>{
      const t=((perfusion+i/4+lane*.11)%1+1)%1;
      const p=path.getPointAt(t), tangent=path.getTangentAt(t);
      const orientation=new Quaternion().setFromUnitVectors(axis,new Vector3(tangent.x,tangent.y,0).normalize());
      return <group key={lane+'-'+i} position={p} quaternion={orientation}
        scale={lane===0 ? [.059,.094,.066] : [.039,.064,.046]}>
        <mesh geometry={cells} rotation={[Math.PI/2,0,0]}>
          <meshStandardMaterial color="#f4a1a5" emissive="#a3455d" emissiveIntensity={.16} roughness={.66}/>
        </mesh>
      </group>;    }))}
  </group>;
}

interface Sac {
  id:string; x:number; y:number; z:number; rx:number; ry:number; rz:number; dominant:boolean;
}
const sacs = (sign:number): Sac[] => [
  {id:'posterior',x:sign*.67,y:-.61,z:-.67,rx:.32,ry:.35,rz:.29,dominant:false},
  {id:'lateral',x:sign*1.30,y:-.24,z:-.51,rx:.31,ry:.42,rz:.37,dominant:false},
  {id:'central',x:sign*.63,y:-.19,z:.02,rx:.555,ry:.65,rz:.56,dominant:true},
];
const clusters=[sacs(-1),sacs(1)];
const mouthX = (s:Sac) => s.x+s.rx*centerAt(neck);
const mouthY = (s:Sac) => s.y+s.ry*neck;
interface Channel { path: Point[]; start:number; end:number }
const mainStem:Channel={path:[[0,1.10,-.17],[.015,.96,-.17],[.01,.78,-.15],[0,.65,-.13]],start:.119,end:.125};
function airwayTo(s:Sac, sign:number):Channel {
  const end:Point=[mouthX(s),mouthY(s), s.z+front*s.rz];
  if(s.dominant) return {path:[[0,.68,-.13],[sign*.23,.66,-.08],[end[0]-sign*.13,.63,.00],[end[0],end[1]+.12,end[2]],end],start:.10,end:s.rx*inlet};
  return {path:[[sign*.34,.64,-.07],[sign*.86,.57,-.24],[end[0]-sign*.10,end[1]+.25,end[2]+.06],[end[0],end[1]+.10,end[2]],end],start:.052,end:s.rx*inlet};
}
function airwayMesh(channel:Channel) {
  const path=curveThrough(channel.path);
  const surface=(u:number,v:number,offset:number):Point=>{
    const p=path.getPointAt(u), tangent=path.getTangentAt(u);
    const normal=new Vector3(-tangent.y,tangent.x,0).normalize();
    // Match the circular posterior section of the recipient sac at its mouth.
    const radius=mix(channel.start,channel.end,u**1.55)+offset;
    const a=Math.PI*v;
    return [p.x+normal.x*radius*Math.cos(a),p.y+normal.y*radius*Math.cos(a),p.z-radius*Math.sin(a)*.77];
  };
  const lumen=sheet(36,16,(u,v)=>surface(u,v,0),(u,v)=>new Color('#678f96').lerp(new Color('#273f52'),.63*Math.sin(Math.PI*v)));
  const rims=[0,1].map(side=>sheet(36,3,(u,v)=>surface(u,side,.017*v),()=>new Color('#a1bec0')));
  return {lumen,rims};
}
function Canal({channel}:{channel:Channel}) {
  const g=useMemo(()=>airwayMesh(channel),[channel]);
  return <group name="ductus-alveolaris">
    <SurfaceMesh geometry={g.lumen}/>
    {g.rims.map((r,i)=><SurfaceMesh key={i} geometry={r}/>)}
  </group>;
}
const channels=clusters.flatMap((cluster,i)=>cluster.slice(1).map(s=>airwayTo(s,i===0?-1:1)));

function Alveolus({s,burden,phase,perfusion}: {s:Sac;burden:number;phase:number;perfusion:number}) {
  const membrane=useMemo(chamberGeometry,[]);
  const expansion=1+breathVolume(phase)*mix(.078,.024,burden);
  const top=mouthY(s);
  // Expand around the mouth, keeping the bronchioalveolar junction at the same level.
  return <group name={'alveolus:'+s.id} position={[s.x,top-(top-s.y)*expansion,s.z]}
    scale={[s.rx*expansion,s.ry*expansion,s.rz*expansion]}>
    <SurfaceMesh geometry={membrane.wall}/>
    {membrane.rims.map((g,i)=><SurfaceMesh key={i} geometry={g}/>)}
    <Capillaries perfusion={perfusion}/>
    {burden>.004 && <Exudate burden={burden}/>}
    {s.dominant && s.x<0 && <group name="anchor:alveoli-pulmonis" position={[-.93,-.24,.07]}/>}
    {s.dominant && s.x>0 && <group name="anchor:capillaries" position={[.74,-.72,.055]}/>}
  </group>;
}
function AirBolus({s,phase,burden}:{s:Sac;phase:number;burden:number}) {
  const sign=Math.sign(s.x);
  const channel=useMemo(()=>airwayTo(s,sign),[s,sign]);
  // Lateral air must turn at the same bifurcation as the visible duct.
  const route=useMemo(()=>{
    const fork:Point[] = s.dominant ? [] : [[0,.68,-.13],[sign*.23,.66,-.08]];
    return curveThrough([...mainStem.path.slice(0,3),...fork,...channel.path]);
  },[channel,s.dominant,sign]);
  const volume=breathVolume(phase), inhaling=phase<=.5;
  const extent=mix(.72,.94,burden), floor=mix(-.68,Math.max(.32,wetLevel(burden)+.24),burden);
  const entries = s.dominant?8:3;
  return <group name="air:tidal-parcels">
    {Array.from({length:entries},(_,i)=>{
      const n=(i+.5)/entries;
      // Convected packets reverse along the same paths. Fewer reach the narrowed gas region.
      const progress=mix(.08+.49*n,.54+n*mix(.94,.56,burden),volume);
      const drift=.032*Math.sin(i*7.11);
      let p:Vector3, tangent:Vector3;
      if(progress<=extent){
        const t=progress/extent;
        p=route.getPointAt(t);
        tangent=route.getTangentAt(t);
        p.x+=drift; p.z+=.028;
      } else {
        const t=unit((progress-extent)/(.53+.22*(1-burden)));
        const startX=mouthX(s), fan=Math.sin(i*2.2)*s.rx*.53;
        const targetX=startX+fan;
        const y0=mouthY(s), y1=s.y+floor*s.ry;
        p=new Vector3(mix(startX,targetX,t)+drift,mix(y0,y1,t),s.z+front*s.rz-.032);
        tangent=new Vector3(targetX-startX,y1-y0,0).normalize();
      }
      if(!inhaling)tangent.negate();
      return <mesh key={i} position={p} quaternion={new Quaternion().setFromUnitVectors(axis,tangent)}>
        <coneGeometry args={[s.dominant?.016:.012,s.dominant?.050:.04,9]}/>
        <meshBasicMaterial color="#a8f8da"/>
      </mesh>;
    })}
  </group>;
}
export function Alveoli({phase,disease,perfusion}: {phase:number;disease:number;perfusion:number}) {
  return <group name="pneumonia:alveolar-section">
    <Canal channel={mainStem}/>
    {channels.map((ch,i)=><Canal key={i} channel={ch}/>)}
    {clusters.map((cluster,i)=>{
      const burden=i===0?0:unit(disease);
      return <group key={i} name={i===0?'spared-neighbor':'regional-consolidation'}>
        {cluster.map(s=><Alveolus key={s.id} s={s} phase={phase} burden={burden} perfusion={perfusion}/>)}
        {cluster.slice(1).map(s=><AirBolus key={s.id} s={s} phase={phase} burden={burden}/>)}
      </group>;
    })}
    <group name="anchor:bronchiolus-respiratorius" position={[-.105,.91,-.16]}/>
  </group>;
}
