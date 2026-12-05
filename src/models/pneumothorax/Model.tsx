import { useMemo } from 'react';
import { CatmullRomCurve3, DoubleSide, Shape, Vector3 } from 'three';

export interface ModelProps { variant:'healthy'|'diseased'; breath:number; progress:number; cut:number }
type P=[number,number,number];
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
function contour(s:number){
  const h=new Shape();
  h.moveTo(s*.56,2.04);
  h.bezierCurveTo(s*.83,2.59,s*1.17,2.43,s*1.41,2.02);
  h.bezierCurveTo(s*2.04,1.14,s*2.35,-.45,s*2.32,-1.98);
  h.bezierCurveTo(s*2.33,-2.20,s*2.19,-2.20,s*2.06,-2.12);
  h.bezierCurveTo(s*1.48,-1.83,s*.95,-1.65,s*.46,-1.80);
  h.bezierCurveTo(s*.20,-1.78,s*(s>0?.96:.53),-.61,s*(s>0?.73:.39),-.24);
  h.bezierCurveTo(s*.42,.16,s*.36,.55,s*.42,.99);
  h.bezierCurveTo(s*.44,1.38,s*.45,1.81,s*.56,2.04);
  return h;
}
const extrusion={depth:.91,bevelEnabled:true,bevelThickness:.045,bevelSize:.024,bevelSegments:3,curveSegments:20};
const shapes=[contour(-1),contour(1)];
function pose(s:number,p:ModelProps){
 const d=s<0 && p.variant==='diseased'?clamp(p.progress):0;
 const b=clamp(p.breath);
 const x=.955+.024*b-.51*d, y=.951+.033*b-.35*d;
 return {x,y,tx:s*.45*(1-x),ty:.36*(1-y)-.025*b};
}
export function anchorsFor(p:ModelProps){
 const q=pose(-1,p), x=-2.27, y=-.6;
 return [
 {id:'parietalis',label:'Pleura parietalis (göğüs duvarını örten plevra)',position:[x,y,.17] as P},
 {id:'visceralis',label:'Pleura visceralis (akciğeri saran plevra)',position:[x*q.x+q.tx,y*q.y+q.ty,.20] as P},
 {id:'cavitas',label:'Cavitas pleuralis (plevral boşluk)',position:[(x+x*q.x+q.tx)/2,y,.14] as P},
 {id:'diaphragma',label:'Diaphragma (diyafram)',position:[1.4,-1.92-.07*clamp(p.breath),.22] as P}];
}
function Line({points,r,color,opacity=1}:{points:P[];r:number;color:string;opacity?:number}){
 const curve=useMemo(()=>new CatmullRomCurve3(points.map(v=>new Vector3(...v))),[points.toString()]);
 return <mesh><tubeGeometry args={[curve,Math.max(12,points.length*2),r,7,false]}/><meshStandardMaterial color={color} transparent={opacity<1} opacity={opacity}/></mesh>;
}
function Lung({s,p}:{s:number;p:ModelProps}){
 const h=shapes[s<0?0:1],q=pose(s,p);
 const boundary=useMemo(()=>h.getPoints(14).map(v=>[v.x,v.y,.14] as P),[h]);
 const movingAir=p.variant==='diseased'&&s<0?clamp(p.progress):0;
 const fibers=useMemo(()=>{
  const list:P[][]=[];
 const polygon=h.getPoints(50);
 function inside(points:P[]):P[] {
   const curve=new CatmullRomCurve3(points.map(v=>new Vector3(...v)));
   return curve.getPoints(15).map(v=>{
     const y=Math.max(-1.65,Math.min(2.03,v.y));
     const hits:number[]=[];
     for(let k=1;k<polygon.length;k++){
       const a=polygon[k-1],b=polygon[k];
       if((a.y>y)!==(b.y>y))hits.push(a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y));
     }
     const x=Math.max(Math.min(...hits)+.08,Math.min(Math.max(...hits)-.08,v.x));
     return [x,y,v.z];
   });
 }
 function branch(x:number,y:number,dx:number,dy:number,n:number){
 const ex=x+dx,ey=y+dy;
 list.push(inside([[s*x,y,.20],[s*(x+dx*.52),y+dy*.38,.20],[s*ex,ey,.20]]));
 if(n){branch(ex,ey,dx*.57+.11,dy*.58,n-1);branch(ex,ey,dx*.35-.11,dy*.68,n-1);}
 }
 branch(.56,.40,.52,1.0,2);branch(.55,.38,.65,-.75,3);branch(.80,.39,.59,.13,2);
  return {list,oblique:inside([[s*.61,.65,.17],[s*1.19,-.25,.17],[s*1.94,-1.54,.17]]),
 horizontal:inside([[s*1.15,-.18,.17],[s*1.66,-.06,.17],[s*2.01,.04,.17]])};
 },[s]);
 return <group>
 <mesh position-z={-.87}><shapeGeometry args={[h,22]}/><meshStandardMaterial color="#183644" side={DoubleSide}/></mesh>
 <Line points={boundary} r={.056} color="#77aab9"/>
 <group position={[q.tx,q.ty,0]} scale={[q.x,q.y,1]}>
 <mesh position-z={-.82}><extrudeGeometry args={[h,extrusion]}/><meshStandardMaterial color="#467e85" roughness={.72}/></mesh>
 <Line points={boundary} r={.023} color="#a0e5cc"/>
 {fibers.list.map((v,i)=><Line key={i} points={v} r={i===0?.038:.015} color="#85a8a6"/>)}
 <Line points={fibers.oblique} r={.018} color="#335668"/>
 {s<0&&<Line points={fibers.horizontal} r={.017} color="#335668"/>}
 </group>
 {movingAir>.008&&Array.from({length:26},(_,i)=>{
 // Sample the gap between corresponding wall and lung vertices along the lateral arc.
 const u=((i*.617+movingAir*.26)%1)*.89+.055;
 const t=.012+u*.49;
 const a=h.getPoint(t),mix=.24+.54*((i*.419)%1);
 const x=a.x*(1-mix)+(a.x*q.x+q.tx)*mix,y=a.y*(1-mix)+(a.y*q.y+q.ty)*mix;
  if(i%5===0){
   const pts:P[]=Array.from({length:7},(_,j)=>{
     const b=h.getPoint(Math.max(.008,t-(6-j)*.004*movingAir));
     return [b.x*(1-mix)+(b.x*q.x+q.tx)*mix,b.y*(1-mix)+(b.y*q.y+q.ty)*mix,.03];
   });
   return <group key={i}>{pts.slice(1).map((v,j)=><Line key={j} points={[pts[j],v]} r={.004+.002*j} color="#bce7ed" opacity={.35+.1*j}/>)}</group>;
 }
 return <mesh key={i} position={[x,y,.02]} scale={[.014,.047,.014].map(v=>v*movingAir) as P}><sphereGeometry args={[1,7,5]}/><meshBasicMaterial color="#8bc5d9"/></mesh>;
 })}
 </group>;
}
export function Model(p:ModelProps){
 return <group name="thorax-coronalis">
 <Line points={[[0,2.67,-.37],[0,1.28,-.37],[-.08,.91,-.37]]} r={.13} color="#a2bec2"/>
 {[-1,1].map(s=><group key={s}>
 <Line points={[[0,1.06,-.32],[s*.23,.73,-.16],[s*.58,.4,.13]]} r={.092} color="#93b7b6"/>
 <Lung s={s} p={p}/>
 {Array.from({length:9},(_,i)=>{const y=1.92-.45*i,r=1.43+.92*Math.sin(Math.min(1,(i+1)/8)*1.57);
 return <Line key={i} points={[[s*.23,y+.19,-1.02],[s*r*.78,y+.10,-1.12],[s*(r+.10),y-.18,-.43],[s*(r+.06),y-.25,.04],[s*(r*(.25+.75*p.cut)),y-.36,.45+.32*(1-p.cut)]]} r={.061} color="#827da5" opacity={.46}/>;})}
 <Line points={[[s*.23,-2.04,.03],[s*.83,-1.80-.07*p.breath,.11],[s*1.40,-1.88-.07*p.breath,.15],[s*2.29,-2.25,.08]]} r={.095} color="#a69ab6"/>
 </group>)}
 <mesh position={[.25,-.73,-.58]} rotation-z={.20} scale={[.53,.91,.49]}><sphereGeometry args={[1,28,22]}/><meshStandardMaterial color="#716982"/></mesh>
 </group>;
}
export default Model;
