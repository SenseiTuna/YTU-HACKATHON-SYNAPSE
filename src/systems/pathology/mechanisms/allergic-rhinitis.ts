import type {Mechanism} from './types.ts';
import * as T from 'three';

type P=[number,number,number];
type XY=[number,number];
type Mat=T.MeshStandardMaterial;
type Stage={exposure:number; release:number; congestion:number; edema:number; secretion:number};
type Update=(s:Stage)=>void;
const {sin,cos,PI}=Math, tau=2*PI, ease=T.MathUtils.smoothstep, mix=T.MathUtils.lerp;
const material=(color:number,roughness=.53)=>new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide});
const vec=(p:P)=>new T.Vector3(...p);
const sample=<A>(n:number,f:(u:number,i:number)=>A)=>Array.from({length:n},(_,i)=>f(i/n,i));

// Millimetres in the coronal plane 49 mm anterior to the FJ world origin.
// Intersect the triangles, not a bounding box, and stitch by source edge.
// The origin is between the conchae. Positive x is the subject's left.
function section(parts:ReadonlyMap<string,T.Mesh>,id:string){
  const mesh=parts.get(id);
  if(!mesh)throw new Error('Missing nasal bone '+id);
  const g=mesh.geometry,p=g.getAttribute('position'),ix=g.getIndex();
  const points=new Map<number,XY>(),adj=new Map<number,number[]>();
  for(let i=0;i<(ix?.count??p.count);i+=3){
    const hits:number[]=[];
    for(let j=0;j<3;j++){
      let a=ix?ix.getX(i+j):i+j,b=ix?ix.getX(i+(j+1)%3):i+(j+1)%3;
      if(a>b)[a,b]=[b,a];
      const u=p.getZ(a),v=p.getZ(b);
      if((u<.049)===(v<.049))continue;
      const k=a*p.count+b,t=(.049-u)/(v-u);
      points.set(k,[mix(p.getX(a),p.getX(b),t)*1000+.68,mix(p.getY(a),p.getY(b),t)*1000-1566]);
      hits.push(k);
    }
    if(hits.length!==2)continue;
    for(let k=0;k<2;k++){
      if(!adj.has(hits[k]))adj.set(hits[k],[]);
      adj.get(hits[k])!.push(hits[1-k]);
    }
  }
  const rings:XY[][]=[];
  while(adj.size){
    let key:number|undefined=adj.keys().next().value;
    const ring:XY[]=[];
    while(key!==undefined&&adj.has(key)){
      ring.push(points.get(key)!);
      const links:number[]=adj.get(key)!;
      adj.delete(key);key=links.find(k=>adj.has(k));
    }
    if(ring.length>2)rings.push(ring);
  }
  if(!rings.length)throw new Error('No coronal section in '+id);
  return rings;
}

function add(root:T.Group,geo:T.BufferGeometry,mat:Mat,name:string){
  const obj=new T.Mesh(geo,mat);obj.name=name;root.add(obj);return obj;
}
function curve(points:XY[],n:number){
  const c=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,0)),true,'catmullrom',.39);
  return sample(n,u=>c.getPoint(u));
}
// A rounded cut with an independent epithelial lip and a recessed posterior
// surface. Both poses share a tessellation and retain their own normals.
function mantle(root:T.Group,mat:Mat,key:string,outline:XY[],swollen:XY[]|undefined,front:number,depth:number,lip=.18){
  const n=outline.length*8;
  const a=curve(outline,n),b=swollen?curve(swollen,n):a;
  const clockwise=T.ShapeUtils.isClockWise(a.map(p=>new T.Vector2(p.x,p.y)));
  const faces=T.ShapeUtils.triangulateShape(a.map(p=>new T.Vector2(p.x,p.y)),[]);
  const rings=[[0,0],[.7,.2],[1,1],[1.03,3],[1.13,depth*.5/lip],[.68,(depth-lip)/lip],[0,depth/lip]];
  const index=faces.flat();
  for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){
    const x=(j-1)*n+i,y=(j-1)*n+(i+1)%n;
    if(clockwise)index.push(x,y,x+n,y,y+n,x+n);
    else index.push(x,x+n,y,y,x+n,y+n);
  }
  const last=(rings.length-1)*n;
  for(const [x,y,z] of faces)index.push(last+x,last+z,last+y);
  const geometry=new T.BufferGeometry();
  geometry.setIndex(index);
  function coordinates(profile:T.Vector3[]){
    const xyz:number[]=[];
    for(const [width,d] of rings)for(let i=0;i<n;i++){
      const p=profile[i],q=profile[(i+1)%n].clone().sub(profile[(i+n-1)%n]).normalize();
      const amp=lip*width*(clockwise?1:-1),t=d*lip/depth;
      xyz.push(p.x-q.y*amp+.14*t*sin(p.y*.45),p.y+q.x*amp+.41*t,front-lip*d);
    }
    const attr=new T.Float32BufferAttribute(xyz,3);
    geometry.setAttribute('position',attr);
    geometry.computeVertexNormals();
    return [attr,geometry.getAttribute('normal').clone()] as const;
  }
  const [p1,n1]=coordinates(b);
  const [p0,n0]=coordinates(a);
  geometry.setAttribute('normal',n0);
  if(swollen){
    geometry.morphAttributes.position=[p1];
    geometry.morphAttributes.normal=[n1];
  }
  const light=[];
  for(let i=0;i<p0.count;i++){
    const x=p0.getX(i),y=p0.getY(i);
    const field=sin(.9*x+sin(2*y))*cos(1.5*y);
    const value=(.97+.083*field+.042*sin(46.93*i))*(1-.43*ease(front-p0.getZ(i),.12,depth));
    light.push(value,value,value);
  }
  mat.vertexColors=true;
  geometry.setAttribute('color',new T.Float32BufferAttribute(light,3));
  const obj=add(root,geometry,mat,key);
  return (amount:number)=>{if(obj.morphTargetInfluences)obj.morphTargetInfluences[0]=amount;};
}

// A set of vessel branches, merged into one indexed surface per material.
// The second state expands the venous plexus before the full interstitial edema.
type Branch={a:P[];b:P[];r:number;wide:number};
function network(root:T.Group,branches:Branch[],mat:Mat,key:string){
  function build(open:boolean){
    const xyz:number[]=[],indices:number[]=[],normals:number[]=[];
    for(const f of branches){
      const path=new T.CatmullRomCurve3((open?f.b:f.a).map(vec));
      const tube=new T.TubeGeometry(path,Math.max(12,f.a.length*3),open?f.wide:f.r,7,false);
      const start=xyz.length/3;
      for(const k of tube.index!.array)indices.push(k+start);
      for(const k of tube.attributes.position.array)xyz.push(k);
      for(const k of tube.attributes.normal.array)normals.push(k);
      tube.dispose();
    }
    return {p:new T.Float32BufferAttribute(xyz,3),n:new T.Float32BufferAttribute(normals,3),indices};
  }
  const a=build(false),b=build(true),geo=new T.BufferGeometry();
  geo.setIndex(a.indices);geo.setAttribute('position',a.p);geo.setAttribute('normal',a.n);
  geo.morphAttributes.position=[b.p];geo.morphAttributes.normal=[b.n];
  const o=add(root,geo,mat,key);
  return (t:number)=>{o.morphTargetInfluences![0]=t;};
}
function cloud(root:T.Group,mat:Mat,n:number,name:string,geometry:T.BufferGeometry=new T.SphereGeometry(1,11,8)){
  const dots=new T.InstancedMesh(geometry,mat,n);
  dots.name=name;dots.frustumCulled=false;
  dots.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(dots);
  const transform=new T.Matrix4();
  return (i:number,x:number,y:number,z:number,rx:number,ry:number,rz:number,angle=0)=>{
    transform.makeRotationZ(angle);
    const a=transform.elements;
    a[0]*=rx;a[1]*=rx;a[4]*=ry;a[5]*=ry;a[10]=rz;
    transform.setPosition(x,y,z);
    dots.setMatrixAt(i,transform);
    if(i===n-1)dots.instanceMatrix.needsUpdate=true;
  };
}

function skeleton(root:T.Group,parts:ReadonlyMap<string,T.Mesh>){
  const bone=material(0xe6c69c,.77),rim=material(0xf6dbb1,.64);
  const outlines:Branch[]=[];
  const pores:XY[]=[];
  for(const id of ['FJ3263','FJ3369','FJ3395']){
    for(const ring of section(parts,id)){
      if(id!=='FJ3395'){
        // Scatter only inside the real bony contour, clear of its cortex.
        const bound=pores.length+58;
        const edge=new T.Line3(),v=new T.Vector3(),nearest=new T.Vector3();
        for(let j=1;j<=1600&&pores.length<bound;j++){
          const x=(ring[0][0]>0?1:-1)*(5+10*((j*.754877666)%1));
          const y=-6+15*((j*.569840291)%1);
          let inside=false,clear=true;v.set(x,y,0);
          for(let i=0;i<ring.length;i++){
            const [ax,ay]=ring[i],[bx,by]=ring[(i+1)%ring.length];
            if((ay>y)!==(by>y)&&x<ax+(y-ay)*(bx-ax)/(by-ay))inside=!inside;
            edge.start.set(ax,ay,0);edge.end.set(bx,by,0);
            if(edge.closestPointToPoint(v,true,nearest).distanceToSquared(v)<.058){clear=false;break;}
          }
          if(inside&&clear)pores.push([x,y]);
        }
      }
      const profile=new T.Shape(ring.map(([x,y])=>new T.Vector2(x,y)));
      const g=new T.ExtrudeGeometry(profile,{depth:.64,bevelEnabled:false});
      g.translate(0,0,-.28);
      add(root,g,bone,id);
      const contour:P[]=ring.map(([x,y])=>[x,y,.365]);
      contour.push(contour[0]);
      outlines.push({a:contour,b:contour,r:.054,wide:.054});
    }
  }
  network(root,outlines,rim,'Cortical margins');
  // Cancellous detail is illustrative. The actual bone contours stay fixed.
  const dots=cloud(root,material(0xa77b59,.84),pores.length,'Cancellous spaces');
  for(const [j,[x,y]] of pores.entries()){
    const r=.066+.06*(1+cos(j*33.9));
    dots(j,x,y,.374,r,.77*r,.041,.3*j);
  }
}


// The free medial edge is broad and soft. The lateral insertion is embedded
// in the side wall throughout the sequence. The two sides are not mirrored
// copies of the bony section.
function scroll(side:number,full:boolean):XY[]{
  const L=side>0;
  const a=L?4.12:4.8,b=L?2.32:2.68,s=full?1:0;
  const x=mix(a,b,s),y=L?-6.49:-7.57;
  const points:XY[]=[
    [16.84,4.5],[14.7,7],[12.7,8.43],[10.14,L?9.88:8.32],
    [8.08,L?8.46:7.32],[6.37-.65*s,6.27+.66*s],
    [x+.63,3.32+.83*s],[x,.54],[x,-2.32],[x+.28,-4.55-.58*s],
    [x+1.24,y-.49*s],[7.13,y-.48-.67*s],[9.88,y+.03-.49*s],
    [11.1,y+1.94],[11.17,-2.55],[10.72,.06],[12.77,.53],[15.48,L?.57:-1.31],[17,-.33],
  ];
  return points.map(([px,py])=>[px*side,py]);
}
const wetMargin=(side:number,s:number)=>mix(side>0?4.12:4.8,side>0?2.32:2.68,s);

function structures(root:T.Group,parts:ReadonlyMap<string,T.Mesh>,updates:Update[]){
  const marrow=material(0xdab189,.68),tissue=material(0xc67168),lining=material(0xe6a08c,.38);
  const support:XY[]=[
    [-19.35,8.23],[-17.33,11.8],[-13.13,12.64],[-12.52,10.1],[-14.09,6.17],
    [-14.45,2.32],[-15.57,-3],[-14.73,-8.11],[-11.98,-9.85],[-4.81,-10.23],
    [0,-10.6],[6.76,-10.74],[12.57,-10.13],[14.7,-8.18],[15.58,-5.2],
    [15.65,1.11],[14.2,6.27],[12.57,10.78],[13.97,12.94],[17.58,11.58],
    [19.22,7.96],[20.17,1.28],[19.89,-6.24],[18.19,-11.07],[14.67,-13.08],
    [9.95,-13.44],[3.69,-13.96],[.45,-14.5],[-5,-13.7],[-13.82,-13.28],
    [-18,-11.87],[-20,-8.34],[-20.4,-1.3],
  ];
  mantle(root,marrow,'Floor and lateral walls',support,undefined,-.09,10.76,.25);
  const wall:XY[]=[
    [-13.13,12.1],[-11.5,11.97],[-12.01,8],[-13.91,4.8],[-14.5,-3.3],
    [-13.4,-8.42],[-10.8,-9.11],[-4.6,-9.42],[0,-9.38],[5.41,-9.55],
    [11.82,-9.25],[13.99,-7.7],[14.3,-2.71],[13.84,3.56],[12.66,7.34],
    [11.53,10.85],[12.7,12.63],[15.6,6.92],[16.34,.38],[16.7,-6.66],
    [14.55,-10.48],[10.8,-11.22],[.25,-11.86],[-11,-11.1],[-15.19,-10.32],
    [-16.6,-6.69],[-16.07,2.56],[-14.76,8.42],
  ];
  mantle(root,tissue,'Lateral and floor mucosa',wall,undefined,-.015,10.11,.13);
  const mid=(w:number):XY[]=>[
    [0,13.9],[1.52,13.32],[1.68,8.7],[1.3+w*.63,4.6],[1.24+w,.29],
    [1.36+w,-4.09],[1.45+w*.64,-8.34],[2.48,-10.6],[1.84,-11.81],
    [-.08,-12.27],[-1.88,-11.76],[-2.47,-10.65],[-1.43-w*.58,-8.28],[-1.31-w,-3.98],
    [-1.16-w,.58],[-1.28-w*.77,4.67],[-1.65,10.3],[-1.5,13.14],
  ];
  const septum=mantle(root,lining,'Septal mucosa',mid(0),mid(.32),.082,10.3,.094);
  const field=material(0xd48279,.52);
  const normal=field.color.clone(),hyperemic=new T.Color(0xb15458),swollen=new T.Color(0xc1818a);
  const wet=material(0xf2b39b,.26);
  const rims:Branch[]=[],capillaries:Branch[]=[],veins:Branch[]=[];
  const surface:((n:number)=>void)[]=[];
  for(const sign of [-1,1]){
    const a=scroll(sign,false),b=scroll(sign,true);
    surface.push(mantle(root,field,sign===1?'Left turbinate':'Right turbinate',a,b,.173,10.5,.15));
    const contour=(outline:XY[])=>curve(outline,109).map((p):P=>[p.x,p.y,.205]);
    const c=contour(a),d=contour(b);c.push(c[0]);d.push(d[0]);
    rims.push({a:c,b:d,r:.105,wide:.157});
    const offset=sign>0?0:.68;
    const branch=(points:XY[],delta:number,r:number,w:number,small=false)=>{
      // In this cut, keep the deeper return branch behind the exposed
      // bone even at full distension (bone face z=.36).
      const layer=small?.249:delta<.2?.192:.246;
      const track=(f:number)=>points.map(([x,y]):P=>[sign*(x+offset-f*delta*(1-ease(x,5.1,8.5))),y-(sign<0?1.32*ease(y,3.3,7.8):0),layer]);
      (small?capillaries:veins).push({a:track(0),b:track(1),r,wide:w});
    };
    branch([[14.95,6.74],[12.93,7.43],[10.89,8.45],[8.51,7.13],[7.02,5.47],[5.91,3.21],[5.17,1.49],[5.22,-.42],[4.92,-2.66],[5.21,-4.26],[6.08,-5.07]],1.26,.105,.205);
    branch([[14.44,1.19],[12.46,1.34],[10.43,1.52],[10.08,-.67],[10.47,-3.11],[9.5,-5.38],[8.48,-5.88]],.12,.081,.141);
    for(let k=0;k<5;k++){
      const y=1.31-1.24*k;
      branch([[5.11,y],[4.93,y+.53],[4.68,y+.78],[4.55,y+1.09]],1.54,.036,.064,true);
      branch([[5.15,y],[5.32,y-.26],[5.53,y-.6]],1.28,.036,.068,true);
    }
    for(let k=0;k<3;k++){
      const y=3.12+1.22*k,x=5.98+.55*k;
      branch([[x,y],[x+.73,y+.65],[x+.7,y+1.06],[x+1.14,y+1.62]],.96,.047,.092,true);
    }
    const cut=(x:number)=>sample(38,(u):P=>[sign*(1.02+.087*sin(24*u)+x*(1-ease(Math.abs(u-.47),.19,.47))),-8.8+18.9*u,.18]);
    capillaries.push({a:cut(0),b:cut(.27),r:.044,wide:.075});
  }
  const rim=network(root,rims,wet,'Respiratory epithelial margin');
  const vessel=network(root,veins,material(0x86374b),'Venous plexus');
  const cap=network(root,capillaries,material(0xae3a44),'Subepithelial vessels');
  skeleton(root,parts);
  // Venous sinusoids seen end-on in the vascular lamina propria.
  const venous=cloud(root,material(0x88405b,.39),38,'Venous sinusoids');
  const red=cloud(root,material(0xb54142),38,'Intravascular red cells');
  const glands=cloud(root,material(0xe6b284,.48),96,'Seromucous glands');
  const flecks=cloud(root,material(0xb08561,.8),146,'Trabecular cavities');
  for(let j=0;j<146;j++){
    const s=j%2?1:-1,k=Math.floor(j/2),t=(k*.618033)%1;
    const x=k<39?17.4+.9*sin(j*41.3)-1.22*ease(t,.62,1):14.8*t;
    const y=k<39?mix(-8.34,9.22,t):-12.7+.51*cos(j*55.51);
    const r=.066+.077*(1+sin(12.3*j));
    flecks(j,s*x,y,-.073,r,1.16*r,.044,j*2.31);
  }
  for(let j=0;j<96;j++){
    const left=j%2===1,i=Math.floor(j/2),t=i/48;
    const x=10.01+.41*sin(j*37)+.25*cos(j*.68),y=-3.83+t*4.75+.16*cos(j*23);
    const r=.078+.057*(1+cos(j*7));
    glands(j,left?x:-x-.31,y,.218,r,.81*r,.073,j);
  }
  updates.push(({congestion,edema})=>{
    for(const fn of surface)fn(edema);
    rim(edema);septum(edema);
    const fill=.33*congestion+.67*edema;
    vessel(fill);cap(fill);
    field.color.lerpColors(normal,hyperemic,congestion).lerp(swollen,edema);
    for(let j=0;j<38;j++){
      const sign=j%2?1:-1,t=Math.floor(j/2)/18;
      const x=wetMargin(sign,edema)+1.08+.29*sin(2.83*j)+1.04*edema+2.91*ease(t,.64,1);
      const y=-4.56+10.52*t+.19*sin(j*17.1);
      const k=.75+.26*sin(j*1.283);
      const r=k*(.129+.205*congestion);
      venous(j,sign*x,y,.282,r,r*1.49,.108,.69*cos(13*j));
      red(j,sign*x-.028,y+.024,.39,.69*r,.88*r,.035,.69*cos(13*j));
    }
  });
}


// Sculpt a grain with a punctate exine and short radial spines. Grains
// remain on the luminal side. Only soluble allergen reaches the mucosa.
function pollenGeometry(){
  const points:number[]=[],indices:number[]=[];
  const n=30,rows=19;
  for(let i=0;i<=rows;i++)for(let j=0;j<=n;j++){
    const a=tau*j/n,b=PI*i/rows;
    const r=.79+.051*sin(13*a+7*b)*sin(12*b);
    points.push(r*cos(a)*sin(b),r*cos(b),r*sin(a)*sin(b));
    if(i&&j){
      const k=i*(n+1)+j;
      indices.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
    }
  }
  for(let i=0;i<62;i++){
    const a=i*2.39996,b=Math.acos(1-2*(i+.5)/62);
    const axis=new T.Vector3(cos(a)*sin(b),cos(b),sin(a)*sin(b));
    const u=new T.Vector3(-sin(a),0,cos(a)),v=axis.clone().cross(u);
    const first=points.length/3;
    for(let j=0;j<5;j++){
      const p=axis.clone().multiplyScalar(.72).addScaledVector(u,.105*cos(j*tau/5)).addScaledVector(v,.105*sin(j*tau/5));
      points.push(p.x,p.y,p.z);indices.push(first+j,first+(j+1)%5,first+5);
    }
    points.push(axis.x,axis.y,axis.z);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals();
  return g;
}

function response(root:T.Group,updates:Update[]){
  // Measure the luminal edge of each moving scroll at the particle's own
  // height. A centreline approximation left grains suspended near the tips.
  const edges=[-1,1].map(sign=>[false,true].map(full=>curve(scroll(sign,full),152)));
  const boundary=(side:number,y:number,edema:number)=>{
    const [a,b]=edges[side>0?1:0];
    let inner=Infinity;
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      const ya=mix(a[i].y,b[i].y,edema),yb=mix(a[j].y,b[j].y,edema);
      if((ya<y)===(yb<y))continue;
      const xa=mix(a[i].x,b[i].x,edema),xb=mix(a[j].x,b[j].x,edema);
      inner=Math.min(inner,side*mix(xa,xb,(y-ya)/(yb-ya)));
    }
    return inner;
  };
  const grains=cloud(root,material(0xf5ae37,.54),10,'Enlarged pollen',pollenGeometry());
  const mast=cloud(root,material(0xaa697e,.4),2,'Sensitised mast cells');
  const granules=cloud(root,material(0x632f61,.48),58,'Mast cell granules');
  const mediator=cloud(root,material(0xeea163,.31),38,'Released mediators');
  const liquid=material(0xd0e5e1,.09);
  liquid.transparent=true;liquid.opacity=.74;liquid.depthWrite=false;
  const drops=cloud(root,liquid,16,'Watery secretion',new T.SphereGeometry(1,16,12));
  const mucus=material(0xa6c8c2,.15);
  mucus.transparent=true;mucus.opacity=.68;mucus.depthWrite=false;
  const surface=cloud(root,mucus,18,'Surface film');
  const leak=cloud(root,material(0xd8aaa3,.34),48,'Interstitial fluid');
  updates.push(({exposure,release,congestion,edema,secretion})=>{
    for(let i=0;i<10;i++){
      const side=i%2?-1:1,k=Math.floor(i/2);
      const u=ease(exposure,.065*k,.72+.059*k);
      const y=-.64+(side<0?-.98:0)+[0,2.25,-1.81,3.75,-3.22][k];
      const r=(k===0?.695:.35+.072*cos(i*5))*u*(1-.81*edema);
      const hit=boundary(side,y,edema)-.132-r*.716;
      const x=mix(2.53+.29*sin(i*32),hit,u);
      grains(i,side*x,mix(y+6.4+.31*sin(i),y,u),mix(2.15,.3-.42*k,u),r,r*.92,r,1.4*i+u);
    }
    for(let i=0;i<2;i++){
      const side=i?-1:1;
      const x=side*(wetMargin(side,edema)+.81+.28*edema),y=i?-1.62:-.64;
      mast(i,x,y,.353,.623,.663,.28,.14);
      for(let j=0;j<29;j++){
        const a=j*2.39996,r=.513*Math.sqrt((j+.44)/29);
        const d=.078*(1-.55*release);
        granules(29*i+j,x+r*cos(a),y+r*sin(a),.64-r*r*.39,d,d,d,.82);
      }
      for(let j=0;j<19;j++){
        const a=j*2.39996,r=.27+(.5+.74*(j%5)/4)*release;
        const size=.085*ease(release,0,.5)*(1-congestion);
        mediator(19*i+j,x+side*r*(.46+.48*cos(a)),y+1.25*r*sin(a),.574,size,size,size);
      }
      for(let j=0;j<24;j++){
        const a=j*2.39996,k=j/24;
        const radius=(.072+.065*(1+cos(32*j)))*ease(congestion,.19,.94);
        const sx=side*(wetMargin(side,edema)+.7+.24*sin(a)+1.48*ease(k,.71,1));
        leak(i*24+j,sx,-4.56+8.92*k+.082*cos(j*23),.236,radius,1.28*radius,.078*congestion,a);
      }
      for(let j=0;j<8;j++){
        const k=j/8,y=1.49-6.32*k-secretion*.89;
        const r=(.092+.194*(.5+.5*cos(j*5.24+i)))*secretion;
        drops(i*8+j,side*(boundary(side,y,edema)-.159),y,.18-.46*(j%3),
          r,r*(1.17+.87*secretion),.9*r,.066*side);
      }
      for(let j=0;j<9;j++){
        const y=.83-.72*j;
        surface(i*9+j,side*(boundary(side,y,edema)-.149),y,-1.02,
          .148*secretion,.67*secretion,1.21*secretion,.035);
      }
    }
  });
}

export const mechanism:Mechanism = {
  title:['Alerjik rinitte burun geçidi','The nasal passage in allergic rhinitis'],
  kind:'change',atlas:true,
  note:[
    'Önden görülen alt burun kesitinde konka kemikleri ve vomer atlas üçgenlerinden kesildi. Mukoza öğretim amaçlı modellendi. Polen, hücreler ve damarlar büyütüldü.',
    'In this frontal section the inferior conchae and vomer are cut from atlas triangles. The mucosal layers are illustrative. Pollen, cells and vessels are enlarged.',
  ],
  sources:[
    ['Allergy, Asthma & Clinical Immunology','https://pmc.ncbi.nlm.nih.gov/articles/PMC11681636/'],
    ['MSD Manual','https://www.msdmanuals.com/professional/immunology-allergic-disorders/allergic-autoimmune-and-other-hypersensitivity-disorders/allergic-rhinitis'],
    ['PubMed · PMID 16549748','https://pubmed.ncbi.nlm.nih.gov/16549748/'],
  ],
  steps:[
    {at:0,title:['Açık burun geçidi','Open nasal passage'],point:[2.7,-.73,.16],
      text:['Alt konkanın damar bakımından zengin mukozası ile burun bölmesi arasında hava geçişi için yer vardır.',
        'Air can pass between the vascular lining of the inferior turbinate and the nasal septum.']},
    {at:.22,title:['Polenle temas','Pollen contact'],point:[3.45,-.64,.53],
      text:['Solunan polen yüzeydeki mukusa tutunur. Polen tanesinden çözünen alerjenler mukozaya ulaşır.',
        'Inhaled pollen sticks to the surface mucus. Soluble allergens released from the grain reach the mucosa.']},
    {at:.43,title:['Mast hücresi yanıtı','Mast cell response'],point:[4.93,-.64,.66],
      text:['Duyarlanmış kişide alerjen, mast hücresinin yüzeyindeki IgE moleküllerini birbirine bağlar. Hücre histamin gibi aracılar salgılar.',
        'In a sensitised person, allergen cross-links IgE on mast cells. The cells release mediators such as histamine.']},
    {at:.68,title:['Damarlar genişler','Vessels dilate'],point:[4.92,1.58,.37],
      text:['Konkanın damarları kanla dolar. Küçük damarlardan çevre dokuya sıvı geçişi artar ve ödem gelişir.',
        'Vessels in the turbinate become engorged. More fluid leaves small vessels and accumulates in the tissue, causing edema.']},
    {at:1,title:['Ödem ve sulu akıntı','Swelling and watery discharge'],point:[2.085,.597,.343],
      text:['Şişen mukoza hava geçidini daraltır. Yüzeyde sulu salgı artarken alttaki kemik aynı kalır.',
        'Swollen mucosa narrows the airway. Watery secretion increases on the surface while the underlying bone remains unchanged.']},
  ],
  eye:[.058,.085,1],center:[-.15,-.18,-3.5],size:[42.4,30.5],
  build(root,parts){
    const updates:Update[]=[];
    structures(root,parts,updates);
    response(root,updates);
    const seek=(p:number)=>{
      const s={exposure:ease(p,.024,.214),release:ease(p,.27,.465),congestion:ease(p,.405,.70),
        edema:ease(p,.54,.915),secretion:ease(p,.71,.992)};
      for(const f of updates)f(s);
    };
    seek(0);return seek;
  },
};
