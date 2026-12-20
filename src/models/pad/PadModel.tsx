import { memo, useLayoutEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, InstancedMesh, Object3D, TubeGeometry, Vector3 } from 'three';

type P = [number, number, number];
type Profile = [number, number, number, number, number]; // y, centre x/z, transverse and AP radius
const curve = (points:P[]) => new CatmullRomCurve3(points.map(p=>new Vector3(...p)));
const pi = Math.PI;
const artery = curve([[-.15,3.03,.40],[-.29,2.69,.44],[-.42,2.23,.33],[-.48,1.78,.21],
  [-.46,1.25,.11],[-.39,.81,-.07],[-.31,.49,-.22],[-.19,.22,-.37],[-.09,-.04,-.41],
  [-.04,-.24,-.39],[.01,-.46,-.36]]);
const split = artery.getPointAt(1);
const branch = (points:P[]) => curve([split.toArray(),...points]);
const paths = [
  branch([[-.15,-.58,-.45],[-.253,-.81,-.51],[-.292,-1.11,-.555],[-.28,-1.42,-.548],[-.235,-1.64,-.48]]),
  branch([[.11,-.62,-.446],[.17,-.84,-.491],[.22,-1.12,-.496],[.23,-1.39,-.455],[.205,-1.55,-.396]]),
  branch([[.03,-.73,-.32],[.036,-1.31,-.25],[-.04,-1.96,-.16],[-.116,-2.61,-.13],[-.16,-3.03,-.08]]),
];
const arteryLength=artery.getLength();
const lesion=.319;
const cutNormal=new Vector3(Math.sin(-1.01),0,Math.cos(-1.01));
function frame(s:number){
  const center=artery.getPointAt(s), axis=artery.getTangentAt(s);
  const right=new Vector3().crossVectors(axis,cutNormal).normalize();
  const front=new Vector3().crossVectors(right,axis).normalize();
  return {center,right,front};
}
function patch(rows:number, cols:number, sample:(u:number,v:number)=>Vector3) {
  const vertices:number[]=[], indices:number[]=[];
  for(let i=0;i<=rows;i++) for(let j=0;j<=cols;j++){
    vertices.push(...sample(i/rows,j/cols).toArray());
    if(i<rows&&j<cols){const a=i*(cols+1)+j,b=a+cols+1;indices.push(a,a+1,b,a+1,b+1,b);}
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function loft(profile:Profile[]) {
  const spine=curve(profile.map(([y,x,z])=>[x,y,z]));
  const radii=curve(profile.map(([, , ,x,z],i)=>[x,i,z]));
  return patch(52,48,(u,v)=>{
    const c=spine.getPoint(u),r=radii.getPoint(u),a=2*pi*v;
    return c.add(new Vector3(Math.max(.002,r.x)*Math.cos(a),0,Math.max(.002,r.z)*Math.sin(a)));
  });
}
const thigh=loft([[3.13,.04,-.02,.23,.22],[2.97,.05,0,.49,.46],[2.58,.06,.01,.54,.505],[2.12,.055,.01,.51,.46],
  [1.57,.05,.012,.44,.395],[1.03,.045,.03,.375,.34],[.57,.04,.04,.314,.29],[.30,.028,.025,.27,.25],[.11,.01,.01,.25,.224]]);
// Recess the local dissection bed below the arterial floor.
const bed=thigh.getAttribute('position');
const seat=Array.from({length:200},(_,i)=>frame(i/199));
for(let i=0;i<bed.count;i++){
  const p=new Vector3().fromBufferAttribute(bed,i);
  const f=seat.reduce((a,b)=>Math.abs(p.y-a.center.y)<Math.abs(p.y-b.center.y)?a:b);
  const delta=p.clone().sub(f.center);
  const lateral=Math.abs(delta.dot(f.right)),depth=delta.dot(f.front);
  if(lateral<.23 && depth>-.125){
    const influence=1-Math.min(1,Math.max(0,(lateral-.105)/.125));
    p.addScaledVector(f.front,-(depth+.125)*influence);
    bed.setXYZ(i,p.x,p.y,p.z);
  }
}
thigh.computeVertexNormals();
const shin=loft([[.17,.015,.016,.247,.21],[-.07,.018,0,.287,.252],[-.34,.025,.01,.283,.218],[-.83,.028,.02,.28,.221],
  [-1.32,.033,.018,.261,.210],[-1.88,.02,.02,.207,.186],[-2.38,.015,.022,.141,.142],[-2.78,.01,.018,.113,.123],
  [-3.01,.016,.04,.142,.14],[-3.16,.012,.038,.11,.125]]);
const foot=loft([[-2.94,.01,-.025,.09,.103],[-3.09,.018,.056,.152,.239],[-3.20,.018,.20,.185,.38],
  [-3.29,.025,.26,.192,.437],[-3.35,.028,.26,.174,.413],[-3.375,.015,.22,.100,.267]]);
const calfHeads=[-1,1].map(side=>loft([
  [.09,side*.155,-.13,.004,.004],[-.25,side*.16,-.22,.147,.14],[-.65,side*.184,-.27,.203,.209],
  [-1.03,side*.198,-.274,.216,side<0?.254:.205],[-1.40,side*.179,-.273,.174,side<0?.238:.168],
  [-1.77,side*.119,-.228,.126,.148],[-2.15,side*.067,-.17,.07,.077],[-2.41,side*.041,-.128,.031,.044]]));
const tendon=loft([[-1.92,.02,-.18,.121,.079],[-2.32,.018,-.16,.083,.062],[-2.79,.014,-.139,.046,.04],[-3.15,.01,-.141,.058,.03]]);
const thighRadius=(s:number)=>.09-.036*s;
const stenosis=(s:number)=>Math.max(0,1-((s-lesion)/.104)**2)**2*.71;
function wall(s:number,a:number,r:number,deposit=0) {
  const {center,right,front}=frame(s);
  return center.addScaledVector(right,r*(deposit+(1-deposit)*Math.cos(a)))
    .addScaledVector(front,r*(1-deposit)*Math.sin(a));
}
const shell=patch(92,20,(s,v)=>wall(s,pi+pi*v,thighRadius(s)));
const floor=patch(92,20,(s,v)=>wall(s,pi+pi*v,thighRadius(s)*.81));
const narrowedFloor=patch(120,30,(s,v)=>wall(s,pi+pi*v,thighRadius(s)*.81,stenosis(s)));
const edges=[pi,2*pi].map(a=>patch(80,2,(s,v)=>wall(s,a,thighRadius(s)*(.81+.19*v))));
const roof=patch(92,20,(s,v)=>wall(s,v*pi,thighRadius(s)));
const face=patch(52,5,(u,v)=>{
  const s=lesion+(u-.5)*.208;
  const f=frame(s);
  return f.center.addScaledVector(f.right,thighRadius(s)*.81*(-1+2*stenosis(s)*v)).addScaledVector(f.front,.0008);
});
const venousPoints=Array.from({length:23},(_,i)=>{
  const s=i/22,f=frame(s);
  const a=Math.min(1,Math.max(0,(s-.6)/.28));
  return f.center.addScaledVector(f.right,(.19-.035*s)*(1-a)).addScaledVector(f.front,-.008)
    .add(new Vector3(-.18*a,0,-.065*a)).toArray() as P;
});
const vein=curve([...venousPoints,[-.164,-.67,-.386],[-.13,-.9,-.33],[-.10,-1.26,-.25],[-.09,-1.67,-.20]]);
const tube=(path:CatmullRomCurve3,r:number)=>new TubeGeometry(path,48,r,12,false);
const veinGeo=tube(vein,.047);
const peripheral=paths.map((p,i)=>tube(p,i===2?.042:.035));
const twigs=paths.slice(0,2).flatMap((path,k)=>[.33,.55,.7].map((s,i)=>{
  const start=path.getPointAt(s),side=k===0?-1:1;
  return tube(curve([start.toArray(),[start.x+.058*side,start.y-.05,start.z-.009],
    [start.x+(.09+.01*i)*side,start.y-.14,start.z+.025],[start.x+.12*side,start.y-.23,start.z+.071]]),.012);
}));
// Fine longitudinal fascicles follow each muscle belly, rotating with the anatomy.
function fibres(g:BufferGeometry){
  const attr=g.getAttribute('position'),pts:number[]=[];
  for(let col=1;col<48;col+=2) for(let i=4;i<49;i++){
    const j= i*49+col;
    for(const v of [j,j+49]) pts.push(attr.getX(v),attr.getY(v),attr.getZ(v));
  }
  return new BufferGeometry().setAttribute('position',new Float32BufferAttribute(pts,3));
}
const calfFibres=calfHeads.map(fibres), thighFibres=fibres(thigh);
const anchors: {id:string;label:string;position:P}[]=[
  {id:'femoral',label:'Arteria femoralis (uyluk atardamarı)',position:artery.getPointAt(lesion).toArray()},
  {id:'popliteal',label:'Arteria poplitea (diz arkası atardamarı)',position:artery.getPointAt(.90).toArray()},
  {id:'gastrocnemius',label:'Musculus gastrocnemius (baldır kası)',position:[-.28,-1.21,-.51]}];
export const padLabels=anchors;
export const padFraming:Record<'overview'|'thigh'|'connection'|'calf',{target:P;height:number;yaw:number}>={
  overview:{target:[0,-.12,0],height:7.20,yaw:-.99},
  thigh:{target:artery.getPointAt(lesion).toArray(),height:1.45,yaw:-1.01},
  connection:{target:[-.13,.52,-.07],height:4.75,yaw:-1.87},
  calf:{target:[0,-.84,-.32],height:2.36,yaw:-2.91},
};
export interface PadModelProps{
  variant:'healthy'|'stenosed'; time:number; particles?:boolean;section?:number;
  activity?:'walking'|'rest'; effort?:'walk'|'rest';
}
function Solid({g,color}:{g:BufferGeometry;color:string}){
  return <mesh geometry={g}><meshStandardMaterial color={color} side={DoubleSide} roughness={.69}/></mesh>;
}
const staticLeg=memo(function Leg(){
  return <group name="Membrum inferius">
    <Solid g={thigh} color="#575a80"/><lineSegments geometry={thighFibres}><lineBasicMaterial color="#868aa6" transparent opacity={.23}/></lineSegments>
    <Solid g={shin} color="#656782"/><Solid g={foot} color="#616980"/>
    {[0,1,2,3,4].map(i=><mesh key={i} position={[-.127+i*.066,-3.295,.665-i*.041]} scale={[.054-i*.004,.053-i*.003,.11-i*.011]}>
      <sphereGeometry args={[1,16,12]}/><meshStandardMaterial color="#667087"/></mesh>)}
    <mesh name="Patella" position={[.016,.13,.242]} scale={[.185,.209,.084]}><sphereGeometry args={[1,26,18]}/><meshStandardMaterial color="#9996af"/></mesh>
    <Solid g={tendon} color="#9390a0"/>
    <group name="Vena femoralis et poplitea"><Solid g={veinGeo} color="#6999e2"/></group>
    <group name="Arteria femoralis et poplitea"><Solid g={shell} color="#458c8e"/>
      {edges.map((g,i)=><Solid key={i} g={g} color="#9bd6bd"/>)}</group>
    <group name="Rami surales et continuatio distalis">{peripheral.map((g,i)=><mesh key={i} geometry={g}>
      <meshStandardMaterial color="#50a48c" transparent opacity={.45} depthWrite={false} side={DoubleSide}/></mesh>)}
      {twigs.map((g,i)=><Solid key={i} g={g} color="#70bba6"/>)}</group>
    {anchors.map(a=><object3D name={'anchor:'+a.id} position={a.position} key={a.id}/>)}
  </group>;
});
const StaticLeg=staticLeg;
const O=new Object3D(),up=new Vector3(0,1,0);
const samples=500;
function tracerPath(branchIndex:number,narrow:boolean,lane:number) {
  const p=paths[branchIndex],len=arteryLength+p.getLength();
  return Array.from({length:samples+1},(_,i)=>{
    const distance=len*i/samples;
    if(distance<=arteryLength){
      const s=distance/arteryLength,f=frame(s),d=narrow?stenosis(s):0;
      return f.center.addScaledVector(f.right,thighRadius(s)*.81*(d+lane*(1-d))).addScaledVector(f.front,.004);
    }
    return p.getPointAt(Math.min(1,(distance-arteryLength)/p.getLength()));
  });
}
const tracks=[false,true].map(n=>paths.map((_,i)=>[-.27,.21].map(lane=>tracerPath(i,n,lane))));
function Blood({time,walk,narrow}:{time:number;walk:boolean;narrow:boolean}) {
  const ref=useRef<InstancedMesh>(null);
  const invalidate=useThree(s=>s.invalidate);
  useLayoutEffect(()=>{
    const mesh=ref.current;if(!mesh)return;
    const shift=time*1.19+.028*Math.sin(2*pi*time/1.2);
    const spacing=walk?(narrow?.345:.133):.395;
    const seq=Math.floor(shift/spacing),p=new Vector3(),direction=new Vector3();
    let count=0;
    for(let i=0;i<80;i++){
      const k=seq-i,idx=((k%7)+7)%7;
      const route=idx<3?0:idx<6?1:2,len=arteryLength+paths[route].getLength();
      const distance=shift-k*spacing;
      if(distance>len)continue;
      const track=tracks[Number(narrow)][route][Math.abs(k%2)],t=Math.min(samples-.0001,distance/len*samples);
      const low=Math.max(0,Math.floor(t));p.lerpVectors(track[low],track[low+1],t-low);
      direction.subVectors(track[low+1],track[low]).normalize();
      const s=Math.min(1,distance/arteryLength);
      const lumenRadius=thighRadius(s)*.81*(1-(narrow?stenosis(s):0));
      const r=distance<arteryLength?Math.min(.019,.58*lumenRadius):.016;
      O.position.copy(p);O.scale.set(r,r*2.1,r);O.quaternion.setFromUnitVectors(up,direction);O.updateMatrix();
      mesh.setMatrixAt(count++,O.matrix);
    }
    mesh.count=count;mesh.instanceMatrix.needsUpdate=true;invalidate();
  },[time,walk,narrow,invalidate]);
  return <instancedMesh ref={ref} args={[undefined,undefined,80]} frustumCulled={false}>
    <sphereGeometry args={[1,9,7]}/><meshBasicMaterial color="#ecffc6" toneMapped={false}/></instancedMesh>;
}
export function PadModel({variant,activity,effort,time,section=1,particles=true}:PadModelProps) {
  const walk=activity==='walking'||effort==='walk',narrow=variant==='stenosed';
  const contract=walk?(1-Math.cos(2*pi*time/1.2))/2:0;
  return <group name={'pad-'+variant} dispose={null}><StaticLeg/>
    <group name="Musculus gastrocnemius" position={[0,-.035*contract,-.007*contract]} scale={[1+.077*contract,1-.065*contract,1+.03*contract]}>
      {calfHeads.map((g,i)=><group key={i}><Solid g={g} color={i===0?'#9879a0':'#846c95'}/>
        <lineSegments geometry={calfFibres[i]}><lineBasicMaterial color="#d6b4c4" transparent opacity={.46}/></lineSegments></group>)}
    </group>
    <Solid g={narrow?narrowedFloor:floor} color="#1c5657"/>
    {narrow&&<group name="Plaque femorale"><Solid g={face} color="#e8ab75"/></group>}
    <mesh geometry={roof}><meshStandardMaterial color="#58a593" transparent opacity={.24*(1-section)} side={DoubleSide} depthWrite={false}/></mesh>
    {particles&&<Blood walk={walk} narrow={narrow} time={time}/>}
  </group>;
}
