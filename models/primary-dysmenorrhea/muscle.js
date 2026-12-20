import * as T from 'three';
import {surface,V,tau,PI,sin,cos,exp,smooth,membrane,deformation,randomStream} from './surfaces.js';
import {strength} from './narrative.js';

// Stylised tissue window, on a separate scale from the sagittal specimen.
// The two sides of the vessel and the cell paths use the same moving boundary.
const axis=x=>.145*sin(x*1.68)+.063*x;
const radius=x=>.425+.029*cos(2.56*x);
const squeeze=x=>exp(-.68*x*x);
const calibre=(x,k)=>radius(x)*(1-.72*k*squeeze(x));
const shift=x=>-.315*x*exp(-.39*x*x);
const span=9.2;
const along=u=>span*(u-.5);
function warp(x,y,z) {
  const h=y-axis(x),q=h/radius(x);
  const dy=-.72*squeeze(x)*Math.sign(q)*Math.min(1,Math.abs(q))*radius(x);
  return [shift(x),dy*(1-.46*smooth(Math.abs(h),.5,1.65))+shift(x)*(.24*cos(1.68*x)+.063),0];
}

function fascicles(b) {
  const random=randomStream(17762);
  // Interdigitating smooth muscle cells, cigar-shaped central nuclei,
  // no transverse striations. Layers cross in depth on either bank.
  for(const sign of [-1,1]){
    b.grid(108,12,0x532f52,(u,v)=>{
      const x=along(u);
      return [x,axis(x)+sign*(radius(x)+.079+v*1.36),-.159,.85+.1*sin(v*50)];
    });
    for(let j=0;j<8;j++)for(let i=-3;i<=3;i++){
      const middle=i*1.43+((j%2)-.5)*.75+(random()-.5)*.32;
      const length=1.19+.38*random(),r=.112+.032*random();
      const color=[0xc5677f,0xb95d7a,0xdb879b,0xbc6079,0xc16e91][(i+j*3+3)%5];
      const depth=.005+.076*cos(2*i+j)+.022*(j%2);
      const local=t=>{
        const x=Math.max(-span/2,Math.min(span/2,middle+length*t));
        const h=.192+j*.17+.028*sin(x*3.6+j*.95)+.116*t*(j%2-.5)+.048*sin(i*23+j)*t;
        const y=axis(x)*(.95-.068*j)+sign*(radius(x)+h);
        const z=depth+.057*cos(x*3+j*.9);
        return [x,y,z];
      };
      b.grid(44,14,color,(u,v)=>{
        const t=2*u-1,[x,y,z]=local(t);
        const width=r*Math.pow(sin(PI*u),.7);
        const tone=.93+.132*cos(10*tau*v+.6*sin(7*u))+.14*random();
        return [x,y+width*cos(v*tau),z+.79*width*sin(v*tau),tone];
      });
      if(Math.abs(middle)>4.26)continue;
      b.grid(20,9,0x673859,(u,v)=>{
        const [x,y,z]=local((u-.5)*.29);
        const width=.037*Math.pow(sin(PI*u),.55);
        return [x,y+width*cos(v*tau),z+r*.742+width*.53*sin(v*tau)];
      });
    }
  }
}

function arteriole(b,glass) {
  // Open a longitudinal window through a curved intramural vessel.
  for(const side of [-1,1]){
    b.grid(175,12,0xe5a89f,(u,v)=>{
      const x=along(u);
      return [x,axis(x)+side*(radius(x)+.105*v),.094+.057*sin(v*PI),
        .83+.12*sin(133*u)+.175*sin(PI*v)];
    });
    b.strand(176,.018,0xffdbb8,u=>{
      const x=along(u);
      return [x,axis(x)+side*radius(x),.113];
    });
    // The cut media is made up of circumferential smooth muscle profiles.
    // Elongated endothelial nuclei follow the luminal border, never the
    // centreline. Both layers use the moving radius of the same artery.
    for(let i=0;i<88;i++) {
      const x0=along((i+.5+.11*sin(3*i))/88);
      b.grid(9,7,i%3?0xb56876:0xca8286,(u,v)=>{
        const x=x0+.057*cos(PI*u),w=sin(PI*u);
        return [x,axis(x)+side*(radius(x)+.07+.035*w*cos(tau*v)),
          .146+.026*w*sin(tau*v),.90+.12*sin(11*i)];
      });
    }
    for(let i=0;i<26;i++) {
      b.grid(10,6,0x925471,(u,v)=>{
        const x=along((i+.48+.62*(u-.5))/26);
        const r=.019*sin(PI*u);
        return [x,axis(x)+side*(radius(x)+.021)+r*cos(v*tau),.155+r*sin(v*tau)];
      });
    }
  }
  for(const front of [false,true]) {
    (front?glass:b).grid(176,28,0x682840,(u,v)=>{
      const x=along(u),r=radius(x);
      return [x,axis(x)+r*cos(v*PI),.079+(front?1:-1)*r*sin(v*PI),
        .81+.115*cos(7*tau*v+sin(u*19))];
    });
  }
}

function bloodCells() {
  const disc=new T.SphereGeometry(1,24,14).rotateX(PI/2);
  const a=disc.attributes.position;
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),y=a.getY(i),s=x*x+y*y;
    a.setZ(i,a.getZ(i)*(.177+.79*s-.36*s*s));
  }
  disc.computeVertexNormals();
  const cells=new T.InstancedMesh(disc,new T.MeshPhongMaterial({
    color:0xff6e57,specular:0x843726,shininess:29,emissive:0x451513,
  }),23);
  cells.name='Erythrocyti';
  cells.frustumCulled=false;
  return cells;
}

// Integrate the illustrative rate once. Direct seeks match continuous playback.
function flowPath(variant){
  const samples=new Float32Array(1801);
  for(let i=1;i<samples.length;i++)
    samples[i]=samples[i-1]+.017*(1-.92*strength(i/1800,.614,variant));
  return t=>T.MathUtils.lerp(samples[Math.floor(1800*t)],samples[Math.ceil(1800*t)],1800*t%1);
}

export function makeMuscle(variant) {
  const group=new T.Group(),cut=surface(),cover=surface();
  fascicles(cut);
  arteriole(cut,cover);
  const muscle=cut.mesh('Smooth muscle / arteriolar section');
  const window=cover.mesh('Vascular glass',membrane());
  const cells=bloodCells();
  group.add(muscle,window,cells);
  const flex=[muscle,window].map(m=>deformation(m,warp));
  const path=flowPath(variant),tmp=new T.Object3D();
  const targets={myometrium:new V(),vessel:new V()};
  function update({t,glass}) {
    const k=strength(t,.614,variant);
    window.material.uniforms.opacity.value=glass;
    for(const bend of flex)bend(()=>k);
    const dist=path(t);
    for(let i=0;i<cells.count;i++){
      const x=(dist+i*span/cells.count)%span-span/2;
      const lumen=calibre(x,k);
      const y=axis(x)+.61*(lumen-.118)*sin(i*4.45+x*2.12);
      tmp.position.set(x+shift(x)*k,y,.03+.028*cos(x*3.28+i*4));
      tmp.scale.set(.123,.102,.095);
      const rotate=smooth(lumen,.12,.25);
      tmp.rotation.set(.64*sin(i+3*x)*rotate,.77*cos(i+x*2)*rotate,
        Math.atan(.244*cos(1.68*x)+.063)+rotate*sin(x*.65+i*4));
      tmp.updateMatrix();
      cells.setMatrixAt(i,tmp.matrix);
    }
    cells.instanceMatrix.needsUpdate=true;
    targets.myometrium.set(-.41,.92-.24*k,.17);
    targets.vessel.set(0,calibre(0,k),.14);
  }
  return {group,targets,update};
}
