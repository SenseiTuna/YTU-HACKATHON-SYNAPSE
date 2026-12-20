import { BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, Shape, Vector3 } from 'three';

type Point = [number,number,number];
type XY = [number,number];

function curve(points:XY[], z=0) {
  return new CatmullRomCurve3(points.map(([x,y])=>new Vector3(x,y,z)));
}
const stops = {
  knee:[-.31,-1.15], groin:[-.22,-.48], pelvis:[-.09,-.27],
  cava:[-.09,.34], atrium:[-.09,.57], inlet:[-.08,.46],
  ventricle:[.055,.32], outlet:[.018,.57], trunk:[.04,.73],
  bifurcation:[.12,.81], lung:[.33,.81], lodged:[.365,.918],
} satisfies Record<string,XY>;
const s=stops;
// Follow the same intrapulmonary branch for both the open vessel and the embolus.
const upperBranch:XY[]=[s.lung,[.349,.848],[.359,.885],s.lodged];
const sections = [
  {a:1.20,b:3.15,path:curve([s.knee,[-.28,-.87],[-.25,-.66],s.groin])},
  {a:3.15,b:4.30,path:curve([s.groin,[-.20,-.40],[-.15,-.33],s.pelvis])},
  {a:4.30,b:5.85,path:curve([s.pelvis,[-.075,-.11],[-.085,.16],s.cava])},
  {a:5.85,b:6.45,path:curve([s.cava,[-.11,.45],[-.125,.53],s.atrium])},
  {a:6.75,b:7.3,path:curve([s.atrium,[-.068,.55],s.inlet])},
  {a:7.3,b:7.85,path:curve([s.inlet,[-.057,.394],[-.01,.34],s.ventricle])},
  {a:7.85,b:8.55,path:curve([s.ventricle,[.058,.408],[.029,.495],s.outlet])},
  {a:8.85,b:9.6,path:curve([s.outlet,[.012,.646],s.trunk,s.bifurcation])},
  {a:9.6,b:10.3,path:curve([s.bifurcation,[.19,.833],[.26,.817],s.lung])},
  {a:10.3,b:11.45,path:curve(upperBranch)},
];
export const routeStops=[
  {time:0,label:'Diz arkası'}, {time:6.45,label:'Sağ kulakçığa giriş'},
  {time:8.55,label:'Sağ karıncıktan çıkış'}, {time:11.45,label:'Akciğer dalında duruş'},
];
export const routeAnchors = [
  {id:'poplitea',label:'Vena poplitea (diz arkası toplardamarı)',position:[...s.knee,.09] as Point},
  {id:'cava',label:'Vena cava inferior (alt ana toplardamar)',position:[-.085,.16,.08] as Point},
  {id:'atrium',label:'Atrium dextrum (sağ kulakçık)',position:[...s.atrium,.09] as Point},
  {id:'ventricle',label:'Ventriculus dexter (sağ karıncık)',position:[...s.ventricle,.09] as Point},
  {id:'trunk',label:'Truncus pulmonalis (akciğer atardamarı ana gövdesi)',position:[...s.trunk,.09] as Point},
];
const ease=(x:number)=>{const p=Math.max(0,Math.min(1,x));return p*p*(3-2*p);};
function camera(time:number){
  const t=ease((time-3.50)/2.45);
  return {scale:1.02+2.28*t, x:.07*t, y:.64*t};
}
export function routeProject(point:Point,time:number):Point {
  const c=camera(time);
  return [(point[0]-c.x)*c.scale,(point[1]-c.y)*c.scale,point[2]*c.scale];
}
function fragment(time:number) {
  let last=sections[0].path.getPoint(0);
  for(const segment of sections){
    if(time<segment.a) break;
    last=segment.path.getPointAt(Math.min(1,(time-segment.a)/(segment.b-segment.a)));
  }
  return last;
}
function shape(points:XY[]) {
  const line=new CatmullRomCurve3(points.map(([x,y])=>new Vector3(x,y,0)),true);
  const path=new Shape();line.getPoints(90).forEach((p,i)=>i===0?path.moveTo(p.x,p.y):path.lineTo(p.x,p.y));
  path.closePath();return path;
}
const outline=shape([
  [-.13,1.63],[.13,1.63],[.18,1.48],[.13,1.34],[.085,1.29],[.12,1.22],[.42,1.14],[.52,.95],[.62,.55],[.76,.06],[.69,.015],[.48,.43],[.38,.72],[.33,.40],[.30,.12],[.38,-.24],[.395,-.53],[.385,-.80],[.385,-1.09],[.39,-1.32],[.34,-1.59],[.23,-1.59],[.22,-1.37],[.238,-1.10],[.165,-.84],[.083,-.51],[0,-.37],
  [-.083,-.51],[-.165,-.84],[-.238,-1.10],[-.22,-1.37],[-.23,-1.59],[-.34,-1.59],[-.39,-1.32],[-.385,-1.09],[-.385,-.80],[-.395,-.53],[-.38,-.24],[-.30,.12],[-.33,.40],[-.38,.72],[-.48,.43],[-.69,.015],[-.76,.06],[-.62,.55],[-.52,.95],[-.42,1.14],[-.12,1.22],[-.085,1.29],[-.13,1.34],[-.18,1.48]
]);
const lungs=[-1,1].map(d=>shape([[.095,1.10],[.205,1.08],[.32,.95],[.385,.74],[.395,.49],[.30,.465],[.17,.48],[.115,.57],[.13,.71],[.073,.79],[.067,.98]].map(([x,y])=>[x*d*1.30,y] as XY)));
const heart=shape([[-.182,.65],[-.11,.70],[-.034,.67],[.045,.694],[.135,.67],[.204,.61],[.24,.49],[.23,.355],[.186,.216],[.131,.186],[-.015,.267],[-.141,.343],[-.197,.46]]);
const atrium=shape([[-.158,.631],[-.084,.65],[-.049,.60],[-.046,.526],[-.081,.461],[-.136,.462],[-.173,.504],[-.17,.58]]);
const ventricle=shape([[-.148,.435],[-.077,.452],[-.026,.462],[.005,.568],[.037,.585],[.063,.47],[.095,.35],[.121,.269],[.065,.273],[-.058,.326],[-.128,.379]]);
const leftAtrium=shape([[.073,.626],[.119,.644],[.166,.61],[.164,.547],[.097,.527],[.069,.549]]);
const leftVentricle=shape([[.101,.5],[.16,.52],[.198,.484],[.194,.381],[.159,.271],[.135,.306],[.116,.397]]);
function Plate({form,z,color,name}:{form:Shape;z:number;color:string;name:string}){
  return <mesh position-z={z} name={name}><shapeGeometry args={[form,28]}/><meshBasicMaterial color={color} side={DoubleSide}/></mesh>;
}
// A concave longitudinal half-tube keeps the lumen and its contents exposed.
function channel(path:CatmullRomCurve3,from:number,to=from){
  const verts:number[]=[],idx:number[]=[];
  for(let i=0;i<=48;i++){
    const u=i/48,p=path.getPointAt(u),v=path.getTangentAt(u),r=from+(to-from)*u;
    for(let j=0;j<=12;j++){
      const a=j*Math.PI/12;
      verts.push(p.x-v.y*r*Math.cos(a),p.y+v.x*r*Math.cos(a),p.z-r*Math.sin(a));
      const k=i*13+j;if(i<48&&j<12)idx.push(k,k+13,k+1,k+1,k+13,k+14);
    }
  }
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
const channels:{g:BufferGeometry;name:string;color:string}[]=[];
function vessel(name:string,points:XY[],r:number,end=r,z=.025,color='#42809a'){
  channels.push({name,color,g:channel(curve(points,z),r,end)});
}
vessel('vena-poplitea-et-femoralis',[[-.31,-1.44],s.knee,[-.28,-.87],[-.25,-.66],s.groin],.037,.051);
vessel('vena-iliaca',[s.groin,[-.20,-.40],[-.15,-.33],s.pelvis],.051,.057);
vessel('vena-cava-inferior',[s.pelvis,[-.075,-.11],[-.085,.16],s.cava,[-.111,.463]],.057,.061);
vessel('vena-iliaca-sinistra',[[.25,-.51],[.193,-.41],[.063,-.316],s.pelvis],.036,.047,-.12);
vessel('vena-cava-superior',[[-.13,.838],[-.13,.746],[-.13,.637]],.044,.044,-.1);
vessel('truncus-pulmonalis',[s.outlet,[.012,.646],s.trunk,s.bifurcation],.055,.053,.065,'#61aeb3');
for(const d of [-1,1]){
  const adjust=(p:XY):XY=>d===1?p:[.12-(p[0]-.12)*1.69,p[1]-.035*Math.min(1,(p[0]-.12)/.12)];
  const add=(name:string,ps:XY[],a:number,b:number)=>vessel(name,ps.map(adjust),a,b,-.015,'#529fa6');
  add('arteria-pulmonalis-'+d,[s.bifurcation,[.19,.833],[.26,.817],s.lung],.052,.036);
  add('ramus-superior-'+d,[...upperBranch,[.367,.955]],.036,.012);
  add('ramus-inferior-'+d,[[.265,.817],[.30,.739],[.346,.652],[.382,.581]],.027,.009);
  add('ramus-lateralis-'+d,[[.30,.739],[.378,.734],[.445,.702]],.015,.006);
  add('ramus-apicalis-'+d,[upperBranch[1],[.318,.928],[.272,1.002]],.020,.007);
}
const colors=['#15505b','#1d414d'];
export function Route({time}:{time:number}){
  const c=camera(time),p=fragment(time);
  return <group scale={c.scale} position={[-c.x*c.scale,-c.y*c.scale,0]}>
    <Plate form={outline} z={-.27} color="#22383e" name="corpus"/>
    {lungs.map((l,i)=><Plate key={i} form={l} z={-.20} color={colors[i]} name={i?'pulmo-sinister':'pulmo-dexter'}/>)}
    <Plate form={heart} z={-.10} color="#ac849f" name="cor"/>
    <Plate form={atrium} z={-.06} color="#264956" name="atrium-dextrum"/>
    <Plate form={ventricle} z={-.06} color="#234451" name="ventriculus-dexter"/>
    <Plate form={leftAtrium} z={-.06} color="#574862" name="atrium-sinistrum"/>
    <Plate form={leftVentricle} z={-.06} color="#51435a" name="ventriculus-sinister"/>
    {channels.map(({g,name,color})=><mesh key={name} geometry={g} name={name}><meshStandardMaterial color={color} roughness={.60} side={DoubleSide}/></mesh>)}
    <mesh name="thrombus-residuus" position={[-.335,-1.177,.045]} scale={[.026,.092,.022]}><icosahedronGeometry args={[1,1]}/><meshStandardMaterial color="#9b507d"/></mesh>
    <mesh name="embolus" position={[p.x,p.y,.092]} rotation-z={.45+Math.min(11.45,time)*.41} scale={[.025,.039,.024]}>
      <icosahedronGeometry args={[1,1]}/><meshStandardMaterial color="#f4a9c0" emissive="#b74385" emissiveIntensity={.6} flatShading/>
    </mesh>
  </group>;
}
