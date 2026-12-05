import { useLayoutEffect, useMemo } from 'react';
import { BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, MathUtils, TubeGeometry, Vector3 } from 'three';

type Point = [number,number,number];
type Surface = (u:number,v:number)=>Point;
const {smoothstep,lerp}=MathUtils;
const pi=Math.PI;
const sector=(t:number)=>pi*.96+t*pi*1.08;
export function center(y:number):Point {
  return [-.24-.045*Math.max(0,y)+.46*smoothstep(-y,0,.80),y,0];
}

function grid(cols:number,rows:number,surface:Surface,color:string,grain=0) {
  const geometry=new BufferGeometry(), points:number[]=[], indices:number[]=[], colors:number[]=[];
  const base=new Color(color);
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows;
    points.push(...surface(u,v));
    const light=1+grain*(.6*Math.sin(49*u+2*Math.sin(11*v))+.25*Math.sin(76*v+19*u)+.15*Math.cos(112*v-22*u));
    colors.push(base.r*light,base.g*light,base.b*light);
    if(i<cols&&j<rows){const k=j*(cols+1)+i; indices.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);}
  }
  geometry.setAttribute('position',new Float32BufferAttribute(points,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}
function tube(points:Point[],r:number){return new TubeGeometry(new CatmullRomCurve3(points.map(p=>new Vector3(...p))),40,r,9,false);}
const gastricProfiles=[
  // axial depth, x center, transverse radius, depth radius, height of fundal dome
  [0,-.24,.195,.195,0],[.09,-.17,.29,.25,.15],[.21,-.02,.49,.32,.39],
  [.36,.15,.68,.40,.62],[.58,.29,.80,.44,.59],[.84,.30,.78,.42,.40],
  [1.08,.14,.72,.37,.19],[1.25,-.09,.60,.30,.08],[1.33,-.30,.48,.24,0],
  [1.35,-.50,.35,.20,0],[1.32,-.69,.22,.15,0],[1.24,-.83,.14,.12,0],
  [1.18,-.99,.13,.11,0],
];
const profile=new CatmullRomCurve3(gastricProfiles.map(p=>new Vector3(p[1],-p[0],p[2])));
const thickness=new CatmullRomCurve3(gastricProfiles.map(p=>new Vector3(p[3],p[4],0)));
export function stomach(u:number,v:number,outer:number):Point {
  const p=profile.getPoint(v),q=thickness.getPoint(v),a=sector(u);
  const folds=(1-outer)*smoothstep(v,0,.22)*.020*(.5+.5*Math.cos(17*a+2*Math.sin(v*6)))**3;
  const tilt=-1.95*smoothstep(v,.52,1), side=(p.z+.053*outer-folds)*Math.cos(a);
  return [p.x+side*Math.cos(tilt),p.y+side*Math.sin(tilt)+q.y*((1+Math.cos(a))/2)**3,
    (q.x+.053*outer-folds)*Math.sin(a)];
}
const surfaces=[
  grid(78,52,(u,v)=>stomach(u,v,0),'#97768e',.17),
  grid(65,48,(u,v)=>stomach(u,v,1),'#567e81',.13),
  ...[0,1].flatMap(side=>[0,1,2].map(layer=>grid(4,76,(u,v)=>stomach(side,v,(layer+u)/3),['#e2b9b1','#9d839a','#80aba5'][layer]))),
  grid(70,4,(u,v)=>stomach(u,1,v),'#a48c9a'),
];

// Crural muscle encircles the hiatus posterior to the section. Both pillars
// retain fixed attachments while the intrinsic sphincter changes its lumen.
const diaphragm=grid(70,25,(u,v)=>{
  const a=sector(u), r=.29+v*.96;
  return [-.24+r*Math.cos(a),.25-.27*v*v+.055*Math.cos(2*a),r*.61*Math.sin(a)-.035];
},'#628e96',.2);
const crura=[-1,1].map(s=>tube([[-.24+s*.46,-.57,-.37],[-.24+s*.36,-.18,-.31],
  [-.24+s*.27,.20,-.12],[-.24+s*.22,.30,-.105],[-.24+s*.07,.34,-.22]],.055));

export function opening(t:number,sick:boolean){
  const window=(a:number,b:number,c:number,d:number)=>smoothstep(t,a,b)*(1-smoothstep(t,c,d));
  return Math.max(window(.17,.23,.375,.43),sick?window(.50,.545,.70,.76):0,sick?window(.81,.835,.942,.975):0);
}
function esophagus(u:number,v:number,layer:number,t:number,sick:boolean):Point{
  const y=v*1.76, a=sector(u), band=smoothstep(y,0,.075)*Math.exp(-(((y-.11)/.142)**2));
  const swallowWave=1.76-2.23*smoothstep(t,.10,.38);
  const clearWave=1.49-1.76*smoothstep(t,.74,.95);
  const pinch=.095*Math.exp(-(((y-swallowWave)/.15)**2))*smoothstep(t,.10,.15)*(1-smoothstep(t,.37,.42))+
    (sick?.095*Math.exp(-(((y-clearWave)/.16)**2))*smoothstep(t,.73,.77)*(1-smoothstep(t,.93,.98)):0);
  const wall=.19+.011*Math.sin(a*8+v*.8);
  const lumen=Math.max(.019,wall-pinch-.169*band*(1-opening(t,sick)));
  const outer=.248+.023*band-.44*pinch;
  const r=lerp(lumen,outer,layer);
  return [center(y)[0]+r*Math.cos(a),y,r*Math.sin(a)];
}
const parts=[
  {a:0,b:1,l:0,h:0,c:'#9e859a'},{a:0,b:1,l:1,h:1,c:'#5c8788'},
  ...[0,1].flatMap(a=>[0,1,2].map(i=>({a,b:a,l:i/3,h:(i+1)/3,c:['#dfbdb5','#ab879b','#79a8a4'][i]}))),
];
function Esophagus({phase,diseased}:{phase:number;diseased:boolean}){
  const bands=useMemo(()=>parts.map(p=>{
    const width=p.a===p.b?4:46, height=60;
    const sample=(u:number,v:number,t:number,sick:boolean)=>esophagus(lerp(p.a,p.b,u),v,lerp(p.l,p.h,u),t,sick);
    return {width,height,sample,g:grid(width,height,(u,v)=>sample(u,v,0,false),p.c,.12)};
  }),[]);
  useLayoutEffect(()=>{
    for(const {width,height,sample,g} of bands){
      const pos=g.getAttribute('position');
      for(let j=0;j<=height;j++) for(let i=0;i<=width;i++)pos.setXYZ(j*(width+1)+i,...sample(i/width,j/height,phase,diseased));
      pos.needsUpdate=true;g.computeVertexNormals();
    }
  },[bands,phase,diseased]);
  return <>{bands.map(({g},i)=><mesh key={i} geometry={g}><meshStandardMaterial vertexColors side={DoubleSide} roughness={.58}/></mesh>)}</>;
}
const lesion=tube([[-.326,.22,-.143],[-.32,.26,-.158],[-.333,.32,-.147],[-.33,.37,-.147]],.014);
const sphincterFibres=Array.from({length:10},(_,i)=>{
  const y=.035+i*.018;
  return tube(Array.from({length:22},(_,j)=>esophagus(j/21,y/1.76,1.01,0,false)),.005);
});
export function Tract({diseased,phase,mucosa=false}:{diseased:boolean;phase:number;mucosa?:boolean}){
  return <group name="gastro-oesophageal-junction">
    <mesh geometry={diaphragm}><meshStandardMaterial vertexColors side={DoubleSide} transparent opacity={.46} depthWrite={false}/></mesh>
    {crura.map((g,i)=><mesh geometry={g} key={i}><meshStandardMaterial color="#77a6a4" roughness={.68}/></mesh>)}
    {surfaces.map((g,i)=><mesh key={i} geometry={g}><meshStandardMaterial vertexColors side={DoubleSide} roughness={.57}/></mesh>)}
    <Esophagus phase={phase} diseased={diseased}/>
    {sphincterFibres.map((g,i)=><mesh key={i} name="fibrae-circulares" geometry={g}><meshStandardMaterial color="#87aaa2" roughness={.68}/></mesh>)}
    {phase<.10 && <mesh name="planum-sectionis" position={[0,.16,.048]}>
      <planeGeometry args={[2.55,3.37]}/><meshBasicMaterial color="#91caca" side={DoubleSide} transparent opacity={.06*(1-smoothstep(phase,.035,.10))} depthWrite={false}/>
    </mesh>}
    {mucosa && diseased && <mesh geometry={lesion}><meshStandardMaterial color="#ac4c58" roughness={.85}/></mesh>}
    <object3D name="oesophagus" position={[-.47,1.15,.01]}/><object3D name="hiatus" position={[-.52,.24,0]}/>
    <object3D name="cardia" position={[-.19,-.075,-.18]}/><object3D name="les" position={[-.49,.058,0]}/>
    <object3D name="crura" position={[-.57,-.14,-.29]}/>
  </group>;
}
