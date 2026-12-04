import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three';
import type { Point } from '../../anatomy/geometry';

export const ANEURYSM_TARGET: Point = [0, 0, 0];
export const ANEURYSM_ANCHORS: {id:string; label:string; position:Point}[] = [
  { id:'aorta-abdominalis', label:'Aorta abdominalis (karın aortu)', position:[0, -.2, .29] },
  { id:'arteriae-renales', label:'Arteriae renales (böbrek atardamarları)', position:[.82, 1.51, -.04] },
  { id:'bifurcatio-aortae', label:'Bifurcatio aortae (aortun iki dala ayrıldığı yer)', position:[0, -1.67, .02] },
];
const tau = 2 * Math.PI;
const clamp = (n:number) => Math.min(1,Math.max(0,n));
export const sectionY = (level:number) => 1 - 2.4 * clamp(level);
export const pulseAt = (phase:number) => {
  const p = clamp(phase);
  return 1 + .023 * Math.sin(Math.PI * clamp(p < .35 ? p / .70 : .5 + (p-.35)/1.30)) ** 2;
};
const bulge = (y:number) => Math.abs(y+.2) < 1.03 ? .39 * Math.cos((y+.2)*Math.PI/2.06)**2 : 0;
const baseRadius = (y:number) => .274 + .011 * y;
export const radiusAt = (y:number, growth:number, phase:number) => (baseRadius(y) + clamp(growth)*bulge(y))*pulseAt(phase);
export const wallAt = (y:number, growth:number) => .046 + .014 * bulge(y) * clamp(growth);

// One indexed vessel wall. The two side branches reuse the perimeter vertices
// of their ostia. At the fork, the daughter vessels share a single carinal edge.
function surface(inner:boolean) {
  const pts: number[] = [], expanded: number[] = [], idx:number[] = [], colors:number[] = [];
  const mint = new Color(inner ? '#285261' : '#69aaa8');
  const mintLight = new Color(inner ? '#477d83' : '#92c1ae');
  function vertex(x:number,y:number,z:number, trunk=false) {
    const r=baseRadius(y) - (inner ? wallAt(y,0) : 0);
    const factor=trunk ? (radiusAt(y,1,0)-(inner?wallAt(y,1):0))/r : 1;
    expanded.push(x*factor,y,z*factor); pts.push(x,y,z);
    const tone=.30+.12*Math.sin(18*y+3*Math.atan2(z,x))+.07*Math.sin(64*y+11*x)+.08*Math.cos(13*z+6*y);
    colors.push(...mint.clone().lerp(mintLight,tone).toArray());
    return pts.length/3-1;
  }
  function quad(a:number,b:number,c:number,d:number){idx.push(a,b,d,b,c,d);}
  const n=72, rows=112, y0=-1.65, y1=2.67;
  const ring:number[][]=[];
  for(let j=0;j<=rows;j++){
    const y=y0+(y1-y0)*j/rows, r=baseRadius(y)-(inner?wallAt(y,0):0);
    ring.push(Array.from({length:n},(_,k)=>vertex(r*Math.cos(tau*k/n),y,r*Math.sin(tau*k/n),true)));
  }
  const at=(j:number,k:number)=>ring[j][(k+n)%n];
  const ostia=[{sign:1, k:0,j:83},{sign:-1,k:36,j:79}];
  const hw=4, hh=4;
  for(let j=0;j<rows;j++)for(let k=0;k<n;k++){
    const skip=ostia.some(o=>Math.abs(((k+.5-o.k+n+n/2)%n)-n/2)<hw && Math.abs(j+.5-o.j)<hh);
    if(!skip) quad(at(j,k),at(j+1,k),at(j+1,k+1),at(j,k+1));
  }
  for(const o of ostia){
    const loop:number[]=[];
    for(let k=-hw;k<hw;k++)loop.push(at(o.j-hh,o.k+k));
    for(let j=-hh;j<hh;j++)loop.push(at(o.j+j,o.k+hw));
    for(let k=hw;k>-hw;k--)loop.push(at(o.j+hh,o.k+k));
    for(let j=hh;j>-hh;j--)loop.push(at(o.j+j,o.k-hw));
    const rootY=pts[3*at(o.j,o.k)+1];
    let prev=loop;
    for(let s=1;s<=26;s++){
      const t=s/26, r=(.095-.022*t)-(inner?.026:0);
      const next=loop.map(i=>{
        const x=pts[3*i], y=pts[3*i+1], z=pts[3*i+2];
        const a=Math.atan2(z/.12,(y-rootY)/.15), fillet=Math.exp(-18*t);
        return vertex(x*(1-t)+o.sign*1.87*t, rootY-.19*t+.075*Math.sin(t*Math.PI*2)+(y-rootY)*fillet+r*Math.cos(a)*(1-fillet),
          -.14*t+z*fillet+r*Math.sin(a)*(1-fillet));
      });
      for(let k=0;k<loop.length;k++){const h=(k+1)%loop.length;quad(prev[k],next[k],next[h],prev[h]);}
      prev=next;
    }
  }
  const r=baseRadius(y0)-(inner?wallAt(y0,0):0);
  const seam=Array.from({length:n/2-1},(_,i)=>vertex(0,y0-.15*Math.sin(Math.PI*(i+1)/(n/2)),r*Math.cos(Math.PI*(i+1)/(n/2))));
  for(const sign of [-1,1]){
    const outer=Array.from({length:n/2+1},(_,k)=>at(0,sign===1?k-n/4:3*n/4-k));
    let prev=outer.concat(seam);
    const original=[...prev];
    for(let s=1;s<=25;s++){
      const t=s/25, f=1-Math.exp(-9*t), R=.151-.016*t-(inner?.030:0);
      const next=original.map((i,k)=>{
        const a=-Math.PI/2+tau*k/n;
        return vertex(pts[3*i]*(1-f)+sign*((.148+.62*t)+R*Math.cos(a))*f,
          pts[3*i+1]*(1-t)-2.67*t,pts[3*i+2]*(1-f)+(R*Math.sin(a)+.12*t)*f);
      });
      for(let k=0;k<n;k++)quad(prev[k],prev[(k+1)%n],next[(k+1)%n],next[k]);
      prev=next;
    }
  }
  const geo=new BufferGeometry(),target=new BufferGeometry();
  geo.setIndex(idx); target.setIndex(idx);
  geo.setAttribute('position',new Float32BufferAttribute(pts,3));
  geo.setAttribute('color',new Float32BufferAttribute(colors,3));
  target.setAttribute('position',new Float32BufferAttribute(expanded,3));
  geo.computeVertexNormals();target.computeVertexNormals();
  geo.morphAttributes.position=[target.getAttribute('position')];geo.morphAttributes.normal=[target.getAttribute('normal')];
  geo.computeBoundingSphere();
  return geo;
}
export function vascularWall(){return [surface(false),surface(true)];}

export function kidneyGeometry(sign:number) {
  const positions:number[]=[],colors:number[]=[],indices:number[]=[];
  const cortex=new Color('#686884'),hilum=new Color('#454b69');
  for(let j=0;j<=40;j++)for(let k=0;k<=64;k++){
    const lat=(j/40-.5)*Math.PI, a=k*tau/64;
    const x=Math.cos(lat)*Math.cos(a), y=Math.sin(lat),z=Math.cos(lat)*Math.sin(a);
    const notch=Math.exp(-12*y*y-4*z*z)*Math.max(0,-x)**3;
    const p=new Vector3(sign*(1.89+.46*x+.30*notch-.095*y),1.28+.85*y+(sign<0?-.14:0),-.19+.42*z);
    positions.push(...p.toArray());
    colors.push(...cortex.clone().lerp(hilum,.15+.72*notch+.06*Math.sin(13*y+3*z)).toArray());
    if(j<40&&k<64){const i=j*65+k;indices.push(i,i+65,i+1,i+1,i+65,i+66);}
  }
  const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
