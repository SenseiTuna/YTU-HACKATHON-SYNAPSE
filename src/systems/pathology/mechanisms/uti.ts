import type { Mechanism } from './types.ts';
import * as T from 'three';

type P = [number, number, number];
type XY = [number, number];
const {sin, cos, PI, exp, hypot} = Math;
const tau = 2 * PI;
const {lerp, smoothstep} = T.MathUtils;
const width = 3.28, depth = 1.47, basal = -.83, bottom = -1.88;
const focus = (x:number,z:number) => exp(-.43*(x-.24)**2-.32*(z-.38)**2);
const edge = (x:number) => 1-.017*x*x+.037*sin(x*2.1);
const ripple = (x:number) => .091*sin(x*1.42)+.027*sin(x*3.9);
const zAt = (x:number,z:number) => z*edge(x)+ripple(x);
const relief = (x:number,z:number) => .104*sin(1.81*x+z)+.05*cos(x-2.4*z)+.019*x*x+.029*z*z;
const lift = (x:number,y:number,z:number) => .69*focus(x,z)*smoothstep(y,bottom,basal);
function tissue(x:number,y:number,z:number,e=0):P {
  return [x,y+relief(x,z)+lift(x,y,z)*e,zAt(x,z)];
}

function generator(seed:number) {
  return () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
}

// All cut surfaces use the same material coordinates. Oedema adds depth to
// the lamina propria. The epithelium above it rides on the displaced matrix.
class Sheet {
  rest:number[] = [];
  hot:number[] = [];
  color:number[] = [];
  blush:number[] = [];
  index:number[] = [];

  grid(n:number,m:number,hex:number,red:number,
       sample:(u:number,v:number)=>P,grain=.045) {
    const offset=this.rest.length/3;
    const c=new T.Color(hex), d=new T.Color(red);
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const [x,y,z]=sample(i/n,j/m);
      const k=1+grain*(sin(x*32+z*9+y*18)+.72*cos(z*51-y*22)+.41*sin(87*x-36*y+7*z));
      const f=focus(x,z);
      this.rest.push(...tissue(x,y,z));
      this.hot.push(...tissue(x,y,z,1));
      this.color.push(c.r*k,c.g*k,c.b*k);
      this.blush.push(lerp(c.r,d.r,f)*k,lerp(c.g,d.g,f)*k,lerp(c.b,d.b,f)*k);
      if(i&&j){
        const r=offset+i*(m+1)+j;
        this.index.push(r-m-2,r-1,r,r-m-2,r,r-m-1);
      }
    }
  }

  // A tapered, curved fibre in the plane of the exposed section.
  thread(n:number,hex:number,red:number,line:(t:number)=>P,radius:(t:number)=>number,sides=6){
    const spine=Array.from({length:n+1},(_,i)=>line(i/n));
    this.grid(n,sides,hex,red,(u,v)=>{
      const i=Math.round(u*n),[x,y,z]=spine[i],a=spine[Math.max(0,i-1)],b=spine[Math.min(n,i+1)];
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),r=radius(u);
      return [x-sin(angle)*r*cos(tau*v),y+cos(angle)*r*cos(tau*v),z+r*sin(tau*v)];
    });
  }

  mount(root:T.Group,name:string,roughness:number) {
    const g=new T.BufferGeometry();
    const position=new T.Float32BufferAttribute(this.rest,3);
    const raised=new T.Float32BufferAttribute(this.hot,3);
    g.setIndex(this.index);
    g.setAttribute('position',raised);
    g.computeVertexNormals();
    const liftedNormals=g.getAttribute('normal') as T.BufferAttribute;
    g.deleteAttribute('normal');
    g.setAttribute('position',position);
    g.computeVertexNormals();
    g.setAttribute('color',new T.Float32BufferAttribute(this.color,3));
    g.morphAttributes.position=[raised];
    g.morphAttributes.normal=[liftedNormals];
    g.morphAttributes.color=[new T.Float32BufferAttribute(this.blush,3)];
    const mesh=new T.Mesh(g,new T.MeshStandardMaterial({
      vertexColors:true,side:T.DoubleSide,roughness,metalness:0,
    }));
    mesh.name=name;
    root.add(mesh);
    return (e:number)=>{mesh.morphTargetInfluences![0]=e;};
  }
}

// Voronoi cells clipped to a single histological section. The bevel at each
// perimeter is much shallower than the dome over the centre of an umbrella cell.
function mosaic(sites:XY[],w:number,low:number,high:number,draw:(a:XY,p:XY[],i:number)=>void){
  sites.forEach(([x,z],i)=>{
    let p:XY[]=[[-w,low],[w,low],[w,high],[-w,high]];
    for(const [u,v] of sites){
      const dx=u-x,dz=v-z,d=dx*dx+dz*dz;
      if(d<1e-10)continue;
      const side=([a,b]:XY)=>2*((a-x)*dx+(b-z)*dz)-d;
      const next:XY[]=[];
      for(let j=0;j<p.length;j++){
        const a=p[j],b=p[(j+1)%p.length],s=side(a),t=side(b);
        if(s<=0)next.push(a);
        if((s<=0)!==(t<=0))next.push([lerp(a[0],b[0],s/(s-t)),lerp(a[1],b[1],s/(s-t))]);
      }
      p=next;
    }
    if(p.length<3)return;
    const cx=p.reduce((a,q)=>a+q[0],0)/p.length,cz=p.reduce((a,q)=>a+q[1],0)/p.length;
    draw([cx,cz],p,i);
  });
}

function lip(p:XY[],u:number):XY {
  const s=(u%1)*p.length, i=Math.floor(s),t=s-i,a=p[i],b=p[(i+1)%p.length];
  const end=[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
  // Small round-off near a cell corner preserves straight contact edges.
  const c=t<.5?p[(i+p.length-1)%p.length]:p[(i+2)%p.length];
  const f=.048*(1-smoothstep(Math.min(t,1-t),0,.18));
  return [lerp(end[0],c[0],f),lerp(end[1],c[1],f)];
}

function umbrella(sheet:Sheet) {
  const rand=generator(913),sites:XY[]=[];
  for(let row=0;row<4;row++)for(let k=0;k<8;k++){
    sites.push([(k-3.5+.36*(rand()-.5)+.32*(row%2-.5))*width/4,
      (row-1.5+.41*(rand()-.5))*depth/2]);
  }
  mosaic(sites,width,-depth,depth,([cx,cz],p,i)=>{
    const bulge=.104+.086*rand();
    const tint=[0xe4a08d,0xe8ac99,0xeab09a,0xda9688,0xe6a794][i%5];
    const rings=[.001,.21,.42,.62,.78,.88,.94,.975,.991,1];
    sheet.grid(p.length*6,rings.length-1,tint,0xc95650,(u,v)=>{
      const [a,b]=lip(p,u),r=rings[Math.round(v*(rings.length-1))];
      const x=lerp(cx,a,r),z=lerp(cz,b,r);
      const dome=bulge*(1-.77*r*r)+.009*sin(x*28+z*9)*cos(13*z);
      const join=.026*exp(-((r-.932)**2)/.0017)-.07*smoothstep(r,.96,1);
      return [x,.094+dome+join,z];
    },.032);
  });
}

type Side = (x:number,y:number,d:number)=>P;
function cutFace(s:Sheet,span:number,map:Side) {
  const rand=generator(1447),sites:XY[]=[];
  // Smaller basal cells, then three staggered intermediate rows. The broad
  // terminal cells cap several smaller cells at once.
  for(let row=0;row<5;row++){
    const count=Math.round(2*span/[.154,.228,.252,.292,.64][row]);
    const y=[-.735,-.548,-.351,-.144,.035][row];
    for(let k=0;k<count;k++)sites.push([
      (2*(k+.5+.45*(rand()-.5))/count-1)*span,y+.066*(rand()-.5),
    ]);
  }
  mosaic(sites,span,basal+.014,.082,([x,y],p,i)=>{
    const lower=y<-.64,apex=y>-.06;
    const tint=lower?0xb06c79:apex?0xe7a994:[0xce8581,0xd89489,0xc98082][i%3];
    const raised=.026+.013*rand();
    s.grid(p.length*2,3,tint,0xc85d5d,(u,v)=>{
      const [a,b]=lip(p,u),r=Math.max(.002,Math.sqrt(v))*.996;
      return map(lerp(x,a,r),lerp(y,b,r),.003+raised*(1-r*r));
    });
    const reach=Math.min(...p.map(([a,b])=>hypot(a-x,b-y)));
    const rx=Math.min(apex?.081:lower?.034:.053,.54*reach),ry=Math.min(lower?.061:.04,.57*reach);
    const tilt=(rand()-.5)*.94;
    s.grid(9,4,lower?0x633950:0x84465a,0x783b4c,(u,v)=>{
      const a=rx*cos(tau*u)*sin(PI*v),b=ry*sin(tau*u)*sin(PI*v);
      return map(x+cos(tilt)*a-sin(tilt)*b,y+sin(tilt)*a+cos(tilt)*b,
        raised-.003+.017*cos(PI*v));
    });
  });
}

function section(sheet:Sheet) {
  const faces:[number,Side][]=[
    [width,(x,y,d)=>[x,y,depth+d]],[width,(x,y,d)=>[x,y,-depth-d]],
    [depth,(z,y,d)=>[width+d,y,z]],[depth,(z,y,d)=>[-width-d,y,z]],
  ];
  for(const [span,map] of faces){
    const steps=Math.ceil(18*span);
    sheet.grid(steps,14,0xd69a8f,0xe38679,(u,v)=>map((2*u-1)*span,lerp(bottom,basal-.034,v),
      .013*sin(17*u+5*v)*sin(PI*v)));
    sheet.grid(steps,3,0xf6c2a6,0xf0b399,(u,v)=>map((2*u-1)*span,
      lerp(basal-.034,basal+.017,v),.008+.012*sin(PI*v)));
    sheet.grid(steps,10,0x935562,0x833e50,(u,v)=>map((2*u-1)*span,lerp(basal+.015,.09,v),0));
    cutFace(sheet,span,map);
  }
  for(const y of [bottom,.081])sheet.grid(69,32,y===bottom?0xb6726e:0xad5556,0x9d4847,
    (u,v)=>[(2*u-1)*width,y,(2*v-1)*depth]);
}

// A longitudinal section of a postcapillary venule. Along its length the
// flattened endothelial margins and the cells follow one continuous lumen.
const venule = (x:number) => -1.495+.064*sin(2.4*x+.3)+.046*cos(3*x);
const calibre = (x:number) => .118+.018*cos(x*3.4)+.018*sin(x*1.7);
function propria(sheet:Sheet){
  const rand=generator(317);
  for(const side of [-1,1]){
    for(let i=0;i<124;i++){
      const start=-width+rand()*(2*width-.42),len=Math.min(.31+rand()*1.6,width-start);
      const y=bottom+.058+.87*rand(),phase=rand()*tau;
      const thick=.004+.013*rand();
      sheet.thread(13,i%3===0?0xbc776e:0xeeb9a5,0xe29e88,t=>{
        const x=start+len*t;
        return [x,y+.041*sin(6*t+phase)+.024*cos(17*t+phase),side*(depth+.009)];
      },t=>thick*(.06+.94*sin(PI*t)),4);
    }
    for(let i=0;i<40;i++){
      const x=(2*rand()-1)*(width-.16),y=-1.795+rand()*.855;
      const length=.061+.066*rand(),slope=.084*(rand()-.5);
      sheet.thread(8,0x965160,0x8e4b5b,t=>[x+length*(2*t-1),y+slope*(t-.5)+.009*sin(7*t),
        side*(depth+.017)],t=>.014*sin(PI*t),5);
    }
  }
  // Arteriole, superficial capillary arches and venous tributaries stay
  // entirely below the basement membrane, including in the swollen pose.
  const feed=(x:number)=>-1.721+.047*cos(3.4*x+1);
  sheet.thread(82,0xb34441,0xb62229,u=>{
    const x=lerp(-width,width,u);
    return [x,feed(x),depth+.026];
  },t=>.039+.008*cos(27*t),9);
  for(let i=0;i<6;i++){
    const a=[-3.09,-2.19,-.95,.12,1.31,2.18][i],b=a+[.71,.93,.73,1.02,.61,.83][i];
    const peak=[-1.09,-.99,-1.05,-1.0,-1.14,-1.07][i];
    const bend=.042+.035*sin(i*2);
    const loop=(u:number):P=>{
      const x=lerp(a,b,u)+bend*sin(13*u+i)*sin(PI*u);
      const arch=1-Math.abs(2*u-1)**(4+i%4);
      const y=lerp(lerp(feed(a),venule(b),u),peak+.056*sin(13*u+i),arch);
      const behind=1-smoothstep(Math.abs(y-venule(x)),.104,.236);
      return [x,y,depth+.031+.008*sin(u*15)-behind*.031];
    };
    sheet.thread(45,0xaf4247,0xad222b,loop,t=>.018+.009*cos(tau*t),7);
    if(i===4)continue;
    const from=loop(.25+.055*cos(5*i)),to=loop(.77+.09*sin(i));
    sheet.thread(26,0xab4952,0x9f222d,t=>[lerp(from[0],to[0],t)+.041*sin(4*PI*t),
      lerp(from[1],to[1],t)-(.092+.055*(i%3))*sin(PI*t)+.033*sin(4*PI*t+i)*sin(PI*t),lerp(from[2],to[2],t)],
      t=>.011+.002*sin(tau*t),6);
  }
  sheet.grid(112,9,0x742736,0x6e1c32,(u,v)=>{
    const x=width*(2*u-1);
    return [x,venule(x)+calibre(x)*(2*v-1),depth+.044-.011*sin(PI*v)];
  });
  for(const side of [-1,1]){
    sheet.grid(123,8,0xd66d69,0xbf4246,(u,v)=>{
      const x=width*(2*u-1);
      return [x,venule(x)+side*(calibre(x)+.034*v),depth+.043+.032*sin(PI*v)];
    });
    for(let i=0;i<23;i++){
      const x=(i+.48)*width*2/23-width;
      sheet.thread(9,0x743450,0x692e49,t=>{
        const a=x+.117*(t-.5);
        return [a,venule(a)+side*(calibre(a)+.017),depth+.074];
      },t=>.012*sin(PI*t),5);
    }
  }
}

function cells(root:T.Group) {
  const disc=new T.LatheGeometry([0,.28,.59,.85,1,.85,.59,.28,0].map((x,i)=>
    new T.Vector2(x,[-.16,-.18,-.26,-.26,0,.26,.26,.18,.16][i])),15);
  const make=(name:string,geometry:T.BufferGeometry,count:number,color:number) => {
    const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color,roughness:.46}),count);
    mesh.name=name;
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(mesh);
    return mesh;
  };
  const rbc=make('Erythrocytes',disc,25,0xdf5b4d);
  const destinations=[-.88,-.49,-.08,.39,.84,1.19];
  const granulocyte=new T.SphereGeometry(1,21,14);
  const a=granulocyte.attributes.position;
  for(let j=0;j<a.count;j++){
    const x=a.getX(j),y=a.getY(j),z=a.getZ(j);
    const k=1+.046*cos(9*x+3*z)*sin(11*y+5*z)+.022*cos(15*x-14*z);
    a.setXYZ(j,x*k,y*k,z*k);
  }
  granulocyte.computeVertexNormals();
  const neutro=make('Neutrophils at the section plane',granulocyte,destinations.length,0xe7cac2);
  const nuclei=make('Segmented nuclei',new T.SphereGeometry(1,11,8),destinations.length*3,0x654060);
  const granules=make('Cytoplasmic granules',new T.SphereGeometry(1,6,4),destinations.length*14,0xb78593);
  const obj=new T.Object3D();
  function stamp(m:T.InstancedMesh,i:number,x:number,y:number,z:number,sx:number,sy:number,sz:number,
                 pitch:number,roll:number){
    obj.position.set(x,y,z);
    obj.rotation.set(pitch,0,roll,'ZXY');
    obj.scale.set(Math.max(sx,.00001),Math.max(sy,.00001),Math.max(sz,.00001));
    obj.updateMatrix();
    m.setMatrixAt(i,obj.matrix);
  }
  return (t:number,e:number)=>{
    for(let i=0;i<rbc.count;i++){
      const u=(i+.48+t*6.13)/rbc.count%1,x=width*(u*2-1);
      const a=.073*smoothstep(Math.min(u,1-u),0,.019);
      const [px,py,pz]=tissue(x,venule(x)+.027*sin(i*12.7+17*u),depth+.074,e);
      stamp(rbc,i,px,py,pz,a,a,a,1.1+.31*sin(i+11*u),i+4*u);
    }
    // A section through the inflammatory infiltrate exposes segmented nuclei.
    // Cells first appear in the venule, then move into the neighbouring tissue.
    for(let i=0;i<destinations.length;i++){
      const start=.60+.022*((i*5)%6),u=smoothstep(t,start,.965+.006*i);
      const x=destinations[i]+.16*sin(tau*u+i)*sin(PI*u);
      const target=[-1.09,-.79,-.51,-.92,-.61,-1.05][i];
      const y=lerp(venule(x),target,u);
      const [px,py,pz]=tissue(x,y,depth+.094,e);
      const r=.128*smoothstep(t,start-.075,start+.039);
      const stretch=1+.25*sin(PI*u);
      stamp(neutro,i,px,py,pz,r/stretch,r*stretch,r*.81,0,.17*sin(8*u+i));
      for(let j=0;j<3;j++){
        const w=1.81*j+2*i+.6*u;
        stamp(nuclei,3*i+j,px+r*.355*cos(w),py+r*.37*sin(w),pz+.72*r,
          r*.238,r*.357,r*.167,0,w+.11);
      }
      for(let j=0;j<14;j++){
        const w=2.4*j+i,rho=r*(.68+.11*sin(16*j+i));
        stamp(granules,14*i+j,px+rho*cos(w),py+rho*sin(w),pz+.53*r,r*.072,r*.066,r*.07,0,0);
      }
    }
    rbc.instanceMatrix.needsUpdate=true;
    for(const m of [neutro,nuclei,granules]){
      m.visible=t>.525;
      m.instanceMatrix.needsUpdate=true;
    }
  };
}

// A rod and its two daughters share topology. Midcell constriction closes
// into two rounded poles while the outer poles separate. Fine surface pili
// are merged with the cell envelope to keep one draw per dividing pair.
function bacillus(){
  const rest:number[]=[],waist:number[]=[],divided:number[]=[],ink:number[]=[],index:number[]=[];
  const gold=new T.Color(0xd79a35),hair=new T.Color(0x986329),rand=generator(5382);
  function grid(n:number,m:number,color:T.Color,fn:(u:number,v:number,f:number)=>P){
    const base=rest.length/3;
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const u=i/n,v=j/m;
      rest.push(...fn(u,v,0));
      const [x,y,z]=fn(u,v,1);
      // A pinched intermediate shape closes both new poles before they part.
      waist.push(x-.034*Math.sign(x),y,z);
      divided.push(x,y,z);
      const k=.87+.21*rand();
      ink.push(k*color.r,k*color.g,k*color.b);
      if(i&&j){
        const p=base+i*(m+1)+j;
        index.push(p-m-2,p-1,p,p-m-2,p,p-m-1);
      }
    }
  }
  for(const sign of [-1,1]){
    grid(19,14,gold,(u,v,f)=>{
      const a=tau*v,tip=Math.max(0,(u-.69)/.31)*PI*.5;
      const waist=Math.max(0,1-u/.31)*PI*.5;
      const r=.082*cos(tip)*lerp(1,cos(waist),f)*(1+.026*cos(3*a+4*u));
      const x=lerp(.145*Math.min(1,u/.69),.116+.225*smoothstep(u,.31,.69)-.082*sin(waist),f);
      return [sign*(x+.082*sin(tip)),r*cos(a),r*sin(a)+sign*.011*sin(PI*u)*f];
    });
    for(let i=0;i<20;i++){
      const a=i*2.399+.11*sign,x=.011+.13*rand(),l=.046+.05*rand(),bend=.49*(rand()-.5);
      grid(3,4,hair,(u,v,f)=>{
        const angle=a+bend*u*u,r=.077+l*u+.005*cos(tau*v);
        return [sign*(x*(1+.58*f)+.112*f+.021*u+.005*sin(tau*v)),r*cos(angle),r*sin(angle)];
      });
    }
  }
  const g=new T.BufferGeometry();
  const split=new T.Float32BufferAttribute(divided,3);
  const constricted=new T.Float32BufferAttribute(waist,3);
  g.setIndex(index);
  g.setAttribute('position',split);
  g.computeVertexNormals();
  const normal=g.getAttribute('normal') as T.BufferAttribute;
  g.deleteAttribute('normal');
  g.setAttribute('position',constricted);
  g.computeVertexNormals();
  const midNormal=g.getAttribute('normal') as T.BufferAttribute;
  g.deleteAttribute('normal');
  g.setAttribute('position',new T.Float32BufferAttribute(rest,3));
  g.setAttribute('color',new T.Float32BufferAttribute(ink,3));
  g.computeVertexNormals();
  g.morphAttributes.position=[constricted,split];
  g.morphAttributes.normal=[midNormal,normal];
  return g;
}

// Trace the apical surface once at construction. Interpolation of its two
// measured heights is exact because swelling only changes Y.
function heightSampler(caps:Sheet){
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),hit=new T.Vector3(),bary=new T.Vector3();
  const ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0));
  // Bin projections once so a landing probe visits only nearby triangles.
  const bins=new Map<number,number[]>();
  for(let i=0;i<caps.index.length;i+=3){
    a.fromArray(caps.rest,3*caps.index[i]);
    b.fromArray(caps.rest,3*caps.index[i+1]);
    c.fromArray(caps.rest,3*caps.index[i+2]);
    for(let u=Math.floor(6*Math.min(a.x,b.x,c.x));u<=Math.floor(6*Math.max(a.x,b.x,c.x));u++){
      for(let v=Math.floor(6*Math.min(a.z,b.z,c.z));v<=Math.floor(6*Math.max(a.z,b.z,c.z));v++){
        const id=100*u+v;
        if(!bins.has(id))bins.set(id,[]);
        bins.get(id)!.push(i);
      }
    }
  }
  return (x:number,z:number)=>{
    ray.origin.set(x,3,z);
    let y=-Infinity,h=0;
    for(const i of bins.get(100*Math.floor(6*x)+Math.floor(6*z))??[]){
      const j=3*caps.index[i],k=3*caps.index[i+1],l=3*caps.index[i+2];
      a.fromArray(caps.rest,j);b.fromArray(caps.rest,k);c.fromArray(caps.rest,l);
      if(!ray.intersectTriangle(a,b,c,false,hit)||hit.y<=y)continue;
      T.Triangle.getBarycoord(hit,a,b,c,bary);
      y=hit.y;
      h=caps.hot[j+1]*bary.x+caps.hot[k+1]*bary.y+caps.hot[l+1]*bary.z;
    }
    if(!Number.isFinite(y)){
      const localZ=(z-ripple(x))/edge(x);
      y=.081+relief(x,localZ);
      h=y+lift(x,.081,localZ);
    }
    return [y,h] as XY;
  };
}

function colonisation(root:T.Group,caps:Sheet){
  const shape=bacillus(),coat=new T.MeshStandardMaterial({vertexColors:true,roughness:.41,side:T.DoubleSide});
  const sample=heightSampler(caps);
  // The first three are readily followed in the lumen. Separate landings
  // seed a loose cluster, rather than a uniform coating of the entire wall.
  const landings=[
    [.19,.36,-.15,.03,.411,.53],[-.86,.26,.49,.066,.454,.603],
    [1.21,.38,-.54,.104,.482,.58],[.56,-.42,.28,.22,.545,.70],
    [-.49,-.61,-.26,.276,.595,.735],[.66,.98,.17,.305,.626,.78],
    [-.43,.91,-.37,.367,.654,.79],[1.57,-.37,.34,.451,.72,.85],
  ];
  const entries=[
    [-1.82,1.66,-1],[-2.29,1.89,.03],[-2.88,1.46,.48],[-.52,1.43,-.65],
    [-2.71,1.38,-.74],[-1.66,1.80,.82],[-2.63,1.62,.46],[-.54,1.76,-.73],
  ];
  const rods=landings.map(([x,z,angle,start,land,birth],i)=>{
    const mesh=new T.Mesh(shape,coat);
    mesh.name='Uropathogenic E. coli '+(i+1);
    root.add(mesh);
    const cx=cos(angle),cz=sin(angle);
    const points=Array.from({length:25},(_,j)=>{
      const d=(j-12)*.035;
      const [base,hot]=sample(x+d*cx,z+d*cz);
      return {d,base,hot};
    });
    return (t:number,e:number)=>{
      const show=smoothstep(t,start,start+.064);
      mesh.visible=show>.001;
      const pinch=smoothstep(t,birth,birth+.107),split=smoothstep(t,birth+.107,birth+.147);
      mesh.morphTargetInfluences![0]=pinch-split;
      mesh.morphTargetInfluences![1]=split;
      const half=.227+.162*pinch+.034*split;
      const reach=Math.floor(.78*half/.035);
      const l=points[12-reach],r=points[12+reach];
      const slope=T.MathUtils.clamp(lerp(r.base-l.base,r.hot-l.hot,e)/(r.d-l.d),-.58,.58);
      let height=-Infinity;
      for(const p of points){
        if(Math.abs(p.d)>half)continue;
        const d=Math.max(0,Math.abs(p.d)-half+.082);
        const y=lerp(p.base,p.hot,e)-p.d*slope+Math.sqrt(Math.max(0,.082**2-d*d));
        height=Math.max(height,y);
      }
      const progress=smoothstep(t,start,land),free=1-progress;
      const drift=sin(PI*progress);
      const [inlet,level,lateral]=entries[i];
      mesh.position.set(lerp(inlet,x,progress)+.09*drift*sin(7*progress+i),
        lerp(level,height+.021,progress)+drift*(.46+.071*sin(7*progress+i)),
        lerp(lateral,z,progress)+drift*.16*cos(4*progress+i));
      mesh.rotation.set(0,-angle+.51*free*sin(i+7*progress),
        Math.atan(slope)+free*.79*sin(i*2+4*progress),'YXZ');
      mesh.scale.setScalar(show);
    };
  });
  return (t:number,e:number)=>{for(const update of rods)update(t,e);};
}

function build(root:T.Group){
  const caps=new Sheet(),wall=new Sheet(),bed=new Sheet();
  umbrella(caps);
  section(wall);
  propria(bed);
  const skin=caps.mount(root,'Umbrella cells',.32);
  const layers=wall.mount(root,'Urothelium, basement membrane and lamina propria',.57);
  const vessels=bed.mount(root,'Subepithelial vascular and collagen network',.5);
  const infection=colonisation(root,caps);
  const blood=cells(root);
  const pose=(progress:number)=>{
    const t=T.MathUtils.clamp(progress,0,1);
    const e=smoothstep(t,.61,.992);
    skin(e);layers(e);vessels(e);
    infection(t,e);blood(t,e);
  };
  pose(0);
  return pose;
}

export const mechanism:Mechanism = {
  title:['Sistit · Mesane mukozasında enfeksiyon','Cystitis · Infection of the bladder lining'],
  kind:'change',
  note:['Bu kesit tek bir bakteriyel sistit örneğidir. Bakteriler ve tutunma lifleri büyütülmüş, süre kısaltılmıştır. Her sistit böbrek enfeksiyonuna ilerlemez.',
    'This section illustrates one example of bacterial cystitis. Bacteria and attachment fibres are enlarged and time is compressed. Bladder infections do not always spread to the kidneys.'],
  sources:[
    ['NIDDK · Bladder infection','https://www.niddk.nih.gov/health-information/urologic-diseases/bladder-infection-uti-in-adults/definition-facts'],
    ['Physiological Reviews · The urothelium','https://pmc.ncbi.nlm.nih.gov/articles/PMC7717127/'],
    ['Nature Reviews Microbiology · Urinary tract infections','https://pmc.ncbi.nlm.nih.gov/articles/PMC4457377/'],
    ['Innate immune responses to bladder infection','https://pmc.ncbi.nlm.nih.gov/articles/PMC5242417/'],
    ['University of Utah · Acute cystitis','https://webpath.med.utah.edu/RENAHTML/BLAD061.html'],
  ],
  eye:[.26,.68,1],center:[0,-.21,0],size:[7.12,5.06],
  steps:[
    {at:0,title:['Koruyucu yüzey','Protective lining'],
      text:['İdrara bakan geniş şemsiye hücreleri, alttaki ara ve bazal hücrelerle birlikte ürotelyumu oluşturur.',
        'Broad umbrella cells face the urine. Together with the intermediate and basal cells beneath them, they form the urothelium.'],
      point:[.19,.362,.36]},
    {at:.22,title:['Mesane lümenine geliş','Arrival in the bladder'],
      text:['Üretradan yükselen E. coli bakterileri mesanedeki idrara ulaşır. Kesitte lümen, epitelin üzerindeki boşluktur.',
        'E. coli bacteria ascend the urethra and enter the urine in the bladder. The space above the lining is the lumen.'],
      point:[-.849,1.502,-.388]},
    {at:.44,title:['Yüzeye tutunma','Attachment'],
      text:['Bazı E. coli suşları ince lifleriyle şemsiye hücrelerine tutunur. Böylece idrar akışı bakterileri daha zor uzaklaştırır.',
        'Some strains of E. coli use fine fibres to attach to umbrella cells. This makes them harder to wash away in urine.'],
      point:[.19,.375,.36]},
    {at:.69,title:['Yerel çoğalma','Local multiplication'],
      text:['Tutunan bakteriler bölünerek çoğalabilir. Burada aynı yüzeyde birbirinden ayrılan iki yavru bakteri görülür.',
        'Attached bacteria can multiply by division. Here two daughter cells separate on the same surface.'],
      point:[.4,.613,.335]},
    {at:1,title:['İltihap ve ödem','Inflammation and oedema'],
      text:['Nötrofiller küçük damarlardan çıkarak enfeksiyon odağına göç eder. Epitel altındaki bağ dokusunda sıvı birikir ve mukoza kabarır.',
        'Neutrophils leave small vessels and move towards the infection. Fluid accumulates in the underlying connective tissue and the lining swells.'],
      point:[.39,-.388,1.677]},
  ],
  build,
};
