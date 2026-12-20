import { useMemo } from 'react';
import { Color, Vector3 } from 'three';
import { curve, mix, surface, tau, Tissue, Tube, type Point } from './geometry';
import { frameAt, outerRadius, pinch, point, type Variant } from './anatomy';

function fanPoint(u:number,v:number,variant:Variant,amount:number):Point {
  const t=mix(.145,.78,u), c=point(t,variant,1.5*Math.PI,outerRadius(t,variant,amount));
  const root:Point=[mix(.30,-.42,u),mix(.58,-.22,u),-.60];
  const fold=Math.sin(Math.PI*v)*Math.sin(u*48+6*v);
  return [mix(root[0],c[0],v),mix(root[1],c[1],v),mix(root[2],c[2],v)+fold*.047];
}
export function Mesentery({variant,amount}:{variant:Variant;amount:number}) {
  const data=useMemo(()=>{
    const g=surface(65,14,(u,v)=>fanPoint(u,v,variant,amount), (u,v)=>
      new Color('#506e7d').lerp(new Color('#94b2a1'),.28+.20*Math.sin(u*49+v*5)**2));
    const branches=Array.from({length:7},(_,i)=>{
      const leaf=.11+i*.115;
      return Array.from({length:12},(_,j)=>{
        const v=j/11;
        const p=fanPoint(mix(.46,leaf,v),v,variant,amount);
        p[2]+=.008; return p;
      });
    });
    return {g,branches};
  },[variant,amount]);
  // Arterial arcades run within the fold, short straight branches approach the attached margin.
  const arcades=useMemo(()=>{
    const routes:Point[][]=[];
    for(let k=0;k<6;k++){
      const s=.11+.115*k;
      const along=(u:number)=>mix(s,s+.115,u);
      const path=(leaf:number,v:number)=>{
        const p=fanPoint(mix(.46,leaf,v),v,variant,amount);
        p[2]+=.012;
        return p;
      };
      const depth=(u:number)=>.69+.11*Math.sin(Math.PI*u);
      routes.push(Array.from({length:13},(_,i)=>path(along(i/12),depth(i/12))));
      for(const u of [.22,.50,.78])routes.push(Array.from({length:7},(_,i)=>path(along(u),mix(depth(u),1,i/6))));
    }
    return routes;
  },[variant,amount]);
  return <group name="mesenterium">
    <Tissue geometry={data.g} opacity={.36}/>
    {arcades.map((p,i)=><Tube key={'arc'+i} path={p} radius={i%4===0?.0055:.0038} color="#b98090" segments={12}/>)}
    {data.branches.map((p,i)=><Tube key={i} path={p} radius={.009} color="#ac7487" opacity={.88} segments={14}/>)}
    <group name="anchor:mesentery" position={fanPoint(.35,.55,variant,amount)}/>
  </group>;
}
const parietalCenter:Point=[-.19,.97,-.29];
export function ParietalSurface() {
  const patch=useMemo(()=>surface(50,14,(u,v)=>{
    const a=tau*u,r=v*(1+.069*Math.sin(3*a)+.025*Math.cos(6*a));
    return [parietalCenter[0]+.39*r*Math.cos(a),parietalCenter[1]+.12*r*Math.sin(a),
      parietalCenter[2]+.15*r*Math.sin(a)+.020*Math.sin(3*a)*r];
  },(u,v)=>new Color('#466376').lerp(new Color('#79918f'),.25+.18*Math.cos(15*u+2*v)**2)),[]);
  return <group name="parietal-peritoneum"><Tissue geometry={patch} opacity={.32}/></group>;
}
export function Adhesion() {
  const tissue=useMemo(()=>{
    const insertion=point(pinch,'mechanical',0,outerRadius(pinch,'mechanical',0));
    const band=curve([parietalCenter,[-.16,.86,-.22],[-.095,.67,-.123],
      [-.045,.51,-.048],[insertion[0]-.063,insertion[1]+.106,insertion[2]-.018],insertion]);
    function ribbon(u:number,v:number):Point {
      const p=band.getPointAt(u),tangent=band.getTangentAt(u);
      const cross=new Vector3(-tangent.y,tangent.x,0).normalize();
      const width=.048+.103*(1-u)**3+.017*Math.exp(-((u-.93)**2)/.006);
      p.addScaledVector(cross,(2*v-1)*width);
      p.z+=.006*Math.sin(v*29+u*9)+.023*Math.sin(v*Math.PI);
      return p.toArray();
    }
    const g=surface(48,20,ribbon,(u,v)=>new Color('#aa9bb0').lerp(new Color('#ddd0b7'),.34+.27*Math.sin(v*31+u*.8)**2));
    const fibers=[.15,.36,.58,.81].map(v=>Array.from({length:24},(_,j)=>{
      const p=ribbon(j/23,v);p[2]+=.007;return p;
    }));
    return {g,fibers,insertion};
  },[]);
  return <group name="adhesio:extrinsic-serosal-tether">
    <Tissue geometry={tissue.g}/>
    {tissue.fibers.map((p,i)=><Tube key={i} path={p} radius={.0031} color="#ddd2c2" segments={27}/>)}
    <group name="anchor:band" position={tissue.insertion}/>
  </group>;
}
