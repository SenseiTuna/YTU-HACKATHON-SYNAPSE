import * as T from 'three';
import {V,PI,tau,sin,cos,curve,mix,smooth,membrane,deformation,surface,randomStream} from './surfaces.js';
import {strength} from './narrative.js';

// u increases from external os to fundus. The anterior and posterior walls
// meet across the dome. d=0 is the cavity, d=1 the serosal surface.
const canal=curve([[.38,-.712],[.39,-.508],[.366,-.269],[.294,-.021],[.155,.245],
  [-.035,.471],[-.27,.695],[-.461,.846],[-.632,.976],[-.731,1.061]]);
const anterior=curve([[.33,-.71],[.057,-.62],[.018,-.346],[-.078,-.074],[-.415,.065],
  [-.87,.191],[-1.239,.444],[-1.46,.875],[-1.409,1.342],[-1.086,1.686]]);
const posterior=curve([[.43,-.71],[.721,-.54],[.764,-.23],[.754,.105],[.728,.511],
  [.568,1.052],[.211,1.541],[-.229,1.805],[-.71,1.837],[-1.086,1.686]]);

export function section(u,side,d) {
  const p=canal.getPoint(u),q=(side>0?posterior:anterior).getPoint(u);
  const t=canal.getTangent(u);
  const fold=.003*sin(tau*u*28)+.004*sin(tau*u*11+side);
  const width=(.04+.041*smooth(u,.32,.64)+fold)*(1-smooth(u,.91,1));
  p.x+=side*t.y*width;
  p.y-=side*t.x*width;
  return p.lerp(q,d);
}

// Tissue shortening travels toward the cervix. The inner wall encroaches
// locally while the muscle thickens. The external os remains anchored.
function displacement(x,y,z,u) {
  const p=canal.getPoint(u),q=canal.getTangent(u);
  const dist=(x-p.x)*q.y-(y-p.y)*q.x;
  const a=smooth(u,.27,.53);
  const r=a*dist*(.18-.91*(1-smooth(Math.abs(dist),0,.36)));
  const shorten=a*(.138+.208*u);
  // Maintain the vesicouterine space along the lower anterior wall.
  const contact=smooth(-dist,.18,.55)*(1-smooth(y,.39,.81));
  return [-q.x*shorten+q.y*r,(-q.y*shorten-q.x*r)*(1-.9*contact),.16*a*z];
}

export function makeUterus(variant) {
  const group=new T.Group(),layers=surface(),lining=surface(),serosa=surface();
  const rng=randomStream(381), detail=randomStream(713);
  // Fibres and vascular arches are embedded in the same co-deforming cut.
  for(const side of [-1,1]){
    const at=(u,d,z,brightness=1)=>{
      const p=section(u,side,d);
      return [p.x,p.y,z,brightness,u];
    };
    layers.grid(160,66,0xc36272,(u,v)=>{
      const d=.22+.756*v;
      const f=v*14+.72*sin(12*u+6*v+side)+.44*cos(34*u-2*v)+.21*sin(17*v-9*u);
      const light=.89+.135*sin(tau*f)+.116*cos(tau*f*1.7+23*u)+.062*sin(319*u+v*30)
        +.16*rng()-.29*Math.pow(2*v-1,10);
      return at(u,d,.009+.029*sin(PI*v)+.003*sin(tau*f),light);
    });
    // Narrow bundles interlace in changing directions around the cavity.
    for(let i=0;i<104;i++){
      const start=.02+.88*rng(),length=Math.min(.998-start,.07+.22*rng());
      const r=.004+.011*rng(),offset=.284+.625*rng(),slope=(rng()-.5)*.15;
      layers.strand(16,t=>r*(.06+.94*sin(PI*t)),i%4===0?0x9e4e63:0xeb9093,t=>{
        const u=start+t*length;
        const d=offset+slope*(t-.5)+.031*sin(25*u+i)+.024*sin(8*u+17*offset);
        return at(u,d,.009+.029*sin(PI*(d-.22)/.756),.87);
      },5);
    }
    // Arcuate branches in the muscle and finer radial branches on the cut.
    for(const [j,tint] of [0x8a2e4c,0x655379].entries()){
      const base=u=>.64+.115*sin(13*u+side)+.077*cos(34*u)+.061*j;
      layers.strand(102,f=>.014*(1-.56*f),tint,f=>{
        const u=.241+.698*f;
        return at(u,base(u),.042+.006*sin(34*u));
      });
      for(let i=0;i<7;i++){
        const a=.33+.089*i+.021*j;
        const start=.042+.006*sin(34*a);
        const level=a+.041+.007*sin(10);
        layers.strand(24,f=>.011-.005*f,tint,f=>{
          const u=a+.041*f+.007*sin(10*f);
          return at(u,mix(base(a),.207,f),mix(start,.047,f));
        });
        if(j)continue;
        // Both daughters start at the radial artery tip. Straight arterioles
        // end in basalis, the winding branch reaches the functional layer.
        const handed=i%2?1:-1, turns=2.1+.85*detail();
        const spiral=f=>{
          const theta=tau*turns*f;
          const radius=.0105*smooth(f,0,.33);
          return [level+handed*(.012*f+radius*sin(theta)),.207-.173*f,.047+radius*cos(theta)];
        };
        lining.strand(15,t=>.007-.004*t,0x9f3546,t=>
          at(level-.026*t*handed,.207-.044*t,.047-.003*t));
        lining.strand(64,t=>.008-.003*t,0xa12539,t=>at(...spiral(t)),7);
        const [u,d,z]=spiral(1);
        for(const sign of [-1,1])lining.strand(12,t=>.005*(1-.72*t),0xae3641,t=>
          at(u+sign*.024*t,d-.012*sin(PI*t)+.009*t,z-.015*t));
      }
    }
    // A retained basal band borders the irregular, shedding functional layer.
    lining.grid(150,17,0xf3ab89,(u,v)=>{
      const f=sin(118*u+v*2)*.1+cos(256*u+v*7)*.12+rng()*.24;
      const basal=smooth(v,.7,.89);
      return at(u,.22*v,.011+.031*sin(PI*v)+.008*f,
        .82+f-.28*basal-.24*(1-smooth(v,0,.23)));
    });
    // Glands open into the cavity. Their short, blind bases remain on
    // the basal side of the shedding plane and do not enter myometrium.
    lining.grid(150,6,0xaf5f62,(u,v)=>at(.305+.695*u,.166+.048*v,
      .034+.009*sin(PI*v),.77+.13*sin(99*u+v*4)+.18*detail()));
    for(let i=0;i<30;i++){
      const a=.32+.645*(i+.3+.4*detail())/30;
      const phase=detail()*tau,span=.166+.027*detail(),curl=8+detail()*8;
      const duct=t=>at(a+.005*sin(curl*t+phase),.005+span*t,.034+.012*sin(t*PI));
      lining.strand(20,t=>.006+.007*t+.003*cos(t*16+phase),0xffc49e,duct);
      lining.strand(20,t=>.004*(1-t*t*t),0x9a514a,t=>{
        const p=duct(t);
        p[2]+=.006+.007*t+.003*cos(t*16+phase);
        return p;
      },5);
    }
    // Arcs of smooth muscle in transverse section where bundles turn
    // out of the plane. They follow the same shortening wave as the wall.
    for(let i=0;i<23;i++){
      const a=.34+.60*detail(),d=.31+.53*detail();
      for(let j=0;j<5;j++){
        const x=a+.011*cos(tau*j/5),y=d+.031*sin(tau*j/5);
        layers.grid(7,7,j%2?0xc6747a:0xdc8887,(u,v)=>
          at(x+.005*cos(PI*u),y+.017*sin(PI*u)*cos(tau*v),
            .037+.012*sin(PI*u)*sin(tau*v),.72+.23*sin(PI*u)));
      }
    }
    layers.grid(150,7,0xf9b8a1,(u,v)=>at(u,.976+.024*v,.012*sin(PI*v),.75+.22*sin(PI*v)));
  }
  function arch(u,v,d,front) {
    const a=section(u,-1,d),b=section(u,1,d);
    const r=a.distanceTo(b)*.5;
    const p=a.lerp(b,.5-.5*cos(v*PI));
    return [p.x,p.y,(front?1:-1)*r*sin(v*PI)*(d===0?2.1:1.06),
      .66+.105*sin(u*139+3*v)+.19*sin(v*PI),u];
  }
  layers.grid(92,30,0x985067,(u,v)=>arch(u,v,1,false));
  lining.grid(92,16,0x742a43,(u,v)=>arch(u,v,0,false));
  serosa.grid(96,36,0xffffff,(u,v)=>arch(u,v,1,true));
  const skin=serosa.mesh('Perimetrium',membrane());
  const muscle=layers.mesh('Myometrium'), endo=lining.mesh('Endometrium');
  // The endocervical canal is a passage for debris. Its own mucosa remains
  // intact, distinct from the shedding endometrium above the internal os.
  for(const [mesh,color] of [[endo,0xb28096],[muscle,0x9f6d86]]) {
    const tint=mesh.geometry.attributes.color, stroma=new T.Color(color);
    for(let i=0;i<tint.count;i++) {
      const u=mesh.userData.level[i];
      const f=.75*(1-smooth(u,.222,.31));
      if(!f)continue;
      const light=.83+.095*sin(154*u)+.21*rng();
      tint.setXYZ(i,mix(tint.getX(i),stroma.r*light,f),
        mix(tint.getY(i),stroma.g*light,f),mix(tint.getZ(i),stroma.b*light,f));
    }
  }
  const tint=muscle.geometry.attributes.color;
  const pigment=tint.array.slice();
  endo.userData.key='endometrium';
  muscle.userData.key='myometrium';
  group.add(muscle,endo,skin);
  const flex=[muscle,endo,skin].map(mesh=>deformation(mesh,displacement));

  // Small irregular fragments travel inside the cavity, never in the muscle.
  const flake=new T.IcosahedronGeometry(1,1);
  const attr=flake.attributes.position;
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i),y=attr.getY(i);
    attr.setXYZ(i,x*(.8+.19*cos(y*9)),y,attr.getZ(i)+.4*sin(y*5));
  }
  flake.computeVertexNormals();
  const fragments=new T.InstancedMesh(flake,new T.MeshPhongMaterial({color:0xff9267}),13);
  fragments.name='Shed functionalis';
  fragments.frustumCulled=false;
  const tmp=new T.Object3D();
  group.add(fragments);

  const targets={};
  const samples={
    uterus:[.81,1,.71],endometrium:[.602,-1,.117],myometrium:[.614,1,.47],
    vessel:[.614,1,.47],report:[.67,-1,.5],
  };
  for(const key of Object.keys(samples))targets[key]=new V();
  const forces=new Float32Array(1025);
  const amp=u=>forces[Math.round(1024*u)];
  function here(u,side,d,z=.055) {
    const p=section(u,side,d);
    const delta=displacement(p.x,p.y,z,u);
    return p.setZ(z).addScaledVector(new V(...delta),amp(u));
  }
  function update(view) {
    for(let i=0;i<forces.length;i++)forces[i]=strength(view.t,i/1024,variant);
    skin.material.uniforms.opacity.value=view.glass;
    for(const bend of flex)bend(amp);
    // A band of higher reflectance tracks the shortening fibres only.
    for(let i=0;i<tint.count;i++) {
      const u=muscle.userData.level[i];
      const f=amp(u)*smooth(u,.29,.49);
      tint.setXYZ(i,pigment[3*i]*(1+.26*f),pigment[3*i+1]*(1+.83*f),pigment[3*i+2]*(1+.71*f));
    }
    tint.needsUpdate=true;
    for(const [key,args] of Object.entries(samples))targets[key].copy(here(...args));
    for(let i=0;i<fragments.count;i++){
      const a=(view.t*2.1+i*.618034)%1;
      const u=(.91-.07*(i%5))*(1-a*smooth(a,0,.115));
      const side=i%2?1:-1;
      const p=here(u,side,0,.015),q=here(u,-side,0,.015);
      const gap=p.distanceTo(q);
      const detach=smooth(a,.018,.138);
      tmp.position.copy(p.lerp(q,mix(.036,.5+.16*sin(i+13*a),detach)));
      const tangent=canal.getTangent(u);
      tmp.rotation.z=Math.atan2(-tangent.x,tangent.y)+.35*detach*sin(16*a+i);
      const r=smooth(a,0,.034)*(1-smooth(a,.87,1));
      tmp.scale.set(.205*r*gap,r*(.039+.016*cos(i)),.009*r);
      tmp.updateMatrix();
      fragments.setMatrixAt(i,tmp.matrix);
    }
    fragments.instanceMatrix.needsUpdate=true;
  }
  return {group,targets,update,here};
}
