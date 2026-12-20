import { useMemo } from 'react';
import { BufferGeometry, Color, Float32BufferAttribute, Quaternion, Vector3 } from 'three';
import { ease, mix, surface, tau, Tissue, Tube, type Point } from './geometry';
import { frameAt, pinch, radius, travel, type Variant } from './anatomy';

const axis=new Vector3(0,1,0);
function Contents({position,variant}:{position:number;variant:Variant}) {
  const material=useMemo(()=>surface(30,16,(u,v)=>{
    const a=u*tau, b=(v-.5)*Math.PI, c=Math.cos(b);
    const grain=1+.12*Math.sin(3*a+b*4)*c+.06*Math.cos(5*a-2*b);
    return [c*Math.cos(a)*grain,Math.sin(b),c*Math.sin(a)*grain];
  },(u,v)=>new Color('#b38968').lerp(new Color('#d9c898'),.40+.20*Math.sin(u*52+v*23)*Math.cos(v*16))),[]);
  const f=frameAt(position,variant);
  const center=new Vector3(...f.c);
  const d=new Vector3(...f.tangent).normalize();
  if(position>1)center.addScaledVector(d,(position-1)/.072*.258);
  center.z-=.009;
  return <group name="chyme" position={center} quaternion={new Quaternion().setFromUnitVectors(axis,d)}>
    <group scale={[.080,.096,.075]}><Tissue geometry={material}/></group>
    <group position={[.022,-.128,.001]} scale={[.045,.052,.045]}><Tissue geometry={material}/></group>
    <group position={[-.018,.095,.006]} scale={[.032,.041,.035]}><Tissue geometry={material}/></group>
  </group>;
}
export function IntraluminalContents({variant,phase}:{variant:Variant;phase:number}) {
  if(variant==='ileus')return <group name="uncoordinated-content">
    {[.13,.43,.855].map((t,i)=><Contents key={t} position={t+.004*Math.sin(phase*tau+i*2.2)} variant={variant}/>)}
  </group>;
  return <Contents position={travel(phase,variant)} variant={variant}/>;
}

type LiquidNode={x:number;y:number;frontZ:number;backZ:number};
type PoolVariant=Exclude<Variant,'healthy'>;
function liquidGeometry(amount:number,variant:PoolVariant) {
  // Intersect each tetrahedral column of the cut lumen with a horizontal liquid
  // level. The cap bridges from the anterior cut face to the curved posterior wall.
  const diffuse=variant==='ileus';
  const level=diffuse?-.185:mix(-1.02,.055,ease(amount));
  const sample=(u:number,v:number):LiquidNode=>{
    const t=mix(.025,diffuse?1:pinch-.015,u);
    const {c,n}=frameAt(t,variant);
    const r=radius(t,variant,amount)*.965, w=2*v-1;
    return {x:c[0]+n[0]*w*r,y:c[1]+n[1]*w*r,frontZ:c[2]-.008,
      backZ:c[2]-.008-.97*r*Math.sqrt(Math.max(0,1-w*w))};
  };
  const vertices:number[]=[],colors:number[]=[];
  const plum=new Color('#39788a'),lit=new Color('#7fb9b4'), surfaceColor=new Color('#bce0d1');
  const face=(nodes:LiquidNode[],back:boolean)=>{
    if(nodes.length<3)return;
    for(let i=1;i<nodes.length-1;i++){
      for(const p of [nodes[0],nodes[i],nodes[i+1]]){
        vertices.push(p.x,p.y,back?p.backZ:p.frontZ);
        const tint=plum.clone().lerp(lit,.26+.32*ease((p.y+.8)/.8)+.055*Math.sin(24*p.x+9*p.y));
        if(back)tint.multiplyScalar(.75);
        colors.push(...tint.toArray());
      }
    }
  };
  function triangle(points:LiquidNode[]) {
    const clipped:LiquidNode[]=[], crossings:LiquidNode[]=[];
    for(let i=0;i<3;i++){
      const a=points[i],b=points[(i+1)%3],inside=a.y<=level;
      if(inside)clipped.push(a);
      if(inside!==(b.y<=level)){
        const fraction=(level-a.y)/(b.y-a.y);
        const p={x:mix(a.x,b.x,fraction),y:level,frontZ:mix(a.frontZ,b.frontZ,fraction),backZ:mix(a.backZ,b.backZ,fraction)};
        clipped.push(p);crossings.push(p);
      }
    }
    face(clipped,false);face(clipped,true);
    if(crossings.length===2){
      const [a,b]=crossings;
      for(const [p,z] of [[a,a.frontZ],[b,b.frontZ],[a,a.backZ],[b,b.frontZ],[b,b.backZ],[a,a.backZ]] as const){
        vertices.push(p.x,level,z);colors.push(...surfaceColor.toArray());
      }
    }
  }
  const cols=diffuse?160:90,rows=18;
  const grid=Array.from({length:cols+1},(_,i)=>Array.from({length:rows+1},(_,j)=>sample(i/cols,j/rows)));
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const a=grid[i][j],b=grid[i+1][j],c=grid[i+1][j+1],d=grid[i][j+1];
    triangle([a,b,c]);triangle([a,c,d]);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return {g,level};
}
function GasPocket({t,amount,index,variant}:{t:number;amount:number;index:number;variant:PoolVariant}) {
  const f=frameAt(t,variant);
  const long=.052+(.055+.014*Math.cos(index*2))*amount;
  const width=.025+(.036+.012*Math.sin(index*3))*amount;
  const gloss=useMemo(()=>Array.from({length:15},(_,i)=>{
    const a=mix(.80,2.48,i/14);
    return [.68*Math.cos(a),.68*Math.sin(a),.73] as Point;
  }),[]);
  const hoop=useMemo(()=>Array.from({length:42},(_,i)=>[.99*Math.cos(i/41*tau),.99*Math.sin(i/41*tau),0] as Point),[]);
  return <group name="intraluminal-gas-pocket" position={[f.c[0],f.c[1]+.053,f.c[2]-.009]}
    rotation={[0,0,Math.atan2(f.tangent[1],f.tangent[0])]}
    scale={[long*ease(amount/.35),width*ease(amount/.35),width*ease(amount/.35)]}>
    <mesh><sphereGeometry args={[1,28,18]}/><meshStandardMaterial color="#79b6ba" opacity={.24} transparent depthWrite={false} roughness={.2}/></mesh>
    <Tube path={hoop} radius={.027} color="#abcfc9" segments={42}/>
    <Tube path={gloss} radius={.041} color="#e4f5d9" segments={13}/>
  </group>;
}
export function Accumulation({amount,variant}:{amount:number;variant:PoolVariant}) {
  const diffuse=variant==='ileus';
  const liquid=useMemo(()=>liquidGeometry(amount,variant),[amount,variant]);
  const pockets=diffuse?[.050,.191,.586,.672,.751]:[.058,.118,.165];
  return <group name={diffuse?'diffuse-stasis':'proximal-gas-and-fluid'}>
    <Tissue geometry={liquid.g} opacity={diffuse?.72:.84}/>
    {amount>.012 && pockets.map((t,i)=><GasPocket key={t} variant={variant} t={t} index={i} amount={amount}/>)}
  </group>;
}
