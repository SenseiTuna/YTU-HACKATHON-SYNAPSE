import { useMemo } from 'react';
import { BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, TubeGeometry, Vector3 } from 'three';

type Point=[number,number,number];
export interface EmphysemaModelProps {
  variant:'healthy'|'emphysema'; detail:number; damage:number; phase:number; particles?:boolean;
}
export const emphysemaFraming:Record<'overview'|'micro',{target:Point;height:number;yaw:number}>={
  overview:{target:[0,.05,0],height:4.6,yaw:0},micro:{target:[0,.08,0],height:3.95,yaw:0}
};
export const emphysemaLabels:{id:string;label:string;position:Point;scale:'overview'|'micro'}[]=[
  {id:'lung',label:'Pulmo dexter (sağ akciğer)',position:[-.85,-.1,.22],scale:'overview'},
  {id:'bronchiole',label:'Bronchiolus respiratorius (respiratuvar bronşiyol)',position:[.19,1.22,0],scale:'micro'},
  {id:'duct',label:'Ductus alveolaris (alveol kanalı)',position:[0,.56,-.2],scale:'micro'},
  {id:'septum',label:'Septum interalveolare (alveoller arası bölme)',position:[-.85,-.49,.035],scale:'micro'},
  {id:'elastic',label:'Elastik doku',position:[.45,.84,.02],scale:'micro'}
];
const tau=Math.PI*2;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
function patch(rows:number,cols:number,sample:(u:number,v:number)=>Point){
  const points:number[]=[],indices:number[]=[];
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    points.push(...sample(i/rows,j/cols));
    if(i<rows&&j<cols){const a=i*(cols+1)+j,b=a+cols+1;indices.push(a,b,a+1,b,b+1,a+1);}
  }
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function tube(p:Point[],r:number){return new TubeGeometry(new CatmullRomCurve3(p.map(a=>new Vector3(...a))),Math.max(12,p.length*2),r,10,false);}
function surface(g:BufferGeometry,color:string,key?:string|number){return <mesh key={key} geometry={g}><meshStandardMaterial color={color} roughness={.7} side={DoubleSide}/></mesh>;}
// The broad diaphragmatic surface curves up centrally. Only the superior pole tapers.
const lung=(side:number)=>patch(44,48,(u,v)=>{
  const t=clamp((u*44-6)/38), base=clamp(u*44/6);
  const c=Math.cos(tau*v), s=Math.sin(tau*v);
  const width=(.61+.055*Math.sin(Math.PI*t))*Math.sqrt(1-t**2.6)*base;
  const notch=side>0 ? .24*Math.max(0,-c)**2*Math.exp(-(((t-.33)/.22)**2))*base : 0;
  return [side*(.79-.26*t+width*c+notch),
    -1.38+2.83*t+.16*(1-base*base)+.065*(1-base*c)*(1-t)**8,
    -.085+.90*width*s];
});
const lungs=[lung(-1),lung(1)];
const airTree=[tube([[0,1.96,.1],[0,1.48,.1],[0,.66,.05]],.116)];
for(const side of [-1,1]) {
 airTree.push(tube([[0,.7,.05],[side*.33,.46,.1],[side*.55,.11,.18],[side*.79,-.33,.24],[side*.84,-.75,.15]],.075));
 airTree.push(tube([[side*.48,.23,.14],[side*.72,.40,.22],[side*.83,.64,.18]],.043));
}
function Thorax(){return <group name="Thorax">
 {lungs.map((g,i)=><mesh key={i} geometry={g}><meshStandardMaterial color="#699ba4" transparent opacity={.33} depthWrite={false} side={DoubleSide}/></mesh>)}
 <mesh position={[.20,-.52,-.27]} rotation={[0,0,.42]} scale={[.43,.68,.36]}><sphereGeometry args={[1,30,20]}/><meshStandardMaterial color="#716186"/></mesh>
 {airTree.map((g,i)=>surface(g,'#98d6c3',i))}
 <mesh position={[-.78,-.26,.36]} rotation={[-.20,.15,.10]}><planeGeometry args={[.86,.62]}/><meshBasicMaterial color="#8de7cf" opacity={.27} transparent side={DoubleSide}/></mesh>
 <mesh position={[-.78,-.26,.39]}><ringGeometry args={[.115,.135,36]}/><meshBasicMaterial color="#b1efda"/></mesh>
 </group>;}
const centerY=-.29;
const angles=[.26,.91,1.54,2.27,2.99,3.60,4.32,5.03,5.65,6.03];
const damaged=new Set([2,3,4,6]);
function polar(a:number,r:number):Point {
 const bulge=1+.045*Math.cos(8*a)+.035*Math.sin(3*a);
 return [1.27*bulge*r*Math.sin(a),centerY+1.08*bulge*r*Math.cos(a),0];
}
function floorZ(a:number,r:number){
 return -.49*Math.sqrt(Math.max(0,1-r*r));
}
const pocketFloor=(loss:number)=>patch(52,128,(u,v)=>{
 const a=tau*v,r=.001+.999*u,[x,y]=polar(a,r);
 const entry=ease((Math.cos(a)-.89)/.105)*ease((r-.76)/.24);
 let depth=0;
 const borders=angles.filter((_,i)=>!loss||!damaged.has(i));
 for(let i=0;i<borders.length-1;i++){
  const begin=borders[i],end=borders[i+1];
  if(a>=begin&&a<=end){
    depth=.30*Math.sin(Math.PI*(a-begin)/(end-begin))**1.6*Math.sin(Math.PI*clamp((r-.26)/.74))**1.3;
    break;
  }
 }
 return [x,y,floorZ(a,r)-depth-.24*entry];
});
const bowl=pocketFloor(0), expandedFloor=pocketFloor(1);
bowl.morphAttributes.position=[expandedFloor.getAttribute('position')];
bowl.morphAttributes.normal=[expandedFloor.getAttribute('normal')];
const rim=tube(Array.from({length:120},(_,i)=>polar(.26+(tau-.52)*i/119,1)),.035);
function septum(a:number,max:number) {
 const pos=(u:number,v:number):Point=>{
  const r=1-u*max,ang=a+.15*Math.sin(u*Math.PI)*Math.sin(a*2+.7)
    +.21*u*u+.13*(1-v)*Math.sin(Math.PI*u*.8);
  const [x,y]=polar(ang,r);const bottom=floorZ(ang,r);
  return [x,y,bottom+(Math.sin(Math.PI*u*.5)*.035-bottom)*v];
 };
 const tip=pos(1,1);
 const curl=(side:number)=>tube(Array.from({length:14},(_,i)=>{
  const t=i/13,ang=a+.21+side*.18*t,r=1-max+.11*t*t;
  const [x,y]=polar(ang,r);return [x,y,tip[2]-.11*t*t] as Point;
 }),.020);
 return {wall:patch(22,6,pos),lip:tube(Array.from({length:24},(_,i)=>pos(i/23,1)),.025),lips:[curl(-1),curl(1)]};
}
const partitions=angles.map((a,i)=>septum(a,i===0||i===angles.length-1?.39:.65+.075*Math.sin(i*2)));
function Partition({i,loss}:{i:number;loss:number}){
 const [x,y]=polar(angles[i],1), scale=1-loss;
 if(scale<.002)return null;
 return <group position={[x,y,0]} scale={[scale,scale,1]}><group position={[-x,-y,0]}>
 {surface(partitions[i].wall,'#648c9a')}{surface(partitions[i].lip,'#a3dfce')}{partitions[i].lips.map((g,j)=>surface(g,'#9cc9bd',j))}</group></group>;
}
const airway=patch(34,28,(u,v)=>{
 const a=Math.PI+Math.PI*v, radius=.237+.038*Math.cos(tau*u), y=.50+u*1.30;
 return [radius*Math.cos(a),y,.028+radius*Math.sin(a)];
});
const airwayLips=[-1,1].map(side=>tube(Array.from({length:34},(_,i)=>{const u=i/33;return [side*(.237+.038*Math.cos(tau*u)),.5+1.3*u,.028] as Point;}),.028));
const fibres=[-1,1].flatMap(side=>[0,1,2].map(i=>tube([[side*(.23+i*.012),1.19+i*.12,-.02],[side*(.34+i*.11),.94+i*.05,-.035],[side*(.61+i*.14),.65-i*.08,-.04]],.014)));
const gasRoutes=Array.from({length:34},(_,i)=>{
 const a=.44+(tau-.88)*((i*.6180339)%1),rad=.49+.34*((i*.4142)%1);
 const [x,y]=polar(a,rad);
 return new CatmullRomCurve3([[.08*Math.sin(i),1.91,0],[.04*Math.cos(i),1.31,-.025],[.05*Math.sin(i),.62,-.053],[0,centerY+.08,-.16],[x*.49,centerY+(y-centerY)*.50,-.18],[x,y,-.16]].map(p=>new Vector3(...p)));
});
function Acinus({phase,loss,particles}:{phase:number;loss:number;particles:boolean}){
 const filling=phase<.5?ease(phase*2):1-ease((phase-.5)*2);
 const empty=phase>.5?ease((phase-.5)*5):1-ease(phase*4);
 const narrow=1-loss*.76*empty;
 const recoil=.90+.10*filling+.085*loss*(1-filling);
 const air=useMemo(()=>gasRoutes.map((route,i)=>{
  const delay=(i%7)*.035, end=.94+.055*((i*.313)%1);
  const trapped=i%3!==0&&loss>.15;
  let travel=phase<=.5?ease((phase*2-delay)/(1-delay)):1-ease(((phase-.5)*2-delay)/(1-delay));
  if(trapped) { const residual=loss*(.94+.05*((i*.741)%1)); travel=residual+(1-residual)*travel; }
  const p=route.getPointAt(travel*end);
  p.x*=p.y>.55?narrow:1;
  return travel>.018?<mesh key={i} position={p} scale={.023+.009*(i%3)}><icosahedronGeometry args={[1,1]}/><meshBasicMaterial color="#f1efad"/></mesh>:null;
 }),[phase,loss,narrow]);
 return <group name="Acinus pulmonis" scale={[recoil,recoil,recoil]}>
 {<mesh geometry={bowl} morphTargetInfluences={[loss]}><meshStandardMaterial color="#555776" side={DoubleSide} roughness={.73}/></mesh>}{surface(rim,'#94cbbc')}
 {angles.map((_,i)=><Partition key={i} i={i} loss={damaged.has(i)?ease((loss-(i%3)*.10)/.80):0}/>)}
 <group name="Bronchiolus respiratorius" scale={[narrow,1,1]}>{surface(airway,'#507780')}{airwayLips.map((g,i)=>surface(g,'#afe1cd',i))}</group>
 {fibres.map((g,i)=><mesh key={i} geometry={g}><meshStandardMaterial color="#c0a2cf" transparent opacity={1-.78*loss}/></mesh>)}
 {particles&&air}</group>;
}
// Anchor positions follow the same local deformation and registered zoom as their surfaces.
export function emphysemaAnchor(index:number,props:EmphysemaModelProps):Point{
 const focus=ease(props.detail);
 if(index===0)return [-.85*(1+.60*focus)+.78*focus,-.1*(1+.60*focus)+.26*focus,.22*(1+.60*focus)];
 const loss=props.variant==='healthy'?0:clamp(props.damage), phase=clamp(props.phase);
 const filling=phase<.5?ease(phase*2):1-ease((phase-.5)*2);
 const scale=(.90+.10*filling+.085*loss*(1-filling))*(.58+.42*ease((focus-.5)*2));
 const narrow=1-loss*.76*(phase>.5?ease((phase-.5)*5):1-ease(phase*4));
 const geo=partitions[7].lip.getAttribute('position');
 const p:Point=index===1?[(.237+.038*Math.cos(tau*(1.22-.50)/1.30))*narrow,1.22,.028]:
   index===2?[0,.54,-.17]:index===3?[geo.getX(130),geo.getY(130),geo.getZ(130)]:[.34,.94,-.035];
 return [p[0]*scale,p[1]*scale,p[2]*scale];
}
export function EmphysemaModel({variant,detail,damage,phase,particles=true}:EmphysemaModelProps){
 const focus=ease(detail), micro=focus>=.5;
 return <group name={'emphysema-'+variant}>{micro?<group scale={.58+.42*ease((focus-.5)*2)}><Acinus phase={clamp(phase)} loss={variant==='healthy'?0:clamp(damage)} particles={particles}/></group>:<group scale={1+.60*focus} position={[.78*focus,.26*focus,0]}><Thorax/></group>}</group>;
}
