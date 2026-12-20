import { useEffect, useMemo } from 'react';
import { CatmullRomCurve3, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Path, Quaternion, Shape, SphereGeometry, Vector3, type MeshStandardMaterial } from 'three';
import type { ModelProps } from './Model';

type XY = [number,number];
type XYZ = [number,number,number];
const wrap = (t:number) => t-Math.floor(t);
const loop = (points:XYZ[]) => new CatmullRomCurve3(points.map(p=>new Vector3(...p)));
const arrow = new ConeGeometry(.061,.15,12);
const tail = new CylinderGeometry(.018,.011,.13,10);
const sphere = new SphereGeometry(1,20,14);
const up = new Vector3(0,1,0);
const plate = (s:Shape,depth=.24,bevel=.019) => new ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:36});
function outline(start:XY,segments:number[][]){
  const s=new Shape();s.moveTo(...start);
  for(const v of segments){
    if(v.length===2)s.lineTo(v[0],v[1]);else s.bezierCurveTo(v[0],v[1],v[2],v[3],v[4],v[5]);
  }
  s.closePath();return s;
}
function colors(m:boolean){return m?
  {skin:'#939393',bone:'#e4e4e4',lining:'#8d8d8d',border:'#575757',vessel:'#787878',fluid:'#e0e0e0',air:'#f6f6f6',wall:'#666666'}:
  {skin:'#8e92aa',bone:'#edddbd',lining:'#bb8199',border:'#74556b',vessel:'#8e688a',fluid:'#edc576',air:'#b0f2df',wall:'#697e90'};}
type Palette=ReturnType<typeof colors>;

// Superior face block with a patent naris at the left and a descending posterior
// wall on the right. The intervening silhouette is empty geometry (nasal lumen).
const roof=plate(outline([-1.13,1.70],[
  [-.38,1.93,.80,1.76,1.57,1.22],[1.87,.89,1.90,.24,1.76,-1.42],
  [1.53,-1.43],[1.60,-.75,1.65,-.16,1.48,.23],[1.39,.57,1.02,.65,.72,.68],
  [.27,.85,-.21,1.03,-.65,.90],[-1.08,.79,-1.18,.47,-1.37,.22],
  [-1.46,.09,-1.54,-.02,-1.70,-.08],[-1.87,-.13,-2.02,-.05,-2.03,.03],
  [-2.05,.14,-1.96,.21,-1.86,.26],[-1.64,.42,-1.46,.95,-1.35,1.09],
  [-1.28,1.20,-1.32,1.36,-1.34,1.53],[-1.31,1.67,-1.21,1.71,-1.13,1.70],
]),.38);
const mouth=plate(outline([-1.64,-.17],[
  [-1.51,-.12,-1.45,-.23,-1.31,-.27],[-.92,-.43,.18,-.45,.66,-.45],
  [.98,-.44,1.10,-.69,1.18,-.89],[1.22,-1.03,1.11,-1.05,1.02,-.93],
  [.84,-.72,.69,-.66,.52,-.68],[.02,-.70,-.73,-.70,-1.25,-.61],
  [-1.37,-.59,-1.46,-.66,-1.54,-.66],[-1.72,-.65,-1.76,-.55,-1.64,-.48],
  [-1.51,-.42,-1.50,-.32,-1.64,-.17],
]),.36);
const lowerLip=plate(outline([-1.52,-.74],[
  [-1.30,-.72,-1.18,-.82,-1.02,-.83],[-.62,-.91,-.24,-.75,.11,-.78],
  [.62,-.78,.92,-1.10,1,-1.45],[.41,-1.64,-.83,-1.49,-1.17,-1.42],
  [-1.48,-1.35,-1.48,-1.17,-1.46,-1.04],[-1.47,-.92,-1.71,-.90,-1.68,-.81],[-1.66,-.76,-1.60,-.75,-1.52,-.74],
]),.30);
const palate=plate(outline([-1.40,-.42],[
  [-.88,-.49,.20,-.51,.67,-.51],[.80,-.52,.84,-.59,.82,-.61],
  [.18,-.58,-.80,-.55,-1.32,-.49],[-1.41,-.47],
]),.04);
const roofBone=plate(outline([-1.75,.29],[
  [-1.42,.77,-1.27,1.14,-.94,1.25],[-.37,1.38,.28,1.17,.94,.88],
  [.34,1.05,-.32,1.22,-.87,1.16],[-1.23,1.04,-1.47,.51,-1.75,.29],
]),.04);
const inferiorSag:XYZ[]=[[-1.37,-.01,0],[-1.04,.02,0],[-.48,.035,0],[.03,.04,0],[.47,.055,0],[.79,.16,0]];
const middleSag:XYZ[]=[[-.99,.39,0],[-.74,.47,0],[-.27,.50,0],[.12,.48,0],[.52,.45,0]];
const inferiorCor:XYZ[]=[[1.43,-.11,0],[1.09,-.08,0],[.91,-.12,0],[.73,-.26,0],[.60,-.42,0],[.65,-.55,0],[.79,-.55,0]];
const middleCor:XYZ[]=[[1.04,.69,0],[.79,.61,0],[.69,.45,0],[.60,.31,0],[.64,.23,0],[.75,.24,0]];
const upperCor:XYZ[]=[[.64,1.12,0],[.49,1.04,0],[.46,.94,0],[.41,.85,0],[.47,.80,0]];
// Local-coordinate texture delineates the soft cut surface even without colour.
const mucosalTexture:MeshStandardMaterial['onBeforeCompile']=(shader)=>{
  shader.vertexShader='varying vec2 tissueXY;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n tissueXY=position.xy;');
  shader.fragmentShader='varying vec2 tissueXY;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=tissueXY;
    float lobule=.5+.5*sin(47.*p.x+3.1*cos(23.*p.y))*sin(39.*p.y-2.*cos(13.*p.x));
    float fibres=.5+.5*sin(89.*p.y+4.*sin(19.*p.x)+1.7*sin(37.*p.x+5.*p.y));
    diffuseColor.rgb*=.88+.09*lobule+.05*fibres;
  `);
};
function ribbon(path:CatmullRomCurve3,thickness:number,depth:number){
  // Offset contours and round both ends; small change in radius keeps the scroll
  // attached to the wall while the mucosal mantle occupies the open meatus.
  const offsets=(t:number)=>{
    const p=path.getPointAt(t),d=path.getTangentAt(t);
    const r=thickness*(.76+.24*Math.sin(t*Math.PI));
    return {p,n:new Vector3(-d.y,d.x,0),d,r};
  };
  const outline:Vector3[]=[];
  for(let i=0;i<=44;i++){const {p,n,r}=offsets(i/44);outline.push(p.addScaledVector(n,r));}
  const finish=offsets(1);
  for(let i=1;i<=10;i++){const a=i*Math.PI/10;outline.push(finish.p.clone().addScaledVector(finish.n,finish.r*Math.cos(a)).addScaledVector(finish.d,finish.r*Math.sin(a)));}
  for(let i=43;i>=0;i--){const {p,n,r}=offsets(i/44);outline.push(p.addScaledVector(n,-r));}
  const start=offsets(0);
  for(let i=1;i<=10;i++){const a=i*Math.PI/10;outline.push(start.p.clone().addScaledVector(start.n,-start.r*Math.cos(a)).addScaledVector(start.d,-start.r*Math.sin(a)));}
  const shape=new Shape();outline.forEach((p,i)=>i?shape.lineTo(p.x,p.y):shape.moveTo(p.x,p.y));shape.closePath();
  return plate(shape,depth,.009);
}
function Lamina({points,edema,base,bone,z,p}:{points:XYZ[];edema:number;base:number;bone:number;z:number;p:Palette}){
  const route=useMemo(()=>loop(points),[points]);
  const core=useMemo(()=>ribbon(route,bone,.018),[route,bone]);
  const envelope=useMemo(()=>ribbon(route,base+edema,.24),[route,base,edema]);
  useEffect(()=>()=>core.dispose(),[core]);useEffect(()=>()=>envelope.dispose(),[envelope]);
  return <group position={[0,0,z]}>
    <mesh geometry={envelope} position={[0,0,-.245]}><meshStandardMaterial color={p.lining} roughness={.52} side={DoubleSide} onBeforeCompile={mucosalTexture}/></mesh>
    <mesh geometry={core} position={[0,0,.006]}><meshStandardMaterial color={p.bone} roughness={.79}/></mesh>
  </group>;
}
function AirMarkers({path,breath,count,p}:{path:CatmullRomCurve3;breath:number;count:number;p:Palette}){
  const t=wrap(breath),sign=t<.5?1:-1;
  const drift=(1-Math.cos(t*2*Math.PI))*.50;
  return <>{Array.from({length:count},(_,i)=>{
    const at=wrap(i/count+drift+.015);
    const q=new Quaternion().setFromUnitVectors(up,path.getTangentAt(at).multiplyScalar(sign));
    return <group key={i} position={path.getPointAt(at)} quaternion={q}>
      <mesh geometry={arrow}><meshBasicMaterial color={p.air}/></mesh>
      <mesh geometry={tail} position={[0,-.10,0]}><meshBasicMaterial color={p.air}/></mesh>
    </group>;
  })}</>;
}
const sagittalFlow=(s:number)=>loop([[-2.03,-.15,.31],[-1.69,-.13,.31],[-1.42,.12+s*.12,.31],[-.99,.24+s*.064,.31],[-.45,.245+s*.065,.31],[.21,.24+s*.07,.31],[.70,.32+s*.045,.31],[1.13,.29,.31],[1.36,.05,.31],[1.39,-.68,.31]]);
function cast(geometry:ExtrudeGeometry,color:string,z:number,opacity=1){
  return <mesh geometry={geometry} position={[0,0,z]}><meshStandardMaterial color={color} roughness={.66} transparent={opacity<1} opacity={opacity} side={DoubleSide} depthWrite={opacity===1}/></mesh>;
}
export function Sagittal({swelling,breath,clearance,opacity,monochrome,particles}:ModelProps){
  const s=swelling,p=colors(monochrome);
  const airflow=useMemo(()=>sagittalFlow(s),[s]);
  const coating=useMemo(()=>loop([[-1.39,.06+s*.12,.27],[-1.05,.147+s*.15,.27],[-.47,.17+s*.16,.27],[.1,.175+s*.155,.27],[.48,.18+s*.14,.27],[.79,.241+s*.12,.27],[.89,.20+s*.12,.27]]),[s]);
  return <group name="nasal-cavity-to-nasopharynx">
    {cast(roof,p.skin,-.37,.32+.58*opacity)}{cast(mouth,p.wall,-.34,.57+.35*opacity)}
    {cast(lowerLip,p.skin,-.34,.17+.37*opacity)}{cast(palate,p.bone,.035)}{cast(roofBone,p.bone,.035)}
    <Lamina points={middleSag} base={.088} edema={s*.038} bone={.026} z={.11} p={p}/>
    <Lamina points={inferiorSag} base={.121} edema={s*.145} bone={.041} z={.21} p={p}/>
    {Array.from({length:Math.round(3+s*6)},(_,i)=>{
      const v=coating.getPointAt(wrap(clearance+i/(3+Math.round(s*6))));
      return <mesh geometry={sphere} key={i} position={v} scale={[.068+s*.039,.021+s*.022,.027]}><meshStandardMaterial color={p.fluid} roughness={.18}/></mesh>;
    })}
    {s>.28&&<mesh geometry={sphere} position={[-1.77,-.108-s*.038,.18]} scale={[.036+s*.028,.024+s*.094,.047]}><meshStandardMaterial color={p.fluid} roughness={.14}/></mesh>}
    {particles&&<AirMarkers path={airflow} breath={breath} count={Math.round(7-3*s)} p={p}/>}
  </group>;
}
const slice=(()=>{
  const s=outline([0,1.72],[[.49,1.73,1.02,1.40,1.29,.90],[1.54,.45,1.75,-.51,1.64,-.91],[1.58,-1.15,1.26,-1.24,.91,-1.24],[-.90,-1.24],[-1.31,-1.24,-1.59,-1.15,-1.66,-.90],[-1.76,-.46,-1.48,.59,-1.27,.92],[-1.01,1.39,-.56,1.72,0,1.72]]);
  for(const sign of [-1,1]){
    const h=new Path();h.moveTo(sign*.12,1.28);h.bezierCurveTo(sign*.45,1.38,sign*.77,1.03,sign*.91,.77);
    h.bezierCurveTo(sign*1.06,.46,sign*1.54,-.31,sign*1.39,-.80);h.bezierCurveTo(sign*1.29,-1.03,sign*.33,-1.03,sign*.127,-.90);
    h.bezierCurveTo(sign*.074,-.40,sign*.13,.72,sign*.12,1.28);s.holes.push(h);
  }
  return plate(s,.49);
})();
const corSepta=plate(outline([-.024,1.42],[[.03,1.40],[.047,.65,.004,-.41,.031,-.96],[-.035,-.96],[-.052,-.33,-.015,.67,-.024,1.42]]),.014);
export function Coronal({swelling:s,monochrome,opacity,particles,breath,clearance}:ModelProps){
  const p=colors(monochrome);
  const route=useMemo(()=>loop([[.43-s*.06,-.81,.57],[.35-s*.055,-.60,.28],[.32-s*.065,-.39,.07],[.30-s*.045,-.14,-.46]]),[s]);
  return <group name="paired-inferior-nasal-meatuses">
    {cast(slice,p.wall,-.49,.58+.42*opacity)}{cast(corSepta,p.bone,.029)}
    {[-1,1].map(side=><group key={side} scale={[side,1,1]}>
      <Lamina points={upperCor} base={.055} edema={.017*s} bone={.021} z={.08} p={p}/>
      <Lamina points={middleCor} base={.093} edema={.065*s} bone={.032} z={.11} p={p}/>
      <Lamina points={inferiorCor} base={.117} edema={.214*s} bone={.038} z={.17} p={p}/>
      {[[1.14,-.025],[.95,-.17],[.67,-.47]].map(([x,y],i)=>
        <mesh key={x} geometry={sphere} position={[x,y+[.071,-.085,.067][i]*s,.184]} scale={[.026+.032*s,.010+.019*s,.008]} rotation={[0,0,[.14,-.32,.82][i]]}>
          <meshStandardMaterial color={p.vessel} roughness={.69}/>
        </mesh>)}
      {Array.from({length:Math.round(2+3*s)},(_,i)=>{
        const t=.10+i*.15, dx=.83+t*.59, y=-.935+.044*Math.cos(t*4);
        return <mesh key={i} geometry={sphere} position={[dx,y+.02*s,.16+.034*Math.sin(clearance*2*Math.PI+i)]} scale={[.052+s*.021,.018+s*.016,.034]}><meshStandardMaterial color={p.fluid} roughness={.2}/></mesh>;
      })}
      {particles&&<AirMarkers path={route} breath={breath} count={s>.6?1:2} p={p}/>}
    </group>)}
  </group>;
}
