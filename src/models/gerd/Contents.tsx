import { useEffect, useLayoutEffect, useMemo } from 'react';
import { BufferGeometry, DoubleSide, Float32BufferAttribute, MathUtils, Vector3 } from 'three';
import { center, opening, stomach } from './Tract';

const ease = (v: number, start: number, end: number) => MathUtils.smoothstep(v, start, end);
const liquidColor = '#72e7c5';
const rootY = -.26;
const surfaceY = -.19;

// A point inside a retained gastric cross-section. The cut face interpolates
// the actual two cut margins; the rear boundary follows the rugae exactly.
function slice(u:number, depth:number, v:number) {
  const left=new Vector3(...stomach(0,v,0)), right=new Vector3(...stomach(1,v,0));
  const front=left.lerp(right,u);
  return front.lerp(new Vector3(...stomach(u,v,0)),depth);
}

// Find the liquid contact line on each longitudinal fibre of the gastric
// lumen. Gravity sets the level, with a shallow meniscus at the mucosa.
function atSurface(u:number, depth:number) {
  const edge=Math.max(depth,Math.abs(2*u-1));
  const level=surfaceY+.008*edge**6;
  let low=0, high=.55;
  for(let i=0;i<17;i++){
    const v=(low+high)/2;
    if(slice(u,depth,v).y>level) low=v;
    else high=v;
  }
  return (low+high)/2;
}

function panel(cols:number,rows:number,vertex:(u:number,v:number)=>Vector3) {
  const xyz:number[]=[],idx:number[]=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    xyz.push(...vertex(i/cols,j/rows).toArray());
    if(i<cols&&j<rows){const k=j*(cols+1)+i;idx.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);}
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals();
  return g;
}
const meniscus=panel(48,22,(u,d)=>slice(u,d,atSurface(u,d)));
const cutLevels=Array.from({length:49},(_,i)=>atSurface(i/48,0));
const sectionFace=panel(48,85,(u,v)=>slice(u,0,MathUtils.lerp(cutLevels[Math.round(u*48)],1,v)));
const outletFace=panel(48,12,(u,d)=>slice(u,d,1));

// Deform a single closed fluid surface. Its bottom stays inside the pool.
const rings = 44;
const sides = 28;
function makeColumn() {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array((rings+1)*(sides+1)*3), 3));
  const triangles: number[] = [];
  for (let i=0; i<rings; i++) {
    for (let j=0; j<sides; j++) {
      const a=i*(sides+1)+j, b=a+sides+1;
      triangles.push(a,b,a+1,b,b+1,a+1);
    }
  }
  geometry.setIndex(triangles);
  return geometry;
}

function fluidWidth(y: number, phase: number) {
  const band = ease(y,0,.075)*Math.exp(-(((y-.11)/.142)**2));
  return 1-.88*band*(1-opening(phase,true));
}

function fluidAxis(y: number, width: number) {
  const [x,,z] = center(y);
  return [x+width*(.019*Math.sin(7*y)-.01), z-width*(.045+.017*Math.sin(4*y))] as const;
}

function Reflux({ tip,phase }: { tip: number;phase:number }) {
  const column = useMemo(makeColumn, []);
  useEffect(() => () => column.dispose(), [column]);
  useLayoutEffect(() => {
    const positions = column.getAttribute('position');
    for (let i=0;i<=rings;i++) {
      const u=i/rings, y=MathUtils.lerp(rootY,tip,u);
      const width=fluidWidth(y,phase);
      const [x,z]=fluidAxis(y,width);
      const head = Math.sqrt(Math.min(1,(1-u)*16));
      const r=(.086+.024*Math.sin(10*u+.35)+.011*Math.sin(25*u)-.018*ease(u,.85,1))*head*width;
      for(let j=0;j<=sides;j++) {
        const a=j/sides*Math.PI*2;
        const radius=r*(1+.11*Math.sin(3*a+8*y)+.06*Math.sin(2*a-5*y));
        positions.setXYZ(i*(sides+1)+j,x+radius*Math.cos(a),y,z+radius*.30*Math.sin(a));
      }
    }
    positions.needsUpdate = true;
    column.computeVertexNormals();
    column.computeBoundingSphere();
  },[column,tip,phase]);
  return <group name="Reflü sıvısı">
    <mesh geometry={column}>
      <meshPhysicalMaterial color={liquidColor} roughness={.20} clearcoat={.8} transparent opacity={.85} depthWrite={false}/>
    </mesh>
    {/* Persistent entrained specks move up and back with the same fluid parcel. */}
    {[.24,.41,.59,.71,.82,.89,.94].map((u,i)=>{
      const y=MathUtils.lerp(rootY,tip,u), w=fluidWidth(y,phase), [x,z]=fluidAxis(y,w);
      return <mesh key={u} position={[x+w*.028*Math.sin(i*2),y,z+w*.014]} scale={[.011*w,.013,.008*w]}>
        <sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={i%3===0?'#f4edbd':'#b5ecd6'} roughness={.22}/>
      </mesh>;
    })}
  </group>;
}

const crumbs = Array.from({length:13},(_,i)=>{
  const y=1-2*(i+.5)/13, r=Math.sqrt(1-y*y), a=i*2.39996;
  return [r*Math.cos(a)*.96,y*.96,r*Math.sin(a)*.96] as [number,number,number];
});

export function Contents({diseased,phase}:{diseased:boolean;phase:number}) {
  const travel=ease(phase,.10,.38), bolusY=1.48-2.23*travel;
  const [x,,z]=center(bolusY);
  const merge=1-ease(phase,.36,.40);
  const discharged=diseased ? ease(phase,.52,.71)*(1-ease(phase,.74,.94)) : 0;
  const tip=MathUtils.lerp(surfaceY-.025,1.06,discharged);
  return <group name="Lümen içeriği">
    <group name="Mide sıvısı">
      <mesh geometry={meniscus}><meshPhysicalMaterial side={DoubleSide} color={liquidColor} clearcoat={.8} roughness={.25}/></mesh>
      {[sectionFace,outletFace].map((geometry,i)=><mesh key={i} geometry={geometry}>
        <meshStandardMaterial side={DoubleSide} color="#3f9688" roughness={.61} transparent opacity={.83} depthWrite={false}/>
      </mesh>)}
    </group>
    {phase<.40 && <group name="Lokma" position={[x,bolusY,z+.012]} scale={[.114*merge,.174*merge,.090*merge]}>
      <mesh><icosahedronGeometry args={[1,2]}/><meshStandardMaterial color="#ecb57a" roughness={.78}/></mesh>
      {crumbs.map((p,i)=><mesh key={i} position={p} scale={i%3===0?.12:.075}>
        <icosahedronGeometry args={[1,0]}/><meshStandardMaterial color={i%2?'#936745':'#f3d69c'} roughness={.88}/>
      </mesh>)}
    </group>}
    {diseased && discharged>.0001 && <Reflux tip={tip} phase={phase}/>}
  </group>;
}
