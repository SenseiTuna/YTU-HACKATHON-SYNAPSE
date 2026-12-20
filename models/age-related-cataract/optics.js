// Horizontal section of the right eye. +x points posteriorly, -y nasally.
// These are construction units for an illustrative paraxial eye.
export const aperture=2.42, equator=4.62, limbus=5.8;
export const anterior=-8.57, posterior=-4.47, waist=-6.99;
export const nucleusX=-6.61, nuclearDepth=1.28, nuclearRadius=3.13;
export const corneaFront=r=>-12+7.8-Math.sqrt(7.8**2-r*r);
export const corneaBack=r=>-11.45+6.5-Math.sqrt(6.5**2-r*r);

// Each aspheric half has the vertex curvature used by the first-order ray
// model. Both flatten into the same equatorial rim.
function sag(r,pole,R) {
  const t=Math.min(1,(r/equator)**2);
  const k=equator**2/(2*R*Math.abs(waist-pole));
  return pole+(waist-pole)*(1-(1-t)**k);
}
export const lensFront=r=>sag(r,anterior,10);
export const lensBack=r=>sag(r,posterior,6);
const faces=[
  [-12,1.376,7.8,corneaFront],
  [-11.45,1.336,6.5,corneaBack],
  [anterior,1.42,10,lensFront],
  [posterior,1.336,-6,lensBack],
];
function trace(height) {
  let x=-12, n=1, slope=0, h=height;
  const path=[[-17.92,height,0]];
  for(const [pole,next,radius,surface] of faces) {
    h+=slope*(pole-x);
    // Place the bend on the curved, rendered interface instead of its tangent plane.
    let u=surface(h);
    for(let i=0;i<6;i++)u=surface(h+slope*(u-pole));
    path.push([u,h+slope*(u-pole),0]);
    slope=(slope*n-h*(next-n)/radius)/next;
    n=next;
    x=pole;
  }
  return {path,focus:slope?x-h/slope:null};
}

export const focusX=trace(1).focus;
const diameter=focusX+.98-corneaFront(limbus);
export const globeRadius=(diameter**2+limbus**2)/(2*diameter);
export const retinaRadius=globeRadius-.98;
export const globeX=focusX-retinaRadius;

export function ray(height) {
  return [...trace(height).path,[focusX,0,0]];
}

// A scattered ray separates from an incident ray within the lens nucleus.
// Its final point lies on the retinal sphere, never behind or beyond it.
export const rayHeights=[-2.24,-1.5,-.75,0,.75,1.5,2.24];
export function stray(i,count) {
  const incident=ray(rayHeights[(i*3+1)%rayHeights.length]);
  const [a,b]=incident.slice(3,5);
  const x=nucleusX+.48*Math.sin(i*7.46);
  const y=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
  const s=2*(i+.5)/count-1;
  const polar=.69*s*(.44+.56*s*s);
  const azimuth=.38*Math.cos(i*4.73);
  const r=retinaRadius*Math.sin(polar);
  const end=[globeX+retinaRadius*Math.cos(polar),r*Math.cos(azimuth),r*Math.sin(azimuth)];
  const exit=u=>{
    const k=(u-x)/(end[0]-x);
    return [u,y+k*(end[1]-y),k*end[2]];
  };
  let p=exit(posterior);
  for(let j=0;j<8;j++)p=exit(lensBack(Math.hypot(p[1],p[2])));
  return [[x,y,0],p,end];
}
