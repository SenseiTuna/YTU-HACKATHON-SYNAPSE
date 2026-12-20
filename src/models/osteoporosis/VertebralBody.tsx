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
  const anterior=clamp((.05-x)/1.43);
  const height=clamp((y+.59)/1.16);
  const depression=.102*Math.exp(-(((x+.79)/.42)**2))*height**4;
  return y-amount*(.425*anterior*height+depression);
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
    - Math.sign(vertical)*.020*Math.exp(-3*(u*u+horizontal*horizontal))*rim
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
      // The loaded superior endplate sinks and the anterior wall buckles
      // locally, leaving the inferior plate and posterior arch stationary.
      const foldY=y-.14-.046*Math.cos(z*7);
      const buckle=.065*Math.exp(-((foldY/.111)**2))*clamp((-x-.99)/.39);
      normalsAfter.push(x-buckle,compressedY(x,y,1),z);
      const grain = .042*Math.cos(32*y+2*Math.sin(21*x+7*z)) + .028*Math.sin(x*61+z*27+y*47)*Math.sin(y*33-x*15)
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

const shell=(near:boolean,inset=0)=>patch(144,54,(s,t)=>{
  const z=near ? cutZ+(halfWidth-cutZ)*t : -halfWidth+(halfWidth+cutZ)*t;
  return contour(s*tau,z,inset);
},inset>0);
const rear=shell(false), front=shell(true);
const cortexWidth=(diseased:boolean,s:number)=>(diseased?.025:.050)*(1+.14*Math.sin(10*tau*s)+.07*Math.cos(13*tau*s));
// Intersect the medullary volume with the same lining mesh as the renderer.
// Terminal struts seat a fraction inside the endplates instead of floating.
export function marrowBounds(z:number,diseased:boolean) {
  const ring=Array.from({length:145},(_,i)=>contour(tau*i/144,z,cortexWidth(diseased,i/144)));
  return (x:number)=>{
    let floor=Infinity,roof=-Infinity;
    for(let i=0;i<144;i++){
      const [x0,y0]=ring[i], [x1,y1]=ring[i+1];
      if(x0===x1||x<Math.min(x0,x1)||x>Math.max(x0,x1))continue;
      const y=y0+(y1-y0)*(x-x0)/(x1-x0);
      floor=Math.min(floor,y);roof=Math.max(roof,y);
    }
    return [floor-.008,roof+.008];
  };
}
const cortices=[false,true].map(diseased=>{
  // Keep a continuous compact shell. The peripheral ring is thicker than
  // the endplate centre, with a fine groove at the cancellous transition.
  const width=(s:number)=>cortexWidth(diseased,s);
  const lining=patch(144,44,(s,t)=>contour(s*tau,-halfWidth+(halfWidth+cutZ)*t,width(s)));
  const cutRim=patch(144,8,(s,t)=>{
    const p=contour(s*tau,cutZ,width(s)*t);
    p[2]+=.0012*Math.sin(t*12);
    return p;
  });
  return {lining,cutRim};
});

export function VertebralBody({open,compression,monochrome,opacity,diseased}:{
  open:number;compression:number;monochrome:boolean;opacity:number;diseased:boolean;
}) {
  const {lining,cutRim}=cortices[Number(diseased)];
  const bone = monochrome?'#c6c6c6':'#d4c3ab';
  const cut = monochrome?'#dedede':'#dfd3b5';
  const interior=monochrome?'#424242':'#483630';
  const surfaceOpacity = (.73+.26*opacity)*(1-open);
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
