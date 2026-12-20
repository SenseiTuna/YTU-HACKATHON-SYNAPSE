import { useEffect, useMemo } from 'react';
import { BufferGeometry, DoubleSide, Euler, Float32BufferAttribute, Shape, ShapeGeometry, Vector3, type MeshStandardMaterial } from 'three';

type Point = [number, number, number];
export type View = 'coronal' | 'lateral' | 'radiograph';
export interface ModelProps {
  diseased: boolean; degeneration: number; flexion: number; view: View; monochrome: boolean; opacity: number;
  showCartilage?: boolean; showSubchondral?: boolean; showOsteophytes?: boolean;
}
export const cameraTargets: Record<View, Point> = {
  coronal: [-.12,.20,0], lateral: [0,.12,0], radiograph: [0,.15,0],
};
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const medial=-.64, lateral=.64, pivot:Point=[lateral,.59,0];
function lesion(x:number,z:number) {
  return Math.exp(-Math.pow((x-medial)/.64,4)-Math.pow((z+.02)/.61,4));
}
function femoralFloor(x:number,z:number) {
  const fromCondyle=(Math.abs(x)-.64)/.61;
  return .20+.20*fromCondyle**2+.20*Math.exp(-((x*x)/.035))+.78*z*z;
}
function tibialRoof(x:number,z:number) {
  return -.16+.16*Math.exp(-x*x/.046)-.043*z*z+.036*((Math.abs(x)-.64)/.61)**2;
}
const femoralPose=(loss:number,flex:number)=>new Euler(-.58*flex,0,.15*loss,'ZXY');
function moveFemur(p:Point,loss:number,flex:number):Point {
  const center=new Vector3(...pivot);
  return new Vector3(...p).sub(center).applyEuler(femoralPose(loss,flex)).add(center).toArray();
}
export function anchors(props:ModelProps):{id:string;label:string;labelEn:string;point:Point}[]{
  const loss=props.diseased?clamp(props.degeneration):0;
  const nodes=[
    {id:'femur',label:'Femur (uyluk kemiği)',labelEn:'Femur (thigh bone)',point:moveFemur([-.36,.98,.02],loss,props.flexion)},
    {id:'tibia',label:'Tibia (kaval kemiği)',labelEn:'Tibia (shin bone)',point:[-.30,-.86,.02] as Point},
  ];
  if(props.view!=='radiograph')nodes.push(
    {id:'cartilage',label:'Cartilago articularis (eklem kıkırdağı)',labelEn:'Cartilago articularis (articular cartilage)',point:[medial,tibialRoof(medial,0)+.075*(1-.68*loss),.014]},
    {id:'meniscus',label:'Meniscus medialis (iç menisküs)',labelEn:'Meniscus medialis (medial meniscus)',point:[-1.13-.038*loss,.005,.018]});
  if(loss>.08 && props.showOsteophytes!==false)nodes.push({id:'osteophyte',label:'Osteofit (kenar kemik çıkıntısı)',labelEn:'Osteophyte (marginal bone spur)',point:[-1.26-.17*loss,-.22,.015]});
  return props.showCartilage===false?nodes.filter(node=>node.id!=='cartilage'):nodes;
}

// Parametric surfaces share their edges. The coronal half is closed along its
// true sagittal-depth intersection, exposing the thickness of bone and cartilage.
function sheet(rows:number,cols:number,at:(u:number,v:number)=>Point){
  const xyz:number[]=[], indices:number[]=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    xyz.push(...at(i/cols,j/rows));
    if(i<cols && j<rows){
      const a=j*(cols+1)+i,b=a+cols+1;
      indices.push(a,b,a+1,a+1,b,b+1);
    }
  }
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(xyz,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function sectionFace(points:Point[],z=.004){
  const shape=new Shape();
  points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
  shape.closePath();
  const g=new ShapeGeometry(shape);g.translate(0,0,z);return g;
}
type Ring=[number,number,number,number]; // height, half-width, AP radius, shaft displacement
const femurRings:Ring[]=[[.64,1.29,.72,0],[.85,1.23,.69,.01],[1.10,.98,.60,.035],[1.36,.72,.50,.06],[1.70,.51,.43,.10],[2.15,.43,.39,.15],[2.72,.41,.38,.21]];
const tibiaRings:Ring[]=[[-.27,1.27,.66,0],[-.42,1.22,.64,.012],[-.58,1.09,.61,.03],[-.82,.85,.54,.045],[-1.12,.62,.45,.05],[-1.52,.43,.36,.04],[-2.45,.34,.32,.09]];
function boneParts(femur:boolean,cut:boolean,loss:number){
  const r=femur?femurRings:tibiaRings, ground=femur?femoralFloor:tibialRoof;
  const phi=(u:number)=>cut?Math.PI*(1+u):2*Math.PI*u;
  const end=(a:number,v:number):Point=>{
    const x=1.25*v*Math.cos(a), z=.69*v*Math.sin(a);
    return [x,ground(x,z),z];
  };
  function ring(a:number,j:number):Point{
    if(j===0)return end(a,1);
    const [y,w,h,shift]=r[j-1];
    // Broad-based lip on medial plateau and distal condyle. The adjacent ring
    // returns to normal shaft width so the spur remains continuous with bone.
    const rim=j===1 ? loss*(femur?.117:.18)*Math.max(0,-Math.cos(a))**8 : 0;
    const edgeHeight=ground(1.25*Math.cos(a),.69*Math.sin(a));
    // Keep the shell above the rounded posterior condyles at the notch.
    const height=femur&&j<=3?Math.max(y,edgeHeight+.055*j):y;
    return [shift+(w+rim)*Math.cos(a),height,h*Math.sin(a)];
  }
  const parts=[sheet(20,80,(u,v)=>end(phi(u),v)),sheet(r.length,80,(u,v)=>ring(phi(u),Math.round(v*r.length)))];
  const [shaftHeight,shaftWidth,shaftDepth,shaftShift]=r[r.length-1];
  parts.push(sheet(1,80,(u,v)=>[shaftShift+v*shaftWidth*Math.cos(phi(u)),shaftHeight,v*shaftDepth*Math.sin(phi(u))]));
  const face:Point[]=[];
  for(let i=0;i<=70;i++){
    const x=-1.25+2.5*i/70;face.push([x,ground(x,0),0]);
  }
  for(let j=1;j<=r.length;j++)face.push(ring(0,j));
  for(let j=r.length;j>=1;j--)face.push(ring(Math.PI,j));
  const border=new BufferGeometry().setFromPoints(face.map(([x,y])=>new Vector3(x,y,.017)));
  return {parts,face:cut?sectionFace(face):null,border};
}
function padParts(femur:boolean,side:number,loss:number,cut:boolean,subchondral=false){
  const center=side*.65, surface=femur?femoralFloor:tibialRoof;
  function edge(a:number,r:number,layer:number):Point{
    const x=center+.605*r*Math.cos(a),z=.615*r*Math.sin(a);
    const d=side<0?loss*lesion(x,z):0;
    const rim=.30+.70*(1-r**5);
    const roughness=d*.008*Math.sin(42*x+3*Math.cos(12*z))*Math.cos(21*z);
    const thick=subchondral ? (.028+.09*d)*rim : ((femur?.185:.162)*(1-.70*d)+roughness)*rim;
    const sign=(femur?-1:1)*(subchondral?-1:1);
    return [x,surface(x,z)+layer*sign*thick,z];
  }
  const a=(u:number)=>cut?Math.PI*(1+u):2*Math.PI*u;
  const parts=[sheet(16,52,(u,v)=>edge(a(u),v,1)),sheet(1,52,(u,v)=>edge(a(u),1,v))];
  if(cut){
    parts.push(sheet(1,60,(u,v)=>{
      const p=edge(u<.5?Math.PI:0,Math.abs(2*u-1),v);p[2]=subchondral?.011:.013;return p;
    }));
  }
  return parts;
}
function meniscusGeometry(sign:number,cut:boolean,loss:number){
  const at=(u:number,corner:number):Point=>{
    // The peripheral body faces outward; both horns turn toward the intercondylar region.
    const a=cut ? .83*Math.PI*u : (.83*Math.PI)*(2*u-1);
    const outer=corner!==2, r=outer?.594:.36, x=sign*(.65+r*Math.cos(a))+(sign<0?-.038*loss:0);
    const z=-r*Math.sin(a)*.95;
    const horn=1-.77*Math.abs(a/(.83*Math.PI))**2;
    const base=tibialRoof(x,z)+.054;
    return [x,base+(corner===1?.164*horn:corner===2?.017:0),z];
  };
  const parts=[0,1,2].map(c=>sheet(1,52,(u,v)=>at(u,v<.5?c:(c+1)%3)));
  if(cut)parts.push(sectionFace([at(0,0),at(0,1),at(0,2)],.022));
  return parts;
}
// A fixed trabecular pattern on the sawn surface follows bone-local coordinates
// when the femur rotates. The texture is illustrative and carries no density units.
const boneCutTexture:MeshStandardMaterial['onBeforeCompile']=(shader)=>{
  shader.vertexShader='varying vec2 boneXY;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n boneXY=position.xy;');
  shader.fragmentShader='varying vec2 boneXY;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=boneXY*vec2(16.0,13.0/(1.0+.60*abs(boneXY.y)));
    p.x += .63*sin(boneXY.y*3.5+boneXY.x*1.7);
    vec2 cell=floor(p), f=fract(p);
    float near1=8.0, near2=8.0;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec2 g=vec2(float(i),float(j)), h=cell+g;
      vec2 offset=.12+.76*fract(sin(vec2(dot(h,vec2(127.1,311.7)),dot(h,vec2(269.5,183.3))))*43758.5453);
      float d=length(g+offset-f);
      if(d<near1){near2=near1;near1=d;} else {near2=min(near2,d);}
    }
    float strut=1.0-smoothstep(.025,.16,near2-near1);
    float detail=.48+.52*smoothstep(.15,.92,.5+.5*sin(16.*boneXY.y+9.*boneXY.x));
    float fade=1.-smoothstep(.95,2.22,abs(boneXY.y));
    diffuseColor.rgb*=mix(.89,.78+.24*strut*detail+.045*sin(p.y+p.x),fade);
  `);
};
const corticalFilm:MeshStandardMaterial['onBeforeCompile']=(shader)=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float rim=pow(1.0-abs(dot(normalize(normal),normalize(vViewPosition))),1.45);
    outgoingLight=vec3(.13+.44*rim);
    #include <opaque_fragment>
  `);
};
type AssemblyProps={femur:boolean;cut:boolean;loss:number;mono:boolean;rad:boolean;showCartilage:boolean;showSubchondral:boolean;showOsteophytes:boolean};
function BoneAssembly({femur,cut,loss,mono,rad,showCartilage,showSubchondral,showOsteophytes}:AssemblyProps){
  const mesh=useMemo(()=>{
    const bone=boneParts(femur,cut,showOsteophytes?loss:0);
    const groups:{geos:BufferGeometry[];color:string;material?:'film'|'cut'}[]=[{geos:bone.parts,color:rad?'#999fa7':mono?'#bebebe':'#b7bfd0',material:rad?'film':undefined}];
    if(bone.face)groups.push({geos:[bone.face],color:mono?'#adadad':'#a99fb2',material:'cut'});
    for(const side of [-1,1]){
      if(!rad&&showCartilage)groups.push({geos:padParts(femur,side,loss,cut),color:mono?'#e4e4e4':'#81dcbe'});
      if(cut||rad)groups.push({geos:padParts(femur,side,showSubchondral?loss:0,cut,true),color:rad?'#e6e9ea':mono?'#dadada':'#d9c9bb'});
      if(!rad&&!femur)groups.push({geos:meniscusGeometry(side,cut,loss),color:mono?'#737373':'#9185bc'});
    }
    return {groups,border:bone.border};
  },[femur,cut,loss,mono,rad,showCartilage,showSubchondral,showOsteophytes]);
  useEffect(()=>()=>{mesh.groups.forEach(group=>group.geos.forEach(g=>g.dispose()));mesh.border.dispose();},[mesh]);
  return <>{mesh.groups.map(({geos,color,material},i)=>geos.map((g,j)=><mesh key={(material??'surface')+'-'+i+'-'+j} geometry={g}>
    {material==='cut'?<meshStandardMaterial color={color} roughness={.80} side={DoubleSide} onBeforeCompile={boneCutTexture}/>:
     material==='film'?<meshStandardMaterial color={color} side={DoubleSide} onBeforeCompile={corticalFilm}/>:
     <meshStandardMaterial color={color} roughness={.70} side={DoubleSide}/>}
  </mesh>))}
  {(cut||rad)&&<lineLoop geometry={mesh.border} renderOrder={rad?4:0}><lineBasicMaterial color={rad?'#f1f1f1':mono?'#d3d3d3':'#d9d6c8'} transparent opacity={rad?.86:.64} depthTest={!rad}/></lineLoop>}</>;
}
export default function Model(props:ModelProps){
  const loss=props.diseased?clamp(props.degeneration):0, flex=clamp(props.flexion);
  const rad=props.view==='radiograph', mono=props.monochrome||rad, cut=props.view==='coronal';
  const styles={cut,loss,mono,rad,showCartilage:props.showCartilage!==false,showSubchondral:props.showSubchondral!==false,showOsteophytes:props.showOsteophytes!==false};
  return <group name="medial-tibiofemoral-compartment">
    {!rad&&<mesh position={[0,.10,0]} scale={[1.48,1.48,.82]}><sphereGeometry args={[1,44,28]}/>
      <meshStandardMaterial color={mono?'#a5a5a5':'#8baac1'} transparent opacity={clamp(props.opacity)*.16} depthWrite={false} roughness={.21}/>
    </mesh>}
    <BoneAssembly femur={false} {...styles}/>
    <group position={pivot} rotation={femoralPose(loss,flex)}><group position={[-pivot[0],-pivot[1],0]}><BoneAssembly femur {...styles}/></group></group>
    <group position={[-1.59,1.06,.05]}>
      <mesh position={[0,.19,0]}><cylinderGeometry args={[.018,.018,.40,12]}/><meshBasicMaterial color={mono?'#dedede':'#9be0d7'}/></mesh>
      <mesh rotation={[0,0,Math.PI]}><coneGeometry args={[.074,.16,16]}/><meshBasicMaterial color={mono?'#dedede':'#9be0d7'}/></mesh>
    </group>
  </group>;
}
