import { useMemo, useEffect } from 'react';
import { CatmullRomCurve3, Color, DoubleSide, Vector3, type BufferGeometry } from 'three';
import { BACK, FRONT, boundary, ease, grid, tissue, top, type Condition, type Point } from './geometry';

export interface ModelProps {
  variant:'healthy'|'diseased'; mode:'gastritis'|'ulcer'; progress:number;
}
const focus:Point=[-.75,-.76,.18];
const origin:Point=[0,0,0];
const mix=(a:number,b:number,k:number)=>a+(b-a)*k;
const curve=(p:Point[])=>new CatmullRomCurve3(p.map(p=>new Vector3(...p)));
const axis=curve([[.32,1.45,-.05],[.93,1.56,0],[1.20,.83,0],[1.10,-.04,0],[.65,-.78,0],[-.12,-1.01,0],[-.79,-.78,0],[-1.29,-.56,0]]);
const widths=[.21,.73,1.01,.96,.82,.62,.39,.20];
function stomachPoint(u:number,v:number):Point{
  const p=axis.getPoint(u), d=axis.getTangent(u), k=u*(widths.length-1),i=Math.min(widths.length-2,Math.floor(k));
  const w=mix(widths[i],widths[i+1],ease(k-i,0,1)),theta=.31+v*(Math.PI*2-.62);
  const h=Math.cos(theta),side=Math.sin(theta);
  // Positive Z is the viewer. The anterior mucosal window exposes longitudinal rugae.
  const relief=.052*Math.sin(20*theta+4.7*u+1.3*Math.sin(10*u)) * Math.sin(Math.PI*u);
  return [p.x-d.y*side*(w+relief),p.y+d.x*side*(w+relief),p.z+h*(w*.68+relief)];
}
const oesophagus=curve([[.27,2.54,-.03],[.24,2.1,-.02],[.31,1.47,-.05]]);
const duodenum=curve([[-1.29,-.56,0],[-1.68,-.39,-.03],[-2.03,-.59,-.1],[-2.05,-1.24,-.15],[-1.83,-1.59,-.2],[-1.29,-1.67,-.25]]);
const green=new Color('#649f95'), blue=new Color('#344e64');
function Anatomy({opacity}:{opacity:number}) {
  const g=useMemo(()=>grid(88,78,stomachPoint,(u,v)=>green.clone().lerp(blue,.20+.17*Math.cos(32*v+3*Math.sin(12*u)))),[]);
  useEffect(()=>()=>g.dispose(),[g]);
  return <group name="gaster-duodenum">
    <mesh geometry={g}><meshStandardMaterial vertexColors side={DoubleSide} roughness={.73} transparent={opacity<1} opacity={opacity}/></mesh>
    {[oesophagus,duodenum].map((line,i)=><mesh key={i} name={i?'duodenum':'oesophagus'}>
      <tubeGeometry args={[line,44,i?.22:.19,24,false]}/><meshStandardMaterial color={i?'#9990a6':'#739194'} side={DoubleSide} transparent={opacity<1} opacity={opacity}/>
    </mesh>)}
    <mesh position={[-1.29,-.56,0]} rotation={[0,Math.PI/2,-.32]}><torusGeometry args={[.208,.033,10,36]}/><meshStandardMaterial color="#d0bd96" transparent={opacity<1} opacity={opacity}/></mesh>
    <mesh position={[focus[0],focus[1],.37]} rotation={[0,0,-.2]}><torusGeometry args={[.22,.021,9,52]}/><meshBasicMaterial color="#c8e7c5" transparent opacity={opacity}/></mesh>
  </group>;
}
function settings(p:ModelProps){
 const zoom=ease(p.progress,.10,.47),cut=ease(p.progress,.48,.84);
 const s=mix(.095,1,zoom);
 const at:Point=[mix(focus[0],0,zoom),mix(focus[1],.20,zoom),mix(.45,0,zoom)];
 return {s,at,zoom,cut,z:mix(FRONT,0,cut)};
}
export function anchorsFor(p:ModelProps){
 const {at,s,z,zoom}=settings(p);
 const c:Condition=p.variant==='healthy'?'healthy':p.mode;
 if(zoom<.60) return [
  {id:'antrum',label:'Antrum pyloricum (mide antrumu)',position:focus},
  {id:'duodenum',label:'Duodenum (onikiparmak bağırsağı)',position:duodenum.getPoint(.5).toArray() as Point}];
 const x=1.12;
 return [
  {id:'mucosa',label:'Tunica mucosa (mukoza)',y:(top(x,z,c)+boundary(3,x,z,c))/2},
  {id:'muscularis',label:'Lamina muscularis mucosae (mukozanın kas tabakası)',y:(boundary(3,x,z,c)+boundary(2,x,z,c))/2},
  {id:'submucosa',label:'Tela submucosa (submukoza)',y:(boundary(2,x,z,c)+boundary(1,x,z,c))/2},
 ].map(a=>({id:a.id,label:a.label,position:[x*s+at[0],a.y*s+at[1],z*s+at[2]] as Point}));
}
const cells=Array.from({length:55},(_,i)=>{
  const a=i*2.39996,r=Math.sqrt((i+.6)/55);
  return {x:1.32*r*Math.cos(a),v:.47+.41*r*Math.sin(a),r:.043+.014*(.5+.5*Math.sin(i*3.2))};
});
function Wall({condition,z,cut}:{condition:Condition;z:number;cut:number}){
 const meshes=useMemo(()=>tissue(condition,z),[condition,z]);
 useEffect(()=>()=>meshes.forEach((g:BufferGeometry)=>g.dispose()),[meshes]);
 return <group name="paries-antri">
   {meshes.map((g,i)=><mesh key={i} geometry={g}><meshStandardMaterial vertexColors roughness={.76} side={DoubleSide}/></mesh>)}
   {condition==='gastritis'&&<group name="inflammatory-infiltrate">{cells.map((c,i)=>{
     const low=boundary(3,c.x,z,condition),high=top(c.x,z,condition);
     const y=mix(low,high,c.v);
     return <group key={i} position={[c.x,y,z]} scale={c.r}>
       <mesh scale={[1,.93,.70]}><sphereGeometry args={[1,9,7]}/><meshStandardMaterial color="#b49bad"/></mesh>
       <mesh position={[-.10,.07,.53]} scale={[.67,.61,.30]}><sphereGeometry args={[1,9,7]}/><meshStandardMaterial color="#634277"/></mesh>
     </group>;
   })}</group>}
   {cut<.995&&<mesh position={[0,top(1.6,0,condition)+.10,0]}>
     <boxGeometry args={[4.73,.022,.028]}/><meshBasicMaterial color="#c1e6d7" transparent opacity={.75*(1-cut)}/>
   </mesh>}
 </group>;
}
export function Model(p:ModelProps){
 const {s,at,zoom,cut,z}=settings(p);
 const c:Condition=p.variant==='healthy'?'healthy':p.mode;
 // Quantise the moving cut in subpixel-sized steps while preserving the endpoint.
 const slice=Math.round(z*96)/96;
 return <group name={p.mode}>
   {zoom<1&&<Anatomy opacity={1-ease(zoom,.18,1)}/>}
   {p.progress>=.08&&<group position={at} scale={s}><Wall condition={c} z={Math.max(BACK,slice)} cut={cut}/></group>}
 </group>;
}
export const MODEL_TARGET=origin;
export default Model;
