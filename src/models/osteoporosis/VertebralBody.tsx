import { useMemo } from 'react';
import { BufferGeometry, DoubleSide, Float32BufferAttribute } from 'three';

const cutZ = .33;
const halfWidth = 1.05;
const tau = Math.PI * 2;
type Point = [number,number,number];
const clamp = (v:number) => Math.max(0, Math.min(1,v));
const signedPower = (v:number,p:number) => Math.sign(v)*Math.abs(v)**p;

export function compressedY(x:number,y:number,amount:number) {
  // Keep the inferior plate and posterior wall fixed as the anterior height is lost.
  return y - .46 * amount * clamp((.05-x)/1.43) * clamp((y+.60)/1.23);
}

// Sagittal contours are sampled across the transverse width. The axial profile is
// kidney-shaped with a posterior indentation, a narrowed waist and raised rim.
function contour(a:number,z:number,inset=0):Point {
  const u = z/halfWidth;
  const breadth = Math.sqrt(Math.max(0,1-Math.abs(u)**2.4));
  const horizontal = signedPower(Math.cos(a),.54);
  const vertical = signedPower(Math.sin(a),.52);
  const rim = Math.abs(vertical)**6;
  const outer = Math.max(0,Math.hypot(horizontal*breadth,u)-.69);
  const ripple = .007*Math.cos(z*14+3*a) + .004*Math.sin(z*27-9*a);
  const radius = (.755 + .04*rim - inset) * breadth;
  const recess = .067*Math.max(horizontal,0)**3*Math.exp(-u*u*7)*breadth;
  const x = -.68 + radius*horizontal - recess + ripple*horizontal*breadth;
  const y = vertical * (.61 + .055*outer/.31 - inset + ripple) * (1-.065*Math.abs(u)**5)
    + .014*Math.cos((x+.65)*3)*Math.sin(2*z);
  return [x,y,z];
}

type Patch = (i:number,j:number)=>Point;
function patch(columns:number,rows:number,point:Patch,inner=false) {
  const positions:number[]=[], normalsAfter:number[]=[], indices:number[]=[], colors:number[]=[];
  for (let j=0;j<=rows;j++) {
    for(let i=0;i<=columns;i++) {
      const [x,y,z]=point(i/columns,j/rows);
      positions.push(x,y,z);
      normalsAfter.push(x,compressedY(x,y,1),z);
      const grain = .028*Math.sin(x*61+z*27+y*47)*Math.sin(y*33-x*15)
        + .026*Math.cos(z*37+x*41+.9*Math.sin(y*26));
      const tint = (inner?.69:.86) + grain + .045*Math.cos(7*x+10*z);
      colors.push(tint,tint,tint);
      if(i<columns && j<rows) {
        const a=j*(columns+1)+i, b=a+columns+1;
        indices.push(a,a+1,b, a+1,b+1,b);
      }
    }
  }
  const geometry=new BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const deformed=geometry.clone();
  deformed.setAttribute('position',new Float32BufferAttribute(normalsAfter,3));
  deformed.computeVertexNormals();
  geometry.morphAttributes.position=[deformed.getAttribute('position')];
  geometry.morphAttributes.normal=[deformed.getAttribute('normal')];
  return geometry;
}

const shell=(near:boolean,inset=0)=>patch(100,40,(s,t)=>{
  const z=near ? cutZ+(halfWidth-cutZ)*t : -halfWidth+(halfWidth+cutZ)*t;
  return contour(s*tau,z,inset);
},inset>0);
const rear=shell(false), front=shell(true), lining=shell(false,.032);
const cutRim=patch(100,3,(s,t)=>contour(s*tau,cutZ,.034*t));

export function VertebralBody({open,compression,monochrome,opacity}:{
  open:number;compression:number;monochrome:boolean;opacity:number;
}) {
  const bone = monochrome?'#c6c6c6':'#c5bda5';
  const cut = monochrome?'#dedede':'#dfd3b5';
  const interior=monochrome?'#424242':'#495354';
  const surfaceOpacity = (.52+.47*opacity)*(1-open);
  const weights=useMemo(()=>[compression],[compression]);
  return <group name="corpus-vertebrae-sagittal-section">
    <mesh geometry={rear} morphTargetInfluences={weights}>
      <meshStandardMaterial color={bone} vertexColors roughness={.92}/>
    </mesh>
    <mesh geometry={lining} morphTargetInfluences={weights}>
      <meshStandardMaterial color={interior} vertexColors roughness={.96} side={DoubleSide}/>
    </mesh>
    {surfaceOpacity>.006 && <mesh geometry={front} morphTargetInfluences={weights}>
      <meshStandardMaterial color={bone} vertexColors transparent opacity={surfaceOpacity} roughness={.87}/>
    </mesh>}
    {open>.01 && <mesh geometry={cutRim} morphTargetInfluences={weights}>
      <meshStandardMaterial color={cut} side={DoubleSide} roughness={.95}/>
    </mesh>}
  </group>;
}
