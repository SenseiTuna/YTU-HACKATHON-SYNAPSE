import { BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three';
import { buildHeartBase, makeVessel, type Point } from '../../anatomy/geometry';

export const target: Point = [-1.17,-.29,.22];
const rv: Point = [-.025,-.59,.39];
const trunk: Point = [.245,.04,.38];
const root: Point = [.31,.26,.17];
const hilum: Point = [-.73,.17,.13];
const leftHilum: Point = [.83,.43,.015];
const lobar: Point = [-.94,-.06,.18];
const outflow: Point = [.185,-.22,.36];
const trunkPath: Point[] = [outflow,trunk,root];
const rightPath: Point[] = [root,[.02,.30,-.03],[-.32,.25,-.06],hilum,lobar,target];
const clotRoute = new CatmullRomCurve3([rv,[.025,-.45,.43],...trunkPath,...rightPath.slice(1)].map(p=>new Vector3(...p)));
const heart = buildHeartBase(true);

// Pulmonary surfaces taper at the apex and flatten at the diaphragmatic base.
function pleura(t: number, theta: number, side: number): Point {
  const y = -1.32+2.84*t;
  const width=.65*(.92+.18*Math.sin(Math.PI*t)-.58*t*t)*Math.min(1,Math.sqrt((1-t)*9));
  const depth=.59*(.97-.30*t)*Math.min(1,Math.sqrt((1-t)*9));
  const medial=Math.max(0,-Math.cos(theta));
  const notch=(side===1?.22:.055)*medial**2*Math.exp(-((t-.35)**2)/.055);
  return [side*(1.04-.30*t+width*Math.cos(theta)+notch),
    y+.17*(1-t)**8*(1-Math.abs(Math.cos(theta))),-.19+depth*Math.sin(theta)];
}
function lung(side:number){
  const pos:number[]=[], idx:number[]=[];
  for(let j=0;j<=38;j++)for(let i=0;i<=56;i++){
    pos.push(...pleura(j/38,2*Math.PI*i/56,side));
    if(j&&i){const a=j*57+i;idx.push(a-58,a-1,a,a-58,a,a-57)}
  }
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
const lungs=[lung(-1),lung(1)];
type Vessel={geo:BufferGeometry;kind:'bronchus'|'artery'|'fissure';name:string};
const tubes:Vessel[]=[];
function tube(name:string,kind:Vessel['kind'],p:Point[],a:number,b:number){
  tubes.push({name,kind,geo:makeVessel(p,[a,b],Math.max(20,p.length*9),16,true)});
}
tube('Truncus pulmonalis','artery',trunkPath,.132,.121);
tube('Arteria pulmonalis dextra','artery',rightPath,.12,.062);
tube('Ramus segmentalis','artery',[target,[-1.23,-.52,.19],[-1.30,-.84,.07]],.061,.025);
tube('Ramus subsegmentalis','artery',[target,[-1.37,-.40,.18],[-1.51,-.60,.10]],.046,.018);
tube('Ramus adiacens','artery',[lobar,[-.92,-.32,.08],[-1.03,-.70,.03],[-1.05,-1.08,-.04]],.068,.025);
tube('Arteria pulmonalis sinistra','artery',[root,[.58,.43,.01],leftHilum,[1.14,-.10,.04],[1.34,-.79,.02]],.111,.04);
tube('Trachea','bronchus',[[0,1.8,-.24],[.01,1.15,-.24],[0,.61,-.23]],.142,.133);
for(const s of [-1,1]){
  const h:Point=[s*.77,.29,-.14];
  tube('Bronchus principalis '+s,'bronchus',[[0,.61,-.23],[s*.34,.40,-.24],h],.102,.079);
  tube('Bronchus lobaris inferior '+s,'bronchus',[h,[s*.93,-.03,-.01],[s*1.08,-.31,.075],[s*1.18,-.77,.09]],.078,.035);
  for(let j=0;j<5;j++){
    const y=.92-j*.34;
    tube('Bronchus segmentalis '+s+' '+j,'bronchus',[h,[s*.99,.24+(y-.24)*.56,-.18],[s*(1.19+.055*j),y,-.14]],.049,.017);
    tube('Ramus arteriosus '+s+' '+j,'artery',[s<0?hilum:leftHilum,[s*.98,.20+(y-.20)*.55,.035],[s*(1.20+.055*j),y-.08,.01]],.042,.014);
  }
  // Follow the lateral surface down towards the anterior base. The right
  // horizontal fissure starts on this line and continues towards the hilum.
  const oblique = Array.from({length:27},(_,i)=>{
    const a=(i-10)*Math.PI/30;
    // Posterior to the midaxillary junction the major fissure ascends.
    // On the anterior surface it ends inferiorly near the diaphragm.
    const level=i<10 ? .56-.27*Math.sin(a) : .56-.475*Math.sin(a*.83);
    return pleura(level,a,s);
  });
  tube('Fissura obliqua '+s,'fissure',oblique,.009,.009);
  if(s<0) tube('Fissura horizontalis','fissure',Array.from({length:21},(_,i)=>
    i===0 ? oblique[10] : pleura(.56+.018*Math.sin(Math.PI*i/20),Math.PI*i/20,s)),.009,.009);
}
const rings=Array.from({length:9},(_,i)=>.72+i*.12);
const plane=makeVessel([[-.27,-.20,0],[.27,-.20,0],[.27,.20,0],[-.27,.20,0],[-.27,-.20,0]], [.006,.006],60,6,false);

export function Thorax({diseased,phase}:{diseased:boolean;phase:number}){
  const travel=MathUtils.smoothstep(phase,.035,.40);
  const particle=clotRoute.getPointAt(travel);
  const alignment=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),clotRoute.getTangentAt(travel));
  return <group name="thorax">
    {lungs.map((g,i)=><mesh key={i} geometry={g} name={i?'Pulmo sinister':'Pulmo dexter'} renderOrder={4}>
      <meshStandardMaterial color="#76bab4" roughness={.49} transparent opacity={.16} depthWrite={false} side={DoubleSide}/>
    </mesh>)}
    <group position={[.18,-.49,.1]} scale={.76} name="Cor">
      {heart.map(({geometry},i)=>i!==8&&i!==9&&<mesh key={i} geometry={geometry} renderOrder={2}>
        <meshStandardMaterial color={i<5?'#aa879f':'#9788ac'} transparent opacity={i===0?.40:.63} roughness={.67} depthWrite={false} side={DoubleSide}/>
      </mesh>)}
    </group>
    {tubes.map(({geo,name,kind})=><mesh key={name} name={name} geometry={geo}>
      <meshStandardMaterial color={kind==='artery'?'#598cca':kind==='bronchus'?'#96dbc3':'#507c82'} transparent={kind==='artery'} opacity={kind==='artery'?.42:1} depthWrite={kind!=='artery'} roughness={.49} side={DoubleSide}/>
    </mesh>)}
    {rings.map(y=><mesh key={y} position={[0,y,-.24]} rotation={[Math.PI/2,0,Math.PI/2-5.35/2]}><torusGeometry args={[.142,.012,8,30,5.35]}/><meshStandardMaterial color="#7da99a"/></mesh>)}
    {diseased&&<mesh position={particle} scale={[.054,.086,.053]} quaternion={alignment} name="Embolus"><icosahedronGeometry args={[1,1]}/><meshStandardMaterial color="#af4357" roughness={.87}/></mesh>}
    {phase>=.25&&<group position={target} name="planum-sectionis"><mesh position={[0,0,.085]} geometry={plane}><meshBasicMaterial color="#c6eadc" transparent opacity={.76}/></mesh><mesh position={[0,0,.085]}><planeGeometry args={[.54,.40]}/><meshBasicMaterial color="#99cfce" transparent opacity={.08} side={DoubleSide} depthWrite={false}/></mesh></group>}
    <object3D name="rv" position={rv}/><object3D name="trunk" position={trunk}/>
  </group>;
}
