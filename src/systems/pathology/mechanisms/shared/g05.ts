import * as T from 'three';

export type P=[number,number,number];
export type Line=(u:number,k:number)=>P;
type Radius=number|((u:number,k:number)=>number);
type Point=(u:number,v:number,k:number)=>P;
export const tau=2*Math.PI;
export const {cos,sin,PI,exp}=Math;
export const {smoothstep:E,lerp:L}=T.MathUtils;
export const bell=(x:number)=>exp(-x*x);
export const fract=(x:number)=>x-Math.floor(x);
export const rand=(i:number)=>fract(4519.317*sin(3.81*i+7.92));
export const urine=0xe8af46,blood=0xc94243,vein=0x6c6689;
export function curve(...path:P[]):Line{
  const line=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
  const v=new T.Vector3();
  return u=>line.getPoint(Math.max(0,Math.min(1,u)),v).toArray();
}

// Bake neighbouring cross-sections together. Position, normals and pigment
// have two endpoints, so a contraction can be sampled in either direction.
export class Tissue {
  private xyz:number[][]=[[],[]];
  private colors:number[][]=[[],[]];
  private ix:number[]=[];
  surface(n:number,m:number,color:number,point:Point,end=color,grain=.056){
    const start=this.xyz[0].length/3;
    const pigment=[new T.Color(color),new T.Color(end)];
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      let tone=1;
      for(let k=0;k<2;k++){
        const [x,y,z]=point(i/n,j/m,k),c=pigment[k];
        if(k===0)tone=1+grain*(sin(21*x+16*y-3*z)+.65*cos(39*y-15*z)+.47*sin(39*x-31*y+24*z));
        this.xyz[k].push(x,y,z);
        this.colors[k].push(c.r*tone,c.g*tone,c.b*tone);
      }
      if(i&&j){
        const a=start+i*(m+1)+j;
        this.ix.push(a-m-2,a-1,a,a-m-2,a,a-m-1);
      }
    }
  }
  oval(c:number,p:P,r:P,q=p,s=r,end=c,tilt=0,n=24,grain=.026){
    this.surface(n,Math.ceil(n*.6),c,(u,v,k)=>{
      const a=tau*u,h=PI*v,[x,y,z]=k?q:p,[rx,ry,rz]=k?s:r;
      const w=1+grain*(sin(5*a+4*h)*sin(h)+.7*cos(7*h+3*a)*sin(h));
      const dx=rx*sin(h)*cos(a)*w,dy=ry*sin(h)*sin(a)*w;
      return [x+dx*cos(tilt)-dy*sin(tilt),y+dy*cos(tilt)+dx*sin(tilt),z+rz*cos(h)*w];
    },end);
  }
  // Transverse axis in the section plane. The second radial direction is
  // normal to the centreline even where the vessel leaves the plane.
  tube(c:number,line:Line,r:Radius,n=36,m=10,end=c,open=false){
    const radius=(u:number,k:number)=>typeof r==='number'?r:r(u,k);
    const frames=[0,1].map(k=>Array.from({length:n+1},(_,i)=>{
      const u=i/n;
      const tangent=new T.Vector3(...line(Math.min(1,u+.001),k)).sub(new T.Vector3(...line(Math.max(0,u-.001),k))).normalize();
      const axis=new T.Vector3(-tangent.y,tangent.x,0).normalize();
      const normal=new T.Vector3().crossVectors(tangent,axis);
      return {p:line(u,k),axis,normal,r:radius(u,k)};
    }));
    this.surface(n,m,c,(u,v,k)=>{
      const {p,axis,normal,r}=frames[k][Math.round(u*n)];
      const a=(open?-PI:tau)*v,x=r*cos(a),z=r*sin(a);
      return [p[0]+axis.x*x+normal.x*z,p[1]+axis.y*x+normal.y*z,p[2]+normal.z*z];
    },end);
  }
  // Half-lumen with exposed mucosal lip, cut muscle and serosa.
  duct(line:Line,inner:Radius,wall:number,c=0xc37268,mucosa=0xf1b28f,n=64){
    const r=(u:number,k:number)=>typeof inner==='number'?inner:inner(u,k);
    this.tube(0x935052,line,r,n,16,0x9a4945,true);
    this.tube(c,line,(u,k)=>r(u,k)+wall,n,16,c,true);
    for(const sign of [-1,1]){
      const at=(u:number,k:number,d:number,z:number):P=>{
        const a=line(Math.max(0,u-.001),k),b=line(Math.min(1,u+.001),k),p=line(u,k);
        const alpha=Math.atan2(b[1]-a[1],b[0]-a[0]);
        const offset=sign*(r(u,k)+d);
        return [p[0]-sin(alpha)*offset,p[1]+cos(alpha)*offset,p[2]+z];
      };
      this.surface(n,7,c,(u,v,k)=>at(u,k,v*wall,.013*sin(PI*v)));
      this.tube(mucosa,(u,k)=>at(u,k,wall*.13,.007),wall*.14,n,7);
      this.tube(0xe4a088,(u,k)=>at(u,k,wall*.94,0),wall*.068,n,6);
      for(let j=0;j<3;j++){
        this.tube(j===1?0xb05959:0xd98a7a,(u,k)=>at(u,k,wall*(.36+.155*j+.04*sin(18*u+j)),.013),
          wall*.032,n,5);
      }
    }
  }
  mount(root:T.Group,name:string,opacity=1,roughness=.51){
    const g=new T.BufferGeometry();
    g.setIndex(this.ix);
    for(const i of [1,0]){
      const attr=new T.Float32BufferAttribute(this.xyz[i],3);
      const color=new T.Float32BufferAttribute(this.colors[i],3);
      g.setAttribute('position',attr);
      g.setAttribute('color',color);
      g.computeVertexNormals();
      if(i===1){
        g.morphAttributes.position=[attr];
        g.morphAttributes.color=[color];
        g.morphAttributes.normal=[g.getAttribute('normal') as T.BufferAttribute];
        g.deleteAttribute('normal');
      }
    }
    const material=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness,
      transparent:opacity<1,opacity,depthWrite:opacity>=1});
    const mesh=new T.Mesh(g,material);
    mesh.name=name;
    root.add(mesh);
    return (k:number)=>{mesh.morphTargetInfluences![0]=k;};
  }
}

// Instance fields are overwritten, including hidden instances, on every seek.
export function cells(root:T.Group,name:string,count:number,color:number,detail=12,rbc=false){
  const geometry=rbc?new T.LatheGeometry([0,.42,.81,1,.81,.42,0].map((x,i)=>
    new T.Vector2(x,[-.16,-.21,-.307,0,.307,.21,.16][i])),detail):
    new T.SphereGeometry(1,detail,Math.ceil(detail*.67));
  const m=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color,roughness:.41}),count);
  m.name=name;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.frustumCulled=false;
  root.add(m);
  const o=new T.Object3D();
  return (i:number,p:P,rx:number,ry=rx,rz=rx,tilt=0,pitch=0)=>{
    o.position.set(...p);
    o.scale.set(Math.max(.00001,rx),Math.max(.00001,ry),Math.max(.00001,rz));
    o.rotation.set(pitch,0,tilt,'ZXY');
    o.updateMatrix();
    m.setMatrixAt(i,o.matrix);
    if(i===count-1)m.instanceMatrix.needsUpdate=true;
  };
}

// At the cut face of an open duct, moving cells or fluid parcels trace
// direction. Wrapping is hidden at both section boundaries.
export function stream(root:T.Group,name:string,line:Line,count:number,r:number,color:number,disc=false){
  const place=cells(root,name,count,color,12,disc);
  return (phase:number,k=0,amount=1,start=0,end=1)=>{
    for(let i=0;i<count;i++){
      const u=fract(i/count+phase);
      const p=line(L(start,end,u),k);
      const s=r*E(Math.min(u,1-u),0,.052)*E(amount,.88*rand(i+17),.88*rand(i+17)+.11);
      place(i,p,s,s*(disc?1:1.24),s,.37*sin(9*u+i),disc?1.15+.28*sin(7*u+i):0);
    }
  };
}

// A longitudinally opened renal corpuscle. The vascular pole is on the
// left. The free space around the tuft opens into the tubule on the right.
export function corpuscle(root:T.Group){
  const shell=new Tissue(),vessels=new Tissue(),lining=new Tissue();
  const pole=curve([-3.23,.91,.08],[-2.21,.56,.09],[-1.49,.33,.09],[-.83,.2,.03]);
  const exit=curve([-.83,-.17,.01],[-1.57,-.32,.03],[-2.27,-.61,.08],[-3.15,-1.29,.08]);
  const tubule=curve([1.69,0,.026],[2.23,.08,.026],[2.78,.46,.026],[3.29,.29,.026]);
  shell.duct(tubule,.235,.23,0xcf8e74,0xffcf94);
  vessels.duct(pole,.167,.08,0xad4546,0xde7462);
  vessels.duct(exit,.122,.054,0x943442,0xd36456);
  shell.surface(96,26,0xc48971,(u,v)=>{
    const a=u*tau,h=v*PI*.5;
    return [1.74*cos(a)*sin(h),1.63*sin(a)*sin(h),-1.12*cos(h)-.024];
  });
  for(const sign of [-1,1]){
    const margin:Line=u=>[1.74*cos(.155+u*2.68),sign*1.63*sin(.155+u*2.68),0];
    shell.tube(0xf3c2a2,margin,.091,78,12);
    for(let i=0;i<22;i++){
      const p=margin((i+.42)/22,0);
      shell.oval(0x966067,[p[0],p[1],.078],[.075,.024,.022],undefined,undefined,undefined,
        sign*((i+.42)/22*2.68+1.725),9);
    }
  }
  for(let i=0;i<12;i++)for(const s of [-1,1]){
    const p=tubule((i+.45)/12,0);
    const x=p[0]-.054*s*sin(i*.42),y=p[1]+.337*s;
    shell.oval(0xeaa887,[x,y,.05],[.086,.112,.072],undefined,undefined,undefined,.23*sin(i*.44),10);
    shell.oval(0x854355,[x,y,.119],[.031,.047,.026],undefined,undefined,undefined,.23*sin(i*.44),9);
  }
  const loops:Line[]=[];
  const centers:P[]=[];
  for(let j=0;j<7;j++){
    const a=-2.38+j*.779,r=.92+.105*cos(3*j);
    const cx=r*cos(a),cy=r*sin(a),z=.19+.086*sin(j*9);
    centers.push([cx,cy,z]);
    const branch=curve([-.84,.20,.02],[-.37+.31*cx,.11+.43*cy,-.08],
      [cx*.84-.307*sin(a),cy*.84+.307*cos(a),z-.09],
      [1.21*cx-.154*sin(a),1.21*cy+.154*cos(a),z],
      [1.24*cx+.135*sin(a),1.24*cy-.135*cos(a),z+.18],
      [.74*cx+.23*sin(a),.74*cy-.23*cos(a),z+.14],
      [-.31+.33*cx,-.17+.39*cy,.07],[-.84,-.17,.02]);
    loops.push(branch);
    vessels.tube(0xa43240,branch,(u,k)=>(.112+.014*sin(u*21+j))*(1-.57*k),66,12,0x8f5055,true);
    for(let i=0;i<12;i++){
      const u=(i+.5)/12,p=branch(u,0);
      const b=branch(u+.005,0),alpha=Math.atan2(b[1]-p[1],b[0]-p[0]);
      const h=i%2===0?1:-1;
      const at=(d:number):P=>[p[0]-h*d*sin(alpha),p[1]+h*d*cos(alpha),p[2]+.002];
      lining.oval(0xe59583,at(.115),[.083,.054,.052],at(.058),[.057,.03,.03],0xb48076,alpha,10);
      lining.oval(0x874958,at(.136),[.052,.029,.032],at(.063),[.038,.021,.023],0x704651,alpha,8);
    }
  }
  shell.mount(root,'Bowman capsule and proximal tubule');
  const tuft=vessels.mount(root,'Arterioles and capillary loops');
  const wall=lining.mount(root,'Capillary wall and podocyte cell bodies');
  const aff=stream(root,'Afferent blood',pole,10,.096,0xed6151,true);
  const eff=stream(root,'Efferent blood',exit,11,.072,0xcb4947,true);
  const rbc=cells(root,'Blood inside the tuft',7*12,0xe95850,12,true);
  const water=cells(root,'Filtrate outside capillaries',7*5,0x9ce0de,11);
  const out=stream(root,'Tubular filtrate',tubule,10,.067,0x98d9d4);
  const run=(phase:number,supply:number,filter:number,scar:number,patent:(j:number)=>number)=>{
    tuft(scar);wall(scar);
    aff(phase,0,supply);eff(phase*1.24,0,supply);
    out(phase*.91,0,filter);
    for(let j=0;j<7;j++){
      const open=patent(j);
      for(let i=0;i<12;i++){
        const u=fract(phase*.79+i/12+.126*j);
        const s=.067*open*E(supply,rand(i+j)*.86,rand(i+j)*.86+.13)*E(Math.min(u,1-u),0,.05);
        rbc(12*j+i,loops[j](u,0),s,s,s,i+2*u,1.15);
      }
      for(let i=0;i<5;i++){
        const v=fract(i/5+phase*.66+j*.16);
        const a=(-2.38+.779*j)*(1-E(v,.27,1));
        const r=1.24+.314*E(v,0,.29)+.152*E(v,.7,1);
        const s=.05*open*E(filter,.18*i,.18*i+.17)*E(Math.min(v,1-v),0,.07);
        water(i+j*5,[r*cos(a),.948*r*sin(a),.108+.26*(1-E(v,.01,.33))],s);
      }
    }
  };
  return {centers,run};
}

// A bladder opened through its long axis. The two lips finish at the
// outlet, which is shared by the neck and the urethral cut surface.
export function reservoir(root:T.Group,neck:Line,width:number,height:number,outlet:number,flatten:number){
  const wall=new Tissue(),urineLayer=new Tissue();
  function sample(u:number,k:number):P{
    const [x,y,z]=neck(0,k);
    const h=height*(1-k*flatten);
    const r=width*(1+.045*k)*Math.sqrt(Math.max(0,1-(2*u-1)**2))*(1+.06*cos(5*u))+
      outlet*bell(u/.09);
    return [x+r,y+h*u,z];
  }
  const lip=(sign:number,u:number,k:number):P=>{
    const [a,b,c]=sample(u,k),x=neck(0,k)[0];
    return [x+sign*(a-x),b,c];
  };
  wall.surface(72,41,0xb96861,(u,v,k)=>{
    const [x,y,z]=sample(u,k),m=neck(0,k)[0],a=v*PI;
    const r=(x-m)*(1+.022*sin(12*a+7*u)+.013*sin(27*a-5*u));
    return [m+r*cos(a),y,z-.73*r*sin(a)];
  });
  for(const sign of [-1,1]){
    const edge:Line=(u,k)=>lip(sign,.5-.5*cos(u*PI),k);
    wall.tube(0xb2605d,edge,.142,76,12);
    wall.tube(0xf2ae86,(u,k)=>{
      const [x,y,z]=edge(u,k);
      return [x-sign*.039,y+.033*cos(PI*u),z+.118];
    },.046,76,7);
    for(let j=0;j<2;j++)wall.tube(j?0xd77f70:0xe79a78,(u,k)=>{
      const [x,y,z]=edge(u,k);
      return [x+sign*(.045+.04*j)*sin(PI*u),y-.08*cos(PI*u),z+.13-.022*j];
    },.018,76,6);
  }
  for(let i=0;i<14;i++)wall.tube(0xd58a76,(u,k)=>{
    const s=.085+u*.79;
    const [x,y,z]=sample(s,k),m=neck(0,k)[0],a=.23+.202*i+.074*sin(11*u+i*7);
    return [m+.984*(x-m)*cos(a),y,z-.69*(x-m)*sin(a)];
  },u=>.034*sin(PI*u),34,7);
  const change=wall.mount(root,'Bladder muscle, mucosa and folds');
  urineLayer.surface(38,22,0xd09742,(u,v,k)=>{
    const s=.008+u*(.646-k*flatten*.84);
    const [x,y,z]=sample(s,k),m=neck(0,k)[0];
    return [m+(x-m)*.955*(2*v-1),y,z-.045-.13*sin(v*PI)];
  });
  const level=urineLayer.mount(root,'Urine in the open bladder',.57,.26);
  return (k:number)=>{change(k);level(k);};
}
