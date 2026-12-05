import { useMemo } from 'react';
import { Color, DoubleSide, Shape, ShapeGeometry, Vector3 } from 'three';
import { discAngle, discPoint, planeZ, rootContact, type Region } from './Disc';
import { curve, mix, surface, tau, Tissue, Tube, type Point } from './geometry';

const nerveGold='#dbbe84', quiet='#acac94';
function NeuralCable({points,radius,color,cut=false,name}: {points:Point[];radius:number;color:string;cut?:boolean;name:string}) {
  const fibers=useMemo(()=>{
    const axis=curve(points), frames=axis.computeFrenetFrames(28,false);
    return [0,1,2].map(k=>Array.from({length:29},(_,i)=>{
      const t=i/28,a=t*.7+tau*k/3;
      return axis.getPointAt(t).addScaledVector(frames.normals[i],radius*.98*Math.cos(a))
        .addScaledVector(frames.binormals[i],radius*.98*Math.sin(a)).toArray() as Point;
    }));
  },[points,radius]);
  const end=points[points.length-1];
  return <group name={name}>
    <Tube path={points} radius={radius} color={color} segments={35}/>
    {fibers.map((p,i)=><Tube key={i} path={p} radius={radius*.066} color="#dfd1a3" segments={25}/>)}
    {cut && <group position={end}>
      <mesh><circleGeometry args={[radius,32]}/><meshStandardMaterial color={color}/></mesh>
      {[[.22,.30],[-.32,.17],[-.06,-.36],[.43,-.17]].map(([x,y],i)=><mesh key={i} position={[x*radius,y*radius,.0015]}>
        <circleGeometry args={[radius*.19,14]}/><meshStandardMaterial color="#8f856e"/>
      </mesh>)}
    </group>}
  </group>;
}
function Dura({region,sagittal}:{region:Region;sagittal:boolean}) {
  const lumbar=region==='lumbar';
  const shapes=useMemo(()=>{
    const z0=sagittal?-1.38:-.55,z1=sagittal?1.38:.054;
    const rx=lumbar?.386:.437, ry=lumbar?.181:.222, y=lumbar?-.545:-.506;
    const skin=surface(70,10,(u,v)=>{
      const a=u*tau,taper=1+(sagittal?.026*Math.sin(v*13):0);
      return [rx*Math.cos(a)*taper,y+ry*Math.sin(a)*taper,mix(z0,z1,v)];
    });
    const lip=Array.from({length:84},(_,i)=>{
      const a=tau*i/83;return [rx*Math.cos(a),y+ry*Math.sin(a),z1] as Point;
    });
    return {skin,lip};
  },[lumbar,sagittal]);
  return <group name="thecal-sac">
    <Tissue geometry={shapes.skin} color="#85b2ae" opacity={.12}/>
    {!sagittal && <Tube path={shapes.lip} radius={.011} color="#8dbab5" opacity={.76} segments={74}/>}
  </group>;
}
function CaudaEquina({sagittal}:{sagittal:boolean}) {
  const paths=useMemo(()=>Array.from({length:11},(_,k)=>{
    const a=k*2.40, r=.72*Math.sqrt((k+.5)/11), x=.355*r*Math.cos(a), y=-.54+.167*r*Math.sin(a);
    return Array.from({length:12},(_,i)=>{
      const t=i/11,z=mix(sagittal?-1.32:-.52,sagittal?1.31:.060,t);
      return [x+.018*Math.sin(3*t+k),y+.009*Math.sin(6*t+k*.66),z] as Point;
    });
  }),[sagittal]);
  return <group name="cauda-equina">{paths.map((p,i)=><group key={i}>
    <Tube path={p} radius={.018+(i%3)*.002} color={i%2?'#c5b895':'#a9ae94'} segments={18}/>
    {!sagittal && <mesh position={p[p.length-1]}><circleGeometry args={[.019+(i%3)*.002,15]}/><meshStandardMaterial color="#b7aa87"/></mesh>}
  </group>)}</group>;
}
function Cord({sagittal}:{sagittal:boolean}) {
  const forms=useMemo(()=>{
    const zEnd=sagittal?1.37:.058;
    function rim(a:number,r:number,z:number):Point {
      return [r*.306*Math.cos(a),-.505+r*.139*Math.sin(a)*(.96+.04*Math.cos(4*a)),z];
    }
    const outer=surface(84,16,(u,v)=>rim(tau*u,1,mix(sagittal?-1.38:-.56,zEnd,v)));
    const cross=surface(84,8,(u,v)=>rim(u*tau,Math.max(.0001,v),zEnd));
    // Broad ventral horns and slender dorsal horns meet at the gray commissure.
    const half=new Shape();
    half.moveTo(0,.015);
    half.bezierCurveTo(.044,.012,.063,.033,.085,.059);
    half.bezierCurveTo(.110,.087,.168,.070,.148,.036);
    half.bezierCurveTo(.131,.012,.089,.003,.103,-.024);
    half.bezierCurveTo(.115,-.045,.147,-.065,.163,-.093);
    half.bezierCurveTo(.135,-.084,.091,-.058,.063,-.033);
    half.bezierCurveTo(.046,-.014,.021,-.011,0,-.012);
    half.closePath();
    return {outer,cross,horn:new ShapeGeometry(half,16),zEnd};  },[sagittal]);
  return <group name="medulla-spinalis">
    <Tissue geometry={forms.outer} color="#aaa98e"/>
    <Tissue geometry={forms.cross} color="#c9c2a2"/>
    {[-1,1].map(side=><mesh key={side} geometry={forms.horn} position={[0,-.505,forms.zEnd+.002]} scale={[side,1,1]}>
      <meshStandardMaterial color="#827e72" side={DoubleSide} roughness={.9}/>
    </mesh>)}  </group>;
}
function lumbarCourse(side:number,amount:number,sagittal:boolean):Point[] {
  const c=rootContact('lumbar',side===1?amount:0).center;
  const points:Point[]=[
    [side*.16,-.51,sagittal?-1.38:-.56],[side*.22,-.54,-.48],[side*(c.x-.11),c.y+.026,-.20],
    [side*(c.x-.025),c.y+.008,-.012],[side*c.x,c.y,planeZ],
  ];
  if(sagittal)points.push([side*(c.x+.065),c.y-.01,.30],[side*.64,-.49,.52],[side*.82,-.38,.70],[side*1.09,-.31,.85]);
  return points;
}
function lumbarExiting(side:number):Point[] {
  return [[side*.28,-.54,-.70],[side*.47,-.57,-.49],[side*.64,-.45,-.27],
    [side*.80,-.328,-.10],[side*.99,-.255,-.038],[side*1.22,-.225,.015]];
}
/** The exiting C6 root follows the lateral foramen. As the disc arrives,
 * its compressed face conforms to a finite arc of the posterior annulus. */
function cervicalCourse(side:number,amount:number):Point[] {
  const compression=side===1?amount:0;
  const ring=discAngle('cervical');
  const contactPoints:Point[]=[-.16,-.125,-.09,-.055,-.027,.003].map(delta=>{
    const a=ring+delta;
    const p=discPoint('cervical',a,1,1,planeZ);
    const q=discPoint('cervical',a+.0001,1,1,planeZ);
    const normal=new Vector3(q[1]-p[1],p[0]-q[0],0).normalize();
    const x=p[0]+.030*normal.x;
    const y=p[1]+.030*normal.y;
    const relaxedY=-.304+.080*(x-.68);
    return [side*x,mix(relaxedY,y,compression),.058] as Point;
  });
  return [[side*.242,-.42,-.101],[side*.40,-.396,-.044],[side*.55,-.344,.006],
    ...contactPoints,[side*.89,mix(-.275,-.301,compression),.072],
    [side*1.12,-.275,.098],[side*1.39,-.25,.12]];
}
function ExitingCervicalRoot({path,amount,color}:{path:Point[];amount:number;color:string}) {
  const geom=useMemo(()=>{
    const axis=curve(path);
    function radial(t:number,a:number):Point {
      const p=axis.getPointAt(t),tangent=axis.getTangentAt(t);
      const normal=new Vector3(tangent.y,-tangent.x,0).normalize();
      const depth=new Vector3().crossVectors(tangent,normal).normalize();
      const x=Math.abs(p.x);
      const near=Math.max(0,Math.min(1,(x-.57)/.075,(.95-x)/.09));
      const flatten=amount*near;
      p.addScaledVector(normal,(.056-.015*flatten)*Math.cos(a));
      p.addScaledVector(depth,(.056+.005*flatten)*Math.sin(a));
      return p.toArray() as Point;
    }
    const wall=surface(104,22,(u,v)=>radial(u,tau*v));
    const fibers=[.18,2.63,4.35].map(angle=>Array.from({length:60},(_,i)=>radial(i/59,angle+.22*i/59)));
    return {wall,fibers};
  },[path,amount]);
  return <group name="exiting-C6">
    <Tissue geometry={geom.wall} color={color}/>
    {geom.fibers.map((p,i)=><Tube key={i} path={p} radius={.0026} color="#ded1a4" segments={59}/>)}
  </group>;
}
export function NeuralStructures({region,amount,sagittal}:{region:Region;amount:number;sagittal:boolean}) {
  const lumbar=region==='lumbar';
  const paths=useMemo(()=>[-1,1].map(side=>{
    if(lumbar)return {s:side,main:lumbarCourse(side,amount,sagittal),extra:sagittal?lumbarExiting(side):lumbarExiting(side).slice(3)};
    const main=cervicalCourse(side,amount);
    const extra:Point[]=[[side*.20,-.585,-.113],[side*.32,-.59,-.090],[side*.44,-.506,-.045],main[2]];
    return {s:side,main,extra};
  }),[lumbar,amount,sagittal]);
  const {center,radius}=rootContact(region,amount);
  return <group name="neural-structures">
    <Dura region={region} sagittal={sagittal}/>
    {lumbar?<CaudaEquina sagittal={sagittal}/>:<Cord sagittal={sagittal}/>}
    {paths.map(({s,main,extra})=><group key={s}>
      {lumbar
        ? <NeuralCable points={main} radius={radius} color={s===1?nerveGold:quiet} cut={!sagittal} name="traversing-L5"/>
        : <ExitingCervicalRoot path={main} amount={s===1?amount:0} color={s===1?nerveGold:quiet}/>}
      <NeuralCable points={extra} radius={lumbar?.042:.023} color={quiet} name={lumbar?'exiting-L4':'dorsal-rootlets-C6'}/>
      {lumbar && <mesh position={[s*.914,-.277,-.06]} scale={[.087,.047,.048]} rotation={[0,0,s*.22]}>
        <sphereGeometry args={[1,23,12]}/><meshStandardMaterial color={quiet}/>
      </mesh>}
    </group>)}
    <group name="anchor:root" position={lumbar?[center.x,center.y,planeZ+.015]:paths[1].main[6]}/>
    <group name="anchor:foramen" position={lumbar?[.82,-.38,-.07]:[.82,-.37,.01]}/>
    {lumbar && <group name="anchor:exiting" position={[.96,-.27,-.034]}/>}
  </group>;
}
