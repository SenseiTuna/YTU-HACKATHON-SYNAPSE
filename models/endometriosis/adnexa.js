import * as T from 'three';
import {V,tau,PI,cos,sin,spline,patch,strand} from './tissue.js';

// The ovary and the neighbouring fimbriae move under the same passive manoeuvre.
// Attachments on the medial surface and the suspensory side follow that displacement.
export function ovarianPoint(u,v){
  const a=u*tau,b=v*PI;
  const r=1+.032*cos(5*a+3*b)*sin(b)+.026*cos(7*b)+.014*sin(13*a+12*b)*sin(b);
  return new V(.396*r*cos(a)*sin(b)+.071*cos(b),.308*r*cos(b),.282*r*sin(a)*sin(b));
}
export function makeAdnexa({group,kit,targets}){
  const {put}=kit;
  const ovary=new T.Group();
  ovary.name='Ovarium dextrum';
  group.add(ovary);
  const opt={parent:ovary,target:'ovary'};
  put('Ovarian cortex',patch(72,45,ovarianPoint),0xdfad8e,{...opt,grain:1,shine:.51});
  // Small variations in relief and fine superficial vessels, no ovarian cyst.
  for(const [u,v,r] of [[.167,.26,.09],[.342,.42,.113],[.128,.56,.065],[.401,.561,.05],[.281,.687,.081]]){
    const p=ovarianPoint(u,v);
    const n=put('Follicular contour',new T.SphereGeometry(r,16,12),0xe9bfa0,
      {...opt,alpha:.47,order:2,shine:.59});
    n.position.copy(p).multiplyScalar(1-r*2.17);
  }
  for(let i=0;i<5;i++){
    const nodes=Array.from({length:12},(_,j)=>{
      const u=.444-.018*j+.008*sin(1.5*j+i);
      return ovarianPoint(u,.39+i*.06+j*(i-2)*.009+.012*sin(j)).multiplyScalar(1.005).toArray();
    });
    put('Ovarian vessel',strand(spline(nodes),u=>.006*(1-u*.84),26,5),0xb6616e,opt);
  }

  const attachments=[];
  function tether(name,points,weights,r,color,opts={}){
    const track=spline(points);
    const geo=strand(track,r,62,12);
    const original=geo.attributes.position.clone();
    const weight=spline(weights.map((w,i)=>[i,w,0]));
    const factors=Array.from({length:63},(_,i)=>weight.getPoint(track.getUtoTmapping(i/62)).y);
    put(name,geo,color,opts);
    attachments.push(delta=>{
      const pos=geo.attributes.position;
      for(let i=0;i<pos.count;i++){
        const w=factors[i%63];
        pos.setXYZ(i,original.getX(i)+w*delta.x,original.getY(i)+w*delta.y,original.getZ(i)+w*delta.z);
      }
      pos.needsUpdate=true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
    });
  }
  tether('Tuba uterina',[[-.82,.96,-.31],[-.512,1.299,-.46],[-.073,1.453,-.65],
    [.245,1.529,-.686],[.613,1.464,-.635],[.868,1.53,-.516],[1.086,1.439,-.464],
    [1.21,1.32,-.429],[1.21,1.176,-.378]],
    [0,0,.04,.19,.4,.63,.8,.92,1],u=>.049+.044*u+.051*u**11,0xb96c7b);
  tether('Ligamentum ovarii proprium',[[-.334,.965,-.423],[.016,1.07,-.615],[.378,.907,-.588],[.724,.845,-.463]],
    [0,.14,.55,1],.046,0xa37d92);
  for(let i=0;i<12;i++){
    const a=i*tau/12,x=cos(a),z=sin(a);
    const nodes=[[1.21+.06*x,1.236,-.378+.065*z],[1.211+.128*x,1.156,-.378+.118*z],
      [1.189+.168*x,1.086+.042*sin(4*a),-.345+.174*z],
      [1.137+.214*x,.99+.087*sin(3*a),-.357+.211*z]];
    // Flattened, frilled fimbrial leaves share the mobile infundibulum.
    const line=spline(nodes);
    const leaf=patch(23,9,(u,v)=>{
      const p=line.getPoint(u), w=(2*v-1)*(.038+.019*sin(PI*u))*(1-.94*u**5);
      const lift=.016*sin(PI*v)+.008*sin(18*u+3*v+i);
      p.x+=w*z+lift*x;
      p.z+=-w*x+lift*z;
      p.y+=.013*sin(tau*v+i)*u*u;
      return p;
    });
    const f=put('Fimbriae',leaf,0xd68187,{parent:ovary,silk:.26,shine:.66});
    f.position.set(-.962,-.869,.43);
  }
  const delta=new V();
  targets.ovary=new V();
  function update(slide){
    delta.set(-.079-.184*slide,.318*slide,.029-.041*slide);
    ovary.position.set(.962,.869,-.43).add(delta);
    for(const apply of attachments)apply(delta);
    targets.ovary.copy(ovary.position).add(ovarianPoint(.258,.47));
  }
  update(0);
  return {ovary,update};
}
