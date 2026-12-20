import { useMemo } from 'react';
import { Color, Shape, Vector3, type CatmullRomCurve3 } from 'three';
import { ease, curve, surface, tau, Tissue, Tube, type Point } from './geometry';
import { stretchAt, sensoryContact } from './ColonSection';

const cortexColor=new Color('#847c9b'), grooveColor=new Color('#4a506b');
const brainCenter:Point=[.38,.95,-.065];
function sulcus(u:number,v:number) {
  const longitude=(u-.5)*Math.PI, latitude=(v-.5)*Math.PI;
  const field=longitude*9.4+2.3*Math.sin(latitude*5.1+Math.sin(2.7*longitude))
    +.72*Math.cos(3.6*longitude-2.3*latitude);
  return Math.exp(-((Math.cos(field)-.11)**2)/.068);
}
function cortexPoint(side:number,u:number,v:number): Point {
  // Each hemisphere is half of one shared ellipsoid. The opposed medial
  // faces leave only the longitudinal fissure instead of two separate lobes.
  const a=(u-.5)*Math.PI, latitude=(v-.5)*Math.PI;
  const c=Math.cos(latitude), h=Math.sin(latitude), g=sulcus(u,v);
  const relief=(1-.052*g);
  const breadth=.335*(1+.078*h-.057*Math.max(0,-h));
  const lateral=c*Math.cos(a);
  const sylvian=.014*Math.exp(-((h+.29-.14*lateral)**2)/.019)*lateral;
  return [brainCenter[0]+side*(.004+(breadth*relief-sylvian)*lateral),
    brainCenter[1]+.219*h*relief-.021*lateral*Math.max(0,-h),
    brainCenter[2]+.211*c*Math.sin(a)*relief+.022*h];
}
const stemPath=curve([[.40,.29,-.13],[.413,.49,-.11],[.403,.61,-.088],[.387,.704,-.062],[.381,.80,-.075],[.38,.87,-.076]]);
const cord:Point[]=[[.40,-.79,-.14],[.416,-.56,-.12],[.415,-.30,-.12],[.404,.07,-.13],[.405,.36,-.13]];
function CentralNervousSystem() {
  const hemispheres=useMemo(()=>[-1,1].map(side=>surface(88,52,(u,v)=>cortexPoint(side,u,v),
    (u,v)=>cortexColor.clone().lerp(grooveColor,.64*sulcus(u,v)))),[]);
  const stem=useMemo(()=>surface(40,28,(u,v)=>{
    const p=stemPath.getPointAt(v);
    const radius=.046+.064*Math.exp(-((v-.64)**2)/.031)+.021*ease((v-.22)/.4);
    return [p.x+radius*Math.cos(u*tau),p.y,p.z+radius*.84*Math.sin(u*tau)];
  },()=>new Color('#7c8799')),[]);
  const cerebellum=useMemo(()=>surface(54,28,(u,v)=>{
    const a=u*tau,b=(v-.5)*Math.PI,c=Math.cos(b);
    const ridge=1+.035*Math.cos(b*29);
    return [.38+.188*ridge*c*Math.cos(a),.793+.085*Math.sin(b),-.121+.124*ridge*c*Math.sin(a)];
  },(_u,v)=>new Color('#766c86').multiplyScalar(.85+.13*Math.sin(v*58)**2)),[]);
  return <group name="conceptual-central-relay">
    <Tube path={cord} radius={.050} color="#708395" segments={28}/>
    <Tissue geometry={cerebellum}/>
    <Tissue geometry={stem}/>
    {hemispheres.map((g,i)=><Tissue key={i} geometry={g}/>)}
  </group>;
}

// Dorsal surface up. This transverse slice enlarges the entry level of the
// same cord. The slender dorsal horns receive the central afferent branches.
const horn:Point=[.376,-.286,.116];
const ganglion:Point=[.085,-.245,.073];
const junction:Point=[.088,-.232,.145];
const relay:Point=[.445,.827,.142];
const nucleus:Point=[.084,-.286,.147];
const cutCenter:Point=[.475,-.370,-.013];
const ivory='#dbc2b2';
const grayMatter=new Shape();
grayMatter.moveTo(0,.018);
for(const sign of [1,-1]){
  if(sign===-1)grayMatter.moveTo(0,.018);
  grayMatter.bezierCurveTo(.068*sign,.013,.067*sign,.100,.142*sign,.132);
  grayMatter.bezierCurveTo(.143*sign,.09,.084*sign,.05,.089*sign,.003);
  grayMatter.bezierCurveTo(.112*sign,-.032,.178*sign,-.103,.105*sign,-.125);
  grayMatter.bezierCurveTo(.045*sign,-.129,.052*sign,-.023,0,-.018);
  grayMatter.lineTo(0,.018);
}
const graySettings={depth:.009,bevelSize:.004,bevelThickness:.004,bevelSegments:2};
function Cell({at,size,color}:{at:Point;size:Point;color:string}){
  return <mesh position={at} scale={size}><sphereGeometry args={[1,20,14]}/>
    <meshStandardMaterial color={color} roughness={.55}/></mesh>;
}
const roots=Array.from({length:4},(_,i)=>{
  const y=(i-1.5)*.012;
  return {dorsal:[[.156,-.234+y,.083],[.213,-.188+y,.097],[.267,-.181+1.7*y,.096],
      [.319+1.6*y,-.222-1.2*y,.081]] as Point[],
    ventral:[[-.018,-.246,.097],[.017,-.340+y,.048],[.086,-.401+y,.019],[.194,-.489+y,.030],
      [.305+1.6*y,-.499-1.2*y,.042]] as Point[]};
});
function SpinalSlice(){
  const section=useMemo(()=>surface(96,13,(u,v)=>{
    const a=tau*u;
    const cleft=Math.exp(-((Math.cos(a)/.103)**2))*(Math.sin(a)<0?.072:.014);
    return [.475+.24*v*Math.cos(a),-.37+(.219-cleft)*v*Math.sin(a),.063-.064*v**16];
  },(u,v)=>new Color('#c1a9ac').multiplyScalar(.92+.056*Math.cos(80*u+v*4))),[]);
  return <group name="spinal-cord:transverse-dorsal-up">
    {roots.map(({dorsal,ventral},i)=><group key={i}>
      <Tube path={ventral} radius={.006} color="#aa9499" segments={18}/>
      <Tube path={dorsal} radius={.007} color={ivory} segments={18}/>
    </group>)}
    <Cell at={cutCenter} size={[.231,.209,.067]} color="#907d91"/>
    <Tissue geometry={section}/>
    <mesh position={[.475,-.37,.064]}><extrudeGeometry args={[grayMatter,graySettings]}/>
      <meshStandardMaterial color="#80516a" roughness={.8}/></mesh>
    <Cell at={[.475,-.37,.082]} size={[.013,.010,.008]} color="#343450"/>
    <Cell at={horn} size={[.025,.022,.019]} color="#b88573"/>
    <Cell at={[horn[0],horn[1],horn[2]+.016]} size={[.011,.012,.008]} color="#634760"/>
    {[-1,0,1].map((s,i)=><Tube key={i} path={[horn,[.374+s*.016,-.263,.115],[.357+s*.02,-.252,.11]]} radius={.004} color={ivory} segments={8}/>)}
  </group>;
}
function DorsalGanglion(){
  return <group name="ganglion-spinale:pseudounipolar-somata">
    <Cell at={ganglion} size={[.111,.074,.064]} color="#ab7f76"/>
    {Array.from({length:9},(_,i)=>{
      const a=i*tau/9,x=.086+.079*Math.cos(a),y=-.245+.049*Math.sin(a);
      return <group key={i}><Cell at={[x,y,.111]} size={[.021,.020,.015]} color="#d6ac96"/>
        <Cell at={[x,y,.124]} size={[.009,.009,.005]} color="#715574"/></group>;
    })}
    {/* The soma is a side branch of the through-running axon. There is no synapse in the ganglion. */}
    <Tube path={[junction,[.107,-.249,.153],[.091,-.260,.151],nucleus]} radius={.006} color="#f1cd9c"/>
    <Cell at={nucleus} size={[.032,.031,.020]} color="#e7b282"/>
    <Cell at={[.083,-.285,.166]} size={[.014,.014,.006]} color="#70627f"/>
    <group name="anchor:drg" position={nucleus}/>
  </group>;
}

// Intramuscular endings are continuous with a spinal afferent. The local
// myenteric plexus sits alongside it, between circular and longitudinal muscle.
function endings(stretch:number){
  const at=(y:number,d:number)=>sensoryContact(y,d,stretch,.011);
  const plexus=[-.414,-.331,-.249,-.162,-.067,.031,.117,.202,.294].map(y=>at(y,.736));
  const twigs=[-1,1].flatMap(s=>[.154,.235].map((extent,i)=>[
    at(-.04,.57),at(-.04+s*.054,.52+.09*i),at(-.04+s*extent*.73,.46+.18*i),at(-.04+s*extent,.53+.1*i)
  ]));
  const origin=at(-.04,.57);
  const stalk=at(-.04,.974);
  const peripheral=curve([origin,stalk,[stalk[0]+.032,-.294,.047],[-.018,-.246,.097],
    [.025,-.237,.14],junction,[.16,-.219,.127],[.212,-.182,.113],[.269,-.177,.112],
    [.321,-.218,.116],[.355,-.251,.119],[.362,-.272,.118]]);
  return {plexus,twigs,peripheral,origin};
}
const ascending=curve([horn,[.406,-.332,.107],[.431,-.405,.092],[.479,-.421,.101],
  [.560,-.448,.106],[.638,-.465,.092],[.671,-.390,.090],[.643,-.272,.087],
  [.54,-.172,.076],[.445,-.09,-.041],[.442,.18,-.067],[.44,.42,-.061],
  [.435,.613,.015],[.43,.714,.102],relay]);
const fields:Point[]=[[.289,.987,.15],[.462,1.049,.144],[.561,.938,.144]];
const cortical=fields.map((p,i)=>curve([relay,[.439+(i-1)*.057,.882,.162],p]));
function fiber(axis:CatmullRomCurve3){return axis.getPoints(72).map(v=>v.toArray() as Point)}
const ascendingPath=fiber(ascending),corticalPaths=cortical.map(fiber);

function Signal({axis,progress}:{axis:CatmullRomCurve3;progress:number}){
  if(progress<=0||progress>=1)return null;
  const length=axis.getLength();
  return <group name="afferent-activity">
    {[0,1,2,3].map(i=>{
      const f=Math.max(0,progress-i*.019/length);
      const r=.021-.0035*i;
      return <mesh key={i} position={axis.getPointAt(f)}><sphereGeometry args={[r,12,9]}/>
        <meshBasicMaterial color={i?'#c59964':'#ffedbb'}/></mesh>;
    })}
  </group>;
}
export function SensoryRoute({phase,affected}: {phase:number;affected:boolean}) {
  const stretch=stretchAt(phase);
  const field=useMemo(()=>endings(stretch),[stretch]);
  const nerve=useMemo(()=>fiber(field.peripheral),[field]);
  const first=ease((phase-.216)/.207), tract=ease((phase-.429)/.234);
  return <group name="wall-to-central-sensory-path">
    <CentralNervousSystem/>
    <SpinalSlice/>
    <DorsalGanglion/>
    <group name="plexus-entericus">
      <Tube path={field.plexus} radius={.005} color="#86ada3"/>
      {field.plexus.map((p,i)=><Cell key={i} at={p} size={[.011,.016,.011]} color="#99b09e"/>)}
      <group name="anchor:plexus" position={field.plexus[2]}/>
    </group>
    <group name="intramuscular-mechanosensitive-endings">
      {field.twigs.map((path,i)=><group key={i}>
        <Tube path={path} radius={.004} color="#e4bc89" segments={14}/>
        <Cell at={path[3]} size={[.006,.014,.006]} color="#e6c496"/>
      </group>)}
    </group>
    <Tube path={nerve} radius={.012} color="#e5bc95" segments={82}/>
    <Tube path={ascendingPath} radius={.009} color="#c19b88" segments={95}/>
    <group name="anchor:afferent" position={[.254,-.176,.112]}/>
    <Cell at={relay} size={[.042,.025,.026]} color="#b98175"/>
    <Signal axis={field.peripheral} progress={first}/>
    <Signal axis={ascending} progress={tract}/>
    {affected&&<>
      <Signal axis={field.peripheral} progress={ease((phase-.357)/.207)}/>
      <Signal axis={ascending} progress={ease((phase-.57)/.234)}/>
      <Signal axis={field.peripheral} progress={ease((phase-.494)/.207)}/>
      <Signal axis={ascending} progress={ease((phase-.707)/.234)}/>
    </>}
    {corticalPaths.map((path,i)=>{
      const active=i===1||affected;
      const f=active?ease((phase-.668-i*.022)/.091):0;
      const response=active?ease((phase-.70-i*.019)/.095):0;
      return <group key={i}>
        <Tube path={path} radius={.005} color="#b39c99" segments={20}/>
        <Signal axis={cortical[i]} progress={f}/>
        <Cell at={fields[i]} size={[.013+.026*response,.012+.016*response,.010+.008*response]}
          color={response>.1?'#edc18c':'#998396'}/>
      </group>;
    })}
  </group>;
}
