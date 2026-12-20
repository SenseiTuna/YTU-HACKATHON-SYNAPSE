import { useEffect, useMemo } from 'react';
import { BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, TubeGeometry, Vector3 } from 'three';

export interface ModelProps { variant:'healthy'|'diseased'; breath:number; progress:number; cut:number }
type P=[number,number,number];
type Sample=(u:number,v:number)=>P;
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const smooth=(v:number)=>clamp(v)**2*(3-2*clamp(v));
const pi=Math.PI;

// u runs from the mediastinal to the costal surface, v from apex to base.
// In this anterior view, negative x is the patient's right.
function chest(s:number,u:number,v:number,b:number):P {
 const flare=Math.sqrt(v*(2-v));
 const cardiac=(s>0?.355:.063)*Math.exp(-(((v-.68)/.155)**2));
 const inside=.388+.235*(1-flare)+cardiac+.049*v;
 const outside=1.096+1.20*flare+.068*b*v;
 const dome=.19*Math.sin(pi*u)*v**5;
 return [s*mix(inside,outside,u),2.224+(.151*Math.sin(pi*u)-.066*u**3)*(1-v)**9-4.22*v-.174*u**3*v**5+dome-.158*b*v**3*(1-.45*u),.105];
}
const major=(u:number)=>.854-.397*u-.028*Math.sin(pi*u);
const minor=(u:number)=>.434+.023*u;
function lobe(s:number,u:number,v:number,b:number,d:number):P {
 const [xx,yy]=chest(s,u,v,b*(1-.84*d));
 const [hx,hy]=chest(s,.106,.438,0);
 const distance=Math.hypot(u-.106,(v-.438)*1.55);
 const free=smooth(distance/.38);
 // Upper lobe recoil precedes the basal recession. Both sides of each fissure
 // use the same map. The main bronchus and vessels remain tethered at the hilum.
 const upper=1-smooth((v-.17)/.45);
 const recoil=free*(upper*smooth(d/.68)+(1-upper)*smooth((d-.16)/.84));
 const radial=.953-(.49+.118*upper+.034*Math.sin(v*10))*recoil;
 const vertical=.966-(.39+.11*upper+.044*u)*recoil;
 const x=hx+(xx-hx)*radial;
 const y=hy+(yy-hy)*vertical-.068*recoil*u;
 const cusp=Math.min(Math.abs(v-major(u)),s<0?Math.abs(v-minor(u)):1);
 const bulge=Math.pow(Math.max(0,Math.sin(u*pi)*Math.sin(v*pi)),.56);
 const z=.094+(.305*bulge-.085*Math.exp(-((cusp/.025)**2)))*(1-.43*d);
 return [x,y,z];
}
function sheet(n:number,m:number,point:Sample) {
 const g=new BufferGeometry(),pts=[],idx=[];
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   pts.push(...point(i/n,j/m));
   if(i&&j){const a=j*(n+1)+i;idx.push(a-n-2,a-n-1,a,a-n-2,a,a-1);}
 }
 g.setAttribute('position',new Float32BufferAttribute(pts,3));
 g.setIndex(idx); g.computeVertexNormals();
 return g;
}
function pipe(pts:P[],r:number,n=pts.length*2,sides=7) {
 return new TubeGeometry(new CatmullRomCurve3(pts.map(p=>new Vector3(...p))),n,r,sides,false);
}
const series=(n:number,fn:(v:number)=>P)=>Array.from({length:n+1},(_,i)=>fn(i/n));
function perimeter(sample:Sample) {
 return [...series(26,t=>sample(t,0)),...series(62,t=>sample(1,t)).slice(1),
   ...series(26,t=>sample(1-t,1)).slice(1),...series(62,t=>sample(0,1-t)).slice(1)];
}
type Builder=(b:number,d:number)=>BufferGeometry;
// Store the expiratory and inspiratory volume at several recoil stages. No
// rebuilding of tessellated lung surfaces or vascular tubes on every tick.
const keys=[[0,0],[1,0],[0,.5],[1,.5],[0,1],[1,1]];
function volume(make:Builder) {
 const g=make(0,0);
 g.morphAttributes.position=[];g.morphAttributes.normal=[];
 for(const [b,d] of keys.slice(1)){
  const state=make(b,d);
  g.morphAttributes.position.push(state.attributes.position);
  g.morphAttributes.normal.push(state.attributes.normal);
 }
 return g;
}
function weights(b:number,d:number) {
 const a=Math.max(0,1-d*2), c=Math.max(0,d*2-1),mid=1-a-c;
 return [a*b,mid*(1-b),mid*b,c*(1-b),c*b];
}
function sampleState(s:number,u:number,v:number,b:number,d:number):P{
 const w=weights(b,d);
 return keys.reduce<P>((p,[k,l],i)=>{
  const q=lobe(s,u,v,k,l), t=i?w[i-1]:1-w.reduce((a,b)=>a+b,0);
  return p.map((x,j)=>x+t*q[j]) as P;
 },[0,0,0] as P);
}
const progress=(s:number,p:ModelProps)=>s<0&&p.variant==='diseased'?clamp(p.progress):0;
function diaphragm(s:number,u:number,b:number):P {
 const [x,y]=chest(s,u,1,b);return [x,y-.073,.087];
}
export function anchorsFor(p:ModelProps) {
 const b=clamp(p.breath), d=progress(-1,p);
 const wall=chest(-1,1,.656,b), lung=sampleState(-1,1,.656,b,d);
 const gap=wall.map((x,i)=>mix(x,lung[i],.54)) as P;
 return [
 {id:'parietalis',label:'Pleura parietalis (göğüs duvarını örten plevra)',position:wall},
 {id:'visceralis',label:'Pleura visceralis (akciğeri saran plevra)',position:lung},
 {id:'cavitas',label:'Cavitas pleuralis (plevral boşluk)',position:gap},
 {id:'diaphragma',label:'Diaphragma (diyafram)',position:diaphragm(1,.49,b)}];
}
function lobes(s:number){
 const edges=[()=>0,...(s<0?[minor]:[]),major,()=>1];
 return edges.slice(1).map((edge,i)=>{
  const start=edges[i],n=44,m=34;
  const shell=volume((b,d)=>sheet(n,m*2,(u,t)=>{
    const f=.5-.5*Math.cos(2*pi*t);
    const v=mix(start(u),edge(u),f);
    const [x,y,z]=lobe(s,u,v,b,d);
    const depth=Math.sin(pi*u)**.43*Math.abs(Math.sin(2*pi*t))**.58;
    return [x,y,z-(t>.5?1.03*depth*(1-.54*d):0)];
  }));
  const tint=new Color(['#508c91','#547f89','#426d81'][s<0?i:i*2]);
  const colors=[];
  for(let j=0;j<=m*2;j++)for(let k=0;k<=n;k++){
   const u=k/n,t=j/(2*m),f=.5-.5*Math.cos(2*pi*t);
   const margin=Math.min(1,Math.min(f,1-f)*32);
   const grain=Math.sin(35*u+3*Math.sin(18*f))*Math.sin(42*f+2*Math.cos(17*u));
   const c=tint.clone().multiplyScalar((.62+.38*margin)*(.96+.063*grain+.023*Math.sin(k*33+j*j*5.19)));
   colors.push(c.r,c.g,c.b);
  }
  shell.setAttribute('color',new Float32BufferAttribute(colors,3));return shell;
 });
}
function vessels(s:number) {
 // Continuous lobar routes and fine peripheral branches on the exposed cut.
 type UV=[number,number];
 const paths:{pts:UV[];r:number}[]=[];
 function branch(pts:UV[],r:number){paths.push({pts,r});}
 const root:UV=[.106,.438],upper:UV=[.38,.284],base:UV=[.35,.659],lateral:UV=[.605,.736];
 branch([root,[.229,.364],upper,[.492,.169],[.446,.066]],.044);
 branch([upper,[.601,.263],[.804,.162]],.025);
 branch([[.492,.169],[.31,.13],[.23,.094]],.014);
 branch([root,[.24,.523],base,lateral,[.80,.883]],.049);
 branch([base,[.275,.793],[.321,.928]],.031);
 branch([base,[.494,.79],[.47,.947]],.022);
 branch([[.24,.523],[.49,.536],[.722,.5],[.909,.431]],.03);
 branch([[.49,.536],[.664,.576],[.833,.56]],.017);
 for(const [u,v,dx,dy] of [[.601,.263,.17,.085],[.722,.5,.135,-.108],[.275,.793,-.142,.078],
  [.605,.736,.225,-.023],[.605,.736,.021,.153],[.38,.284,-.131,-.118],[.804,.162,.078,.091]]){
  branch([[u,v],[u+dx*.59,v+dy*.41],[u+dx,v+dy]],.012);
  branch([[u+dx*.59,v+dy*.41],[u+dx*.84,v+dy*.48-.027],[u+dx*1.04,v+dy*.48-.03]],.0075);
 }
 return paths.map(({pts,r},i)=>volume((b,d)=>{
  const track=new CatmullRomCurve3(pts.map(([u,v])=>new Vector3(u,v,0)));
  const coords=track.getPoints(48).map(({x:u,y:v})=>{
   const [x,y,z]=lobe(s,clamp(u),clamp(v),b,d);return [x,y,z+.032] as P;
  });
  const path=new CatmullRomCurve3(coords.map(p=>new Vector3(...p)));
  const g=new TubeGeometry(path,36,r,7,false),attr=g.attributes.position;
  for(let k=0;k<=36;k++){
   const p=path.getPointAt(k/36);
   for(let j=0;j<8;j++){
    const n=k*8+j,q=new Vector3().fromBufferAttribute(attr,n);
    q.lerp(p,k/36*(i<8?.63:.57)+.12*d);attr.setXYZ(n,q.x,q.y,q.z);
   }
  }
  return g;
 }));
}

function Line({points,r,color,opacity=1}:{points:P[];r:number;color:string;opacity?:number}){
 const curve=useMemo(()=>new CatmullRomCurve3(points.map(v=>new Vector3(...v))),[points.toString()]);
 return <mesh><tubeGeometry args={[curve,Math.max(12,points.length*2),r,7,false]}/><meshStandardMaterial color={color} transparent={opacity<1} opacity={opacity}/></mesh>;
}

function thorax(s:number) {
 const cuts=s<0?[major,minor]:[major];
 const layers=lobes(s).map(g=>({g,color:'#ffffff',tinted:true}));
 const surface=(make:Builder,color:string)=>layers.push({g:volume(make),color,tinted:false});
 // The extrapulmonary field has no vascular texture. Its parietal boundary
 // follows the chest wall even when the lung no longer follows inspiration.
 surface(b=>sheet(32,56,(u,v)=>{
  const [x,y]=chest(s,u,v,b);return [x,y,-.97+.23*Math.sin(pi*u)*Math.sin(pi*v)];
 }),'#20364c');
 surface(b=>pipe(perimeter((u,v)=>chest(s,u,v,b)),.037),'#88a5c1');
 surface((b,d)=>pipe(perimeter((u,v)=>lobe(s,u,v,b,d)),.022),'#b1d7d2');
 surface(b=>pipe(series(40,u=>diaphragm(s,u,b)),.089),'#b08a99');
 surface(b=>sheet(36,14,(u,t)=>{
  const [x,y,z]=diaphragm(s,u,b);return [x,y-.082*t-.035*t*t,z-.88*t];
 }),'#835867');
 for(const cut of cuts)surface((b,d)=>pipe(series(44,u=>{
   const [x,y,z]=lobe(s,u,cut(u),b,d);return [x,y,z+.021];
 }),.016),'#253847');
 vessels(s).forEach((g,i)=>layers.push({g,color:i<8?'#adc9c2':'#80abae',tinted:false}));
 return layers;
}
function Lung({s,p}:{s:number;p:ModelProps}) {
 const b=clamp(p.breath), d=progress(s,p);
 const layers=useMemo(()=>thorax(s),[s]);
 useEffect(()=>()=>layers.forEach(({g})=>g.dispose()),[layers]);
 const influences=weights(b,d);
 const [hx,hy]=chest(s,.106,.438,0);
 return <group>
 {layers.map(({g,color,tinted},i)=><mesh key={i} geometry={g} morphTargetInfluences={influences}>
  <meshStandardMaterial color={color} vertexColors={tinted} roughness={.72} side={DoubleSide}/>
 </mesh>)}
 <Line points={[[0,1.02,-.12],[s*(s<0?.23:.31),s<0?.65:.76,.064],[hx,hy,.215]]} r={.098} color="#91b5b6"/>
 {d>0&&Array.from({length:26},(_,i)=>{
   const apex=i<8;
   const u=apex?.12+.81*((i*.618)%1):1,v=apex?0:.039+.914*((i*.3361+.08*Math.sin(i*12.38))%1);
   const inner=sampleState(s,u,v,b,d),outer=chest(s,u,v,b);
   const space=Math.hypot(inner[0]-outer[0],inner[1]-outer[1]);
   const size=smooth((space-.16)/.31)*(.012+.009*(1+Math.cos(i*7)));
   const f=.28+.44*((i*.726)%1)+.067*b;
   const x=mix(inner[0],outer[0],f),y=mix(inner[1],outer[1],f);
   return size>.001&&<mesh key={i} position={[x,y,-.08]} scale={size}><sphereGeometry args={[1,8,6]}/><meshBasicMaterial color="#90bdc7" transparent opacity={.52}/></mesh>;
 })}
 </group>;
}
function Mediastinum(){
 const heart=useMemo(()=>sheet(54,38,(u,v)=>{
  const a=2*pi*u,r=Math.sin(pi*v)**.62*(1.22-.56*v);
  return [.073+.52*v*v+.54*r*Math.cos(a),.05-1.64*v+.10*r*Math.cos(a),-.52+.47*r*Math.sin(a)];
 }),[]);
 useEffect(()=>()=>heart.dispose(),[heart]);
 return <group>
  <mesh geometry={heart}><meshStandardMaterial color="#855f71" side={DoubleSide}/></mesh>
  <mesh position={[-.128,-.316,-.44]} scale={[.32,.42,.28]}><sphereGeometry args={[1,28,20]}/><meshStandardMaterial color="#71657b"/></mesh>
  <Line points={[[.10,-.33,-.53],[.04,.24,-.57],[.22,.53,-.55],[.43,.41,-.71],[.40,-1.58,-.91]]} r={.117} color="#905e6c"/>
  <Line points={[[.061,-.45,-.216],[.194,.094,-.263],[.51,.235,-.32]]} r={.103} color="#66758c"/>
  <Line points={[[.149,-.33,-.019],[.193,-.67,-.034],[.333,-1.07,-.17],[.508,-1.402,-.299]]} r={.016} color="#a9818b"/>
 </group>;
}
export function Model(p:ModelProps){
 return <group name="thorax-coronalis">
 <Line points={[[0,2.67,-.12],[0,1.38,-.12],[0,1.02,-.12]]} r={.13} color="#92aaab"/>
 {Array.from({length:11},(_,i)=><mesh key={i} position={[0,2.60-i*.143,-.12]} rotation-x={pi/2}>
  <torusGeometry args={[.125,.017,6,22]}/><meshStandardMaterial color="#c0cbc1"/>
 </mesh>)}
 {[-1,1].map(s=><group key={s}>
 <Lung s={s} p={p}/>
 {Array.from({length:9},(_,i)=>{const y=1.92-.45*i,r=Math.abs(chest(s,1,(2.57-y)/4.22,p.breath)[0])+.065;
 return <Line key={i} points={[[s*.366,y+.19,-1.28],[s*r*.82,y+.10,-1.29],[s*(r+.012),y-.054,-1.08],[s*(r+.10),y-.18,-.43],[s*(r+.06),y-.25,.04],[s*(r*(.25+.75*p.cut)),y-.36,.45+.32*(1-p.cut)]]} r={.061} color="#827da5" opacity={.46}/>;})}
 </group>)}
 <Mediastinum/>
 </group>;
}
export default Model;
