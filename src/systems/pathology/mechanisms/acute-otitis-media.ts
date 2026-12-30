import type {Mechanism} from './types.ts';
import * as T from 'three';

type P = number[];
type Mat = T.MeshStandardMaterial;
type Sample = (u:number,v:number,i:number,j:number)=>P;
const ease=T.MathUtils.smoothstep;
const tau=2*Math.PI;

function palette(){
  const make=(color:number,roughness=.55)=>new T.MeshStandardMaterial({
    color,roughness,side:T.DoubleSide,vertexColors:true,
  });
  return {
    bone:make(0xe5c599,.82),cortex:make(0x9e7760),muscle:make(0xb16b65),
    skin:make(0xe9a287),lining:make(0xe1988b,.4),cartilage:make(0xaecac1),
    canal:make(0x834449),recess:make(0x5e3f45),mucosa:make(0x97605d,.42),
    vessel:make(0x9c3f43), fold:make(0xee9787,.36),tubal:make(0x6e4340),
    dark:make(0x412528),ivory:make(0xfbe0b0,.35),joint:make(0xdbae7b),
    drum:make(0x8cbabb,.31),rim:make(0xb8dacc,.36),annulus:make(0xdfc899),
    radial:make(0xa3c3be),deep:make(0xa45a2a,.33),fluid:make(0xd49237,.24),
    surface:make(0xf8c879,.21),suspended:make(0xffd794,.3),
  };
}
type Palette = ReturnType<typeof palette>;

// Marrow spaces, compact bone and vascular lining are shaded in the material
// coordinates of the cut. Nothing is resampled when the slider moves.
function tint(g:T.BufferGeometry,key:string,mode=''){
  const p=g.getAttribute('position'),colors=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const grain=.047*Math.sin(i*72.91+.38*Math.cos(i*41.73));
    let b=1+grain+.058*Math.cos(11*x+7*y+Math.sin(34*y))*Math.sin(21*y-6*z);
    let shade=0;
    if(mode==='marrow'){
      const a=x*44+3*Math.sin(16*y),d=y*43+2*Math.cos(13*x);
      const field=Math.sin(a)+Math.cos(d)+.58*Math.cos(1.9*a-.72*d);
      shade=.63*ease(field,.13,1.36);b-=shade;
    }
    if(key==='fluid')b+=.045*Math.cos(i*12.2);
    colors.set([b,b-.12*shade,b-.16*shade],3*i);
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3));
}

const mix = (a:number,b:number,s:number) => a+(b-a)*s;
const series = <A>(n:number,fn:(u:number,i:number)=>A) => Array.from({length:n+1},(_,i)=>fn(i/n,i));
const curve = (pts:P[]) => new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
const path = (pts:P[],n:number):P[] => curve(pts).getPoints(n).map(v=>v.toArray());
function add(parent:T.Group,material:Mat,key:string,geometry:T.BufferGeometry) {
  if(!geometry.getAttribute("color"))tint(geometry,key);
  const mesh=new T.Mesh(geometry,material);
  mesh.name=key;
  mesh.userData.structure=key;
  parent.add(mesh);
  return mesh;
}

// Keep indices, UVs and position buffers allocated across timeline seeks.
function patch(parent:T.Group,mat:Mat,key:string,w:number,h:number,sample?:Sample) {
  const g=new T.BufferGeometry(), n=(w+1)*(h+1);
  const xyz=new T.BufferAttribute(new Float32Array(3*n),3);
  const uv=new T.BufferAttribute(new Float32Array(2*n),2);
  const indices=[];
  for(let j=0;j<=h;j++) for(let i=0;i<=w;i++){
    const a=j*(w+1)+i,b=a+w+1;
    uv.setXY(a,i/w,j/h);
    if(i<w && j<h) indices.push(a,a+1,b,b,a+1,b+1);
  }
  g.setAttribute('position',xyz);
  g.setAttribute('uv',uv);
  g.setIndex(indices);
  const mesh=add(parent,mat,key,g);
  mesh.userData.deforms=!sample;
  let painted=false;
  function reshape(fn:Sample) {
    for(let j=0;j<=h;j++) for(let i=0;i<=w;i++)
      {const [x,y,z]=fn(i/w,j/h,i,j);xyz.setXYZ(j*(w+1)+i,x,y,z);}
    if(!painted){tint(g,key,key==="marrow"?"marrow":"");painted=true;}
    xyz.needsUpdate=true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
    g.boundingBox=null;
  }
  if(sample) reshape(sample);
  return reshape;
}

function thread(parent:T.Group,mat:Mat,key:string,pts:P[],r:number,n=24){
  return add(parent,mat,key,new T.TubeGeometry(curve(pts),n,r,7,false));
}


// Variable-radius loft along a curved centreline.
function loft(parent:T.Group,mat:Mat,key:string,pts:P[],radii:number[],depth=1,steps=32) {
  const c=curve(pts);
  const radiiCurve=curve(radii.map((r,i)=>[i,r,0]));
  const frames=series(steps,t=>{
    const p=c.getPoint(t),dir=c.getTangent(t);
    const x=new T.Vector3(-dir.y,dir.x,0).normalize();
    const y=new T.Vector3().crossVectors(dir,x).normalize();
    return {p,x,y,r:radiiCurve.getPoint(t).y};
  });
  patch(parent,mat,key,steps,20,(t,v,i)=>{
    const {p,x,y,r}=frames[i];
    return p.clone().addScaledVector(x,r*Math.cos(2*Math.PI*v)).addScaledVector(y,r*depth*Math.sin(2*Math.PI*v)).toArray();
  });
}

function bead(parent:T.Group,mat:Mat,key:string,p:P,r:P){
  const mesh=add(parent,mat,key,new T.SphereGeometry(1,22,16));
  mesh.scale.fromArray(r);
  mesh.position.fromArray(p);
  return mesh;
}

// Follow a moving path with a rounded tube in the plane of section.
function ribbon(parent:T.Group,mat:Mat,key:string,n:number,radius:number|((t:number)=>number)) {
  const shape=patch(parent,mat,key,n,10);
  return (pts:P[])=>{
    const frame=pts.map((p,i)=>{
      const a=pts[Math.max(0,i-1)],b=pts[Math.min(n,i+1)];
      const x=b[0]-a[0],y=b[1]-a[1],d=Math.hypot(x,y)||1;
      const r=typeof radius==='function'?radius(i/n):radius;
      return [-y*r/d,x*r/d,r];
    });
    shape((u,v,i)=>{
      const [x,y,z]=pts[i], [dx,dy,r]=frame[i], c=Math.cos(2*Math.PI*v);
      return [x+c*dx,y+c*dy,(z||0)+Math.sin(v*2*Math.PI)*r];
    });
  };
}


// Oblique cut. Left is lateral. The anteromedial auditory tube runs
// downwards towards the nasopharynx at the lower right.
const superior=[-.615,.864,0],inferior=[-.275,-.91,0];
const upperCanal=[[-3.67,.615],[-3.39,.547],[-2.88,.624],[-2.38,.748],
  [-1.88,.732],[-1.44,.675],[-1.017,.744],superior];
const lowerCanal=[[-3.67,-.645],[-3.39,-.75],[-2.88,-.672],[-2.38,-.585],
  [-1.88,-.598],[-1.39,-.787],[-.826,-.895],inferior];
const roof=[superior,[-.60,1.23],[-.469,1.625],[-.121,1.8],[.45,1.77],
  [.873,1.574],[1.12,1.16],[1.394,.893],[1.488,.515],[1.477,.093],
  [1.452,-.335],[1.518,-.526],[1.66,-.647]];
const floor=[inferior,[-.118,-1.082],[.231,-1.173],[.622,-1.157],[.954,-1.098],
  [1.25,-1.052],[1.535,-1.035]];

// Cross sections for the effusion. Intersect the same wall splines that
// are rendered, so fluid contacts the floor and the medial wall on a seek.
// Index the wall segments once by height. Test the same exact spline
// intersections in their original order, without scanning the full curve
// for each of the thousands of fluid vertices in every frame.
const band=(y:number)=>Math.floor(y*96);
function indexByHeight(curve:P[]) {
  const rows=new Map<number,number[]>();
  for(let i=1;i<curve.length;i++) {
    const y0=curve[i-1][1],y1=curve[i][1];
    if(y0===y1)continue;
    for(let j=band(Math.min(y0,y1));j<=band(Math.max(y0,y1));j++){
      let row=rows.get(j);
      if(!row)rows.set(j,row=[]);
      row.push(i);
    }
  }
  return {curve,rows};
}
const ridge=indexByHeight(path(floor,56));
const sidewall=indexByHeight(path(roof,96).slice(-34));
function limits(y:number,{curve,rows}:ReturnType<typeof indexByHeight>){
  const xs:number[]=[];
  const row=rows.get(band(y));
  if(row)for(const i of row){
    const a=curve[i-1],b=curve[i];
    if((a[1]-y)*(b[1]-y)<=0)xs.push(mix(a[0],b[0],(y-a[1])/(b[1]-a[1])));
  }
  return xs;
}
function bounds(y:number) {
  const xs=limits(y,ridge);
  const left=xs.length?Math.min(...xs):.356;
  let right=xs.length?Math.max(...xs):.356;
  if(y>=-1.035)right=mix(1.535,1.66,(y+1.035)/.388);
  if(y>=-.647)right=limits(y,sidewall).at(-1)??1.472;
  return [left,right];
}

const lerp3=(a:P,b:P,u:number,z=0)=>[mix(a[0],b[0],u),mix(a[1],b[1],u),z];
function wall(parent:T.Group,m:Palette,key:string,inside:P[],outside:P[],surface:Mat,base=m.bone){
  const n=inside.length-1;
  const p=(i:number,v:number,z:number)=>lerp3(inside[i],outside[i],v,z);
  const strip=(mat:Mat,a:number,b:number,z:number,k:number)=>{
    const bone=mat===m.bone;
    patch(parent,mat,bone?'marrow':key,bone?n*2:n,bone?20:6,(u,v)=>{
      const t=u*n,i=Math.min(n-1,Math.floor(t)),h=mix(a,b,v);
      const height=z+k*Math.sin(Math.PI*v)+.004*Math.cos(8*t+v*15);
      return lerp3(p(i,h,0),p(i+1,h,0),t-i,height);
    });
  };
  strip(surface,0,.154,.011,.023);
  strip(m.muscle,.154,.253,.011,.01);
  strip(base,.253,1,.011,.046);
  patch(parent,m.cortex,key,n,15,(u,v,i)=>p(i,1-.08*v*v,-v*1.14+.011));
  thread(parent,surface,key,inside,.035,n);
}

function posterior(parent:T.Group,mat:Mat,key:string,outline:P[],center:P){
  patch(parent,mat,key,outline.length-1,22,(u,v,i)=>{
    const f=Math.cos(v*Math.PI*.5);
    const boundary=outline[i][2]||0;
    return lerp3(center,outline[i],f,boundary-(1.13+boundary)*Math.sin(v*Math.PI*.5));
  });
}
function hairs(parent:T.Group,m:Palette){
  for(let sign of [1,-1]) for(let i=0;i<9;i++){
    const a=i/10, x=-3.58+.822*a;
    const y=sign>0?.597-.037*Math.sin(a*Math.PI):-.69-.043*Math.sin(a*Math.PI);
    const length=.065+.079*(.5+.5*Math.sin(12*a+sign));
    thread(parent,m.dark,'canal',[[x,y+sign*.062,-.034],[x-.02,y,-.044],[x-.091,y-sign*length,-.098]],
      .006+i%3*.001,8);
  }
}

function section(parent:T.Group,m:Palette) {
  const top=path(upperCanal,68),bottom=path(lowerCanal,68);
  const above=path([[-3.67,1.123],[-3.369,1.204],[-2.88,1.117],[-2.38,1.209],[-1.88,1.243],
    [-1.44,1.181],[-1.19,1.217],[-.947,1.32]],68);
  const below=path([[-3.67,-1.141],[-3.39,-1.232],[-2.88,-1.186],[-2.38,-1.08],[-1.88,-1.097],
    [-1.39,-1.217],[-.826,-1.347],[-.452,-1.391]],68);
  wall(parent,m,'canal',top,above,m.skin);
  wall(parent,m,'canal',bottom,below,m.skin);
  const passage=(sign:number,u:number,v:number,i:number)=>{
    const a=v*Math.PI;
    const fraction=(1-Math.cos(a))*.5;
    const p=lerp3(top[i],bottom[i],fraction,
      sign*.78*mix(Math.sin(a),Math.sin(Math.PI*fraction)**.86,ease(u,.71,1)));
    p[1]+=.014*Math.sin(29*u)*Math.sin(a)*(1-u);
    return p;
  };
  patch(parent,m.canal,'canal',68,34,(u,v,i)=>passage(-1,u,v,i));
  // Exposed lateral cut rim around the lumen, visible in oblique views.
  const rimAt=(u:number,v:number)=>{
    const upper=u<.5;
    const back=(t:number)=>lerp3(upper?top[0]:bottom[0],upper?above[0]:below[0],1-.08*t*t,.011-1.14*t);
    const outside=u<.283?back(u/.283):u>.717?back((1-u)/.283):
      lerp3(lerp3(top[0],above[0],.92),lerp3(bottom[0],below[0],.92),(u-.283)/.434,-1.129);
    const inside=passage(-1,0,u,0);
    return [inside[0]-.027*Math.sin(v*Math.PI),mix(inside[1],outside[1],v),mix(inside[2],outside[2],v)];
  };
  patch(parent,m.skin,'canal',68,4,(u,v)=>rimAt(u,v*.26));
  patch(parent,m.cartilage,'canal',68,10,(u,v)=>rimAt(u,.26+v*.74));
  hairs(parent,m);
  for(const sign of [-1,1]){
    const inner=sign===1?top:bottom;
    for(const offset of [0,.055]){
      thread(parent,m.vessel,'canal',series(30,t=>{
        const [x,y]=inner[12+Math.round(t*44)];
        return [x,y+sign*(.06+offset+.013*Math.sin(t*17)),.032];
      }),.006,36);
    }
  }

  const upper=path(roof,96),lower=path(floor,56);
  const superiorBone=path([above.at(-1)!,[-.94,1.524],[-.699,1.968],[-.16,2.184],[.564,2.13],
    [1.157,1.88],[1.49,1.471],[1.84,1.075],[1.996,.62],[1.974,.18],
    [1.949,-.107],[1.941,-.221],[2.002,-.343]],96);
  const inferiorBone=path([below.at(-1)!,[-.175,-1.515],[.222,-1.599],[.738,-1.616],
    [1.098,-1.5],[1.332,-1.414],[1.402,-1.459]],56);
  wall(parent,m,'cavity',upper,superiorBone,m.lining);
  wall(parent,m,'cavity',lower,inferiorBone,m.lining);
  // The tympanic annulus and tubal orifice meet the recessed wall along
  // their actual semicircular openings, including the depth of the section.
  const orifice=series(16,t=>lerp3(roof[roof.length-1],floor[floor.length-1],.5-.5*Math.cos(Math.PI*t),
    -.45*Math.sin(Math.PI*t)));
  const annulus=series(58,t=>lerp3(inferior,superior,t,-.78*Math.sin(Math.PI*t)**.86));
  const outline=[...upper,...orifice.slice(1,-1),...lower.slice().reverse(),...annulus.slice(1)];
  posterior(parent,m.recess,'cavity',outline,[.46,.24]);
  const promontory=bead(parent,m.mucosa,'cavity',[1.104,-.135,-.59],[.494,.514,.418]);
  promontory.rotation.z=-.44;
  // Vestibular window superior to the promontory. The oval footplate
  // hinges within the annular ligament, clear of the lower round window.
  bead(parent,m.dark,'stapes',[1.413,.43,-.184],[.081,.314,.173]);
  const seat=series(48,u=>[1.379,.43+.267*Math.sin(2*Math.PI*u),-.155+.151*Math.cos(2*Math.PI*u)]);
  thread(parent,m.annulus,'stapes',seat,.021,48);
  bead(parent,m.dark,'cavity',[1.212,-.483,-.348],[.152,.109,.114]);
  bead(parent,m.mucosa,'cavity',[1.207,-.487,-.265],[.121,.074,.037]);
  for(const [x,y] of [superior,inferior])
    bead(parent,m.annulus,'drum',[x,y,.033],[.095,.081,.113]);
  // A submucosal vascular tree follows the medial wall.
  for(let i=0;i<4;i++){
    const a=i*.12;
    thread(parent,m.vessel,'cavity',[[1.443,.708,-.026],[1.38,.752,-.136],[1.274,.72+a*.33,-.226],
      [1.107,.631+a*.75,-.367],[.924,.667+a,-.479]],.009,16);
  }
}

// Paired boundaries of the auditory tube. Only the cartilaginous segment
// closes at rest. The bony orifice remains continuous with the middle ear.
function lumen(t:number,s:{ventilation:number}){
  const x=mix(1.5975,3.455,t),y=mix(-.841,-1.946,t)-.05*Math.sin(Math.PI*t);
  const closure=ease(t,.28,.46)*(1-ease(t,.79,.985));
  const opening=.158*s.ventilation;
  const half=.194-.067*Math.sin(Math.PI*t)+.112*ease(t,.788,1);
  const h=mix(half,.005+opening,closure);
  const spread=(.0625*(1-t)+.05*Math.sin(Math.PI*t))*(1-closure*(1-s.ventilation));
  return [[x+spread,y+h,0],[x-spread,y-h,0]];
}
function auditoryTube(parent:T.Group,m:Palette){
  const n=56;
  const top=patch(parent,m.fold,'tube',n,10), bottom=patch(parent,m.fold,'tube',n,10);
  const canal=patch(parent,m.tubal,'tube',n,16);
  const edgeA=ribbon(parent,m.skin,'tube',n,.022);
  const edgeB=ribbon(parent,m.skin,'tube',n,.022);
  const outside:P[][]=[[],[]];
  for(let i=0;i<2;i++){
    const upper=i===0;
    const shell=path(upper?[[2.002,-.343],[2.32,-.595],[2.718,-.839],[3.168,-1.044],
      [3.362,-1.127],[3.493,-1.291],[3.455,-1.64]]:
      [[1.402,-1.459],[1.796,-1.661],[2.223,-1.89],[2.823,-2.155],[3.264,-2.415],
        [3.394,-2.431],[3.455,-2.252]],n);
    outside[i]=shell;
    const inner=series(n,t=>lumen(t,{ventilation:1})[i]);
    const cartilage=inner.map((p,j)=>lerp3(p,shell[j],.68,.009));
    const mat=upper?m.cartilage:m.muscle;
    patch(parent,mat,'tube',n,8,(t,v,j)=>lerp3(cartilage[j],shell[j],v,.008+.054*Math.sin(Math.PI*v)));
    patch(parent,m.muscle,'tube',n,12,(t,v,j)=>lerp3(shell[j],cartilage[j],.16*v,-.97*v+.008));
    outside[i]=cartilage;
  }
  // Open pharyngeal end, with a rounded torus above and a short mucosal fold below.
  const rim=path([[3.455,-1.64],[3.634,-1.537],[3.641,-1.271],[3.506,-.971],
    [3.647,-.862],[3.918,-1.191],[3.993,-1.674],[3.927,-2.127],[3.967,-2.478],
    [3.658,-2.49],[3.455,-2.252]],64);
  const lip=series(16,t=>lerp3(rim[rim.length-1],rim[0],.5-.5*Math.cos(Math.PI*t),-.45*Math.sin(Math.PI*t)));
  posterior(parent,m.canal,'pharynx',rim.concat(lip.slice(1)),[3.73,-1.923]);
  const torus=path([[3.455,-1.64],[3.469,-1.531],[3.426,-1.396],[3.459,-1.171],
    [3.407,-.972],[3.504,-.836],[3.647,-.862]],24);
  patch(parent,m.fold,'pharynx',24,16,(u,v,i)=>lerp3(torus[i],rim[i],v,.153*Math.sin(Math.PI*v)));
  thread(parent,m.fold,'pharynx',rim.slice(0,25),.044,30);
  const fold=path([[3.291,-2.427],[3.497,-2.531],[3.692,-2.569],[3.965,-2.54]],16);
  patch(parent,m.muscle,'pharynx',16,12,(u,v,i)=>lerp3(fold[i],rim[64-i],v,.084*Math.sin(Math.PI*v)));
  thread(parent,m.fold,'pharynx',rim.slice(48),.036,18);
  return (s:State)=>{
    const pairs=series(n,t=>lumen(t,s));
    for(const [i,shape,edge] of [[0,top,edgeA],[1,bottom,edgeB]] as const){
      shape((u,v,j)=>lerp3(pairs[j][i],outside[i][j],v,.008+.044*Math.sin(Math.PI*v)));
      edge(pairs.map(p=>p[i]));
    }
    canal((u,v,i)=>lerp3(pairs[i][0],pairs[i][1],.5-.5*Math.cos(Math.PI*v),
      -.45*Math.sin(Math.PI*v)));
  };
}



// The tube is seen during a brief opening on swallowing in the reference
// frame. Later the upper airway inflammation compromises this opening.
function state(t:number){
  const effusion=ease(t,.365,.81),pressure=ease(t,.63,.992);
  const obstruction=ease(t,.037,.30),redness=ease(t,.24,.64);
  const vibration=.077*Math.sin(20*Math.PI*t)*(1-.66*effusion)*(1-.74*pressure);
  return {effusion,pressure,vibration,obstruction,redness,time:t*7,level:mix(-1.168,.347,effusion),
    ventilation:(1-obstruction)*(.8+.2*Math.cos(9*t))};
}
type State=ReturnType<typeof state>;
// The umbo is tethered to the manubrium. The oblique annulus is shared
// with the cut canal and never follows the acoustic excursion.
const pivot=[-.413,.883,.071],length=1.082;
const tipDepth=.039;
function umbo(s:State){
  const x=-.103-.735*s.pressure-.067*s.effusion+s.vibration;
  const y=pivot[1]-Math.sqrt(length*length-(pivot[0]-x)**2-(pivot[2]-tipDepth)**2);
  return [x,y,tipDepth];
}

function membrane(u:number,s:State,across=0){
  const [tip,y]=umbo(s);
  const t=(superior[1]-y)/(superior[1]-inferior[1]);
  const dy=(u-t)/(u<t?t:1-t);
  const radius=Math.min(1,Math.hypot(dy,across*Math.sqrt(Math.max(0,1-dy*dy))));
  const annulus=mix(superior[0],inferior[0],u);
  const cone=tip-.032-mix(superior[0],inferior[0],t);
  // Fibrous pars tensa is restrained at the umbo and periphery.
  // The interposed sheet bows laterally under the fluid/pressure load.
  const tension=.034+.010*s.effusion+.016*s.pressure;
  const bow=tension*4*radius*(1-radius);
  const x=annulus+cone*(1-radius)*(1+.84*s.pressure*radius)-bow*(.89+.21*u);
  const z=-.78*Math.pow(Math.max(0,Math.sin(Math.PI*u)),.86)*across;
  return [x,mix(superior[1],inferior[1],u),z];
}

function eardrum(parent:T.Group,m:Palette){
  const sheet=patch(parent,m.drum,'drum',78,36);
  const edge=ribbon(parent,m.rim,'drum',78,.027);
  const inner=ribbon(parent,m.drum,'drum',78,.042);
  const annular=ribbon(parent,m.annulus,'drum',78,.024);
  const spokes=series(15,()=>ribbon(parent,m.radial,'drum',30,.0046));
  const arcs=series(3,()=>ribbon(parent,m.radial,'drum',48,.0048));
  const capillaries=series(7,(_,i)=>ribbon(parent,m.vessel,'drum',24,t=>
    .003+.010*(1-t)*(i%3===0?1:.66)));
  return (s:State)=>{
    const outline=series(78,u=>membrane(u,s));
    sheet((u,v)=>membrane(u,s,v));
    inner(outline);
    edge(outline.map(([x,y])=>[x-.023,y,.029]));
    annular(series(78,u=>membrane(u,s,1)));
    // Radial bundles end at the annulus. Circumferential bundles lie
    // beneath the peripheral rim and follow the same pressure field.
    const t=(superior[1]-umbo(s)[1])/(superior[1]-inferior[1]);
    function fibre(a:number,r:number){
      const dy=r*Math.cos(a);
      const u=t+dy*(dy<0?t:1-t);
      const v=r*Math.sin(a)/Math.sqrt(Math.max(.00001,1-dy*dy));
      const [x,y,z]=membrane(u,s,v);
      return [x-.005,y,z+.002];
    }
    spokes.forEach((draw,i)=>draw(series(30,q=>fibre(Math.PI*(i+.45)/16,.086+.891*q))));
    arcs.forEach((draw,i)=>draw(series(48,q=>fibre(Math.PI*q,.694+.072*i))));
    capillaries.forEach((draw,i)=>{
      draw(series(24,t=>{
        const d=.086+.112*i+t*.061*Math.sin(7*t+i);
        const u=(i%2===0?.023+t*.41:.978-t*.303);
        const [x,y,z]=membrane(u,s,d);
        return [x-.012,y,z+.003];
      }));
    });
  };
}

function ossicles(parent:T.Group,m:Palette){
  const malleus=new T.Group(),handle=new T.Group();
  parent.add(malleus,handle);
  handle.position.fromArray(pivot);
  loft(handle,m.ivory,'malleus',[[0,.025,0],[-.022,-.078,0],[-.016,-.255,0],
    [.016,-.674,0],[0,-1.015,0],[0,-length,0]],[.082,.113,.077,.048,.062,.019],.82);
  // The short lateral process faces the superior drum. The neck and the
  // exposed manubrium have distinct attachment points on this oblique cut.
  const lateral=ribbon(parent,m.ivory,'malleus',16,t=>.064-.046*t);
  const fold=ribbon(parent,m.rim,'drum',15,.016);
  const manubrialFold=patch(parent,m.radial,'drum',32,8);
  malleus.position.fromArray(pivot);
  loft(malleus,m.ivory,'malleus',[[-.004,-.086,0],[.042,.059,-.026],[.187,.203,-.042],
    [.309,.418,-.076],[.312,.574,-.061],[.29,.697,-.062]],[.063,.094,.119,.206,.185,.006],.96);
  bead(malleus,m.joint,'malleus',[.482,.48,-.111],[.047,.134,.123]);
  const incus=new T.Group();
  parent.add(incus);
  incus.position.set(.284,1.322,-.124);
  loft(incus,m.ivory,'incus',[[-.188,.041,.059],[-.042,.029,.058],[.111,.009,.024],
    [.297,.034,-.088],[.507,.135,-.258]],[.097,.194,.215,.105,.016],.95);
  // Long crus descends posterior to the manubrium, then bends medially
  // to the lenticular process on the head of the stapes.
  loft(incus,m.ivory,'incus',[[.125,.029,0],[.164,-.151,-.012],[.19,-.405,-.039],
    [.231,-.711,-.053],[.267,-.84,-.037],[.335,-.885,-.017],[.445,-.892,.029]],
    [.14,.126,.082,.056,.044,.037,.029],.88);
  bead(incus,m.joint,'incus',[.443,-.892,.03],[.055,.072,.07]);
  const stapes=new T.Group();
  parent.add(stapes);
  // The anterior and posterior crura have different curvature and depth.
  stapes.position.set(1.369,.43,-.155);
  bead(stapes,m.ivory,'stapes',[0,0,0],[.045,.247,.132]);
  loft(stapes,m.ivory,'stapes',[[-.528,0,.062],[-.431,.095,.107],[-.261,.155,.119],[-.075,.169,.091],[-.006,.182,.044]],
    [.055,.034,.029,.032,.043],.89,24);
  loft(stapes,m.ivory,'stapes',[[-.528,0,.062],[-.415,-.11,.024],[-.291,-.179,-.052],[-.111,-.195,-.079],[-.005,-.176,-.049]],
    [.055,.039,.035,.034,.044],.92,24);
  bead(stapes,m.ivory,'stapes',[-.554,0,.062],[.083,.081,.084]);
  bead(stapes,m.joint,'stapes',[-.602,0,.062],[.033,.066,.067]);
  thread(parent,m.mucosa,'cavity',[[-.064,1.54,.016],[-.139,1.66,-.034],[-.161,1.796,0]],.025,12);
  thread(parent,m.mucosa,'cavity',[[.73,1.435,-.314],[.834,1.51,-.247],[.876,1.582,-.021]],.024,12);
  const down=new T.Vector3(0,-1,0),direction=new T.Vector3();
  return (s:State)=>{
    const tip=umbo(s);
    direction.fromArray(tip).sub(handle.position).normalize();
    handle.quaternion.setFromUnitVectors(down,direction);
    const attachment=membrane(.084,s),base=direction.clone().multiplyScalar(.088).add(handle.position);
    lateral(series(16,t=>[mix(base.x,attachment[0]+.021,t),mix(base.y,attachment[1],t)+.028*Math.sin(Math.PI*t),mix(base.z,.024,t)]));
    fold(series(15,t=>membrane(.082*t,s)));
    // The manubrium is covered by a thin mucosal fold continuous with
    // the membrane between the lateral process and the umbo.
    const centreU=(superior[1]-tip[1])/(superior[1]-inferior[1]);
    manubrialFold((u,v)=>{
      const a=mix(.084,centreU,u),[x,y]=membrane(a,s);
      const f=(pivot[1]-y)/(pivot[1]-tip[1]);
      return [mix(x,mix(pivot[0],tip[0],f),v),y,-.006-.026*Math.sin(Math.PI*v)];
    });
    // The amplified acoustic oscillation passes through the incudostapedial
    // joint. Static load can displace the drum more than the footplate.
    malleus.rotation.z=.48*s.vibration-.047*s.pressure;
    incus.rotation.z=.32*s.vibration-.013*s.pressure;
    const theta=incus.rotation.z;
    const dx=.443*(Math.cos(theta)-1)+.892*Math.sin(theta);
    const dy=.443*Math.sin(theta)-.892*(Math.cos(theta)-1);
    stapes.position.x=1.369+dx;
    stapes.rotation.z=-Math.atan2(dy,.602);
  };
}

// Sectioned effusion. Its lateral face follows the back of the intact
// drum, even when the surface becomes convex. At depth the fluid wraps
// around the promontory rather than extending through the medial wall.
function liquidPosition(s:State,u:number,v:number,depth=0){
  const h=s.level+1.173;
  const ripple=.010*Math.sin(9*u+s.time*3.5)+.011*Math.cos(4*u+s.time*2.7);
  const lip=.038*(1-Math.sin(Math.PI*u)**.39);
  const load=ease(h,0,.41);
  const y=-1.173+v*(h+load*(lip+.018*depth**2+ripple*Math.sin(Math.PI*u)*(1-s.pressure*.64)));
  const [floor,wall]=bounds(y);
  const a=(superior[1]-y)/(superior[1]-inferior[1]);
  const posterior=depth*ease(y,-1.173,-.862);
  const [x,,z]=membrane(Math.min(1,a),s,.68*posterior);
  const left=y>=inferior[1]?x+.016:floor;
  const pole=Math.exp(-(((y+.135)/.485)**2));
  const medial=wall-pole*.589*ease(posterior,.23,.92);
  const lateralZ=y>=inferior[1]?z:-.11*posterior;
  return [mix(left,medial,u),y,.018+mix(lateralZ,-.46*posterior,u)-.11*posterior*Math.sin(Math.PI*u)];
}

function effusion(parent:T.Group,m:Palette){
  const fluid=new T.Group();
  parent.add(fluid);
  const face=patch(fluid,m.fluid,'fluid',64,46);
  const back=patch(fluid,m.deep,'fluid',44,23);
  const sides=[0,1].map(()=>patch(fluid,m.deep,'fluid',36,12));
  const surface=patch(fluid,m.surface,'fluid',64,16);
  const meniscus=ribbon(fluid,m.surface,'fluid',64,.014);
  const flecks=new T.InstancedMesh(new T.SphereGeometry(1,10,7),m.suspended,38);
  tint(flecks.geometry,'fluid');
  flecks.frustumCulled=false;
  fluid.add(flecks);
  const matrix=new T.Matrix4();
  return (s:State)=>{
    fluid.visible=s.effusion>.00001;
    const fill=ease(s.effusion,0,.058);
    const point=(u:number,v:number,w=0)=>liquidPosition(s,u,v,w);
    face((u,v)=>point(u,v,0));
    back((u,v)=>point(u,v,1));
    sides.forEach((draw,i)=>draw((u,v)=>point(i,u,v)));
    surface((u,v)=>point(u,1,v));
    meniscus(series(64,t=>point(t,1,0)));
    for(let i=0;i<38;i++){
      const u=.096+.804*((i*.618)%1)+.013*Math.sin(s.time*1.5+i);
      const v=i<33?.12+.73*((i*.321)%1)+.03*Math.cos(s.time*1.91+3*i):.951;
      const [x,y]=point(u,v);
      const r=fill*(i<33?.009+.012*(1+Math.sin(i*543)):.029);
      matrix.makeScale(r,.82*r,r).setPosition(x,y,.022);
      flecks.setMatrixAt(i,matrix);
    }
    flecks.instanceMatrix.needsUpdate=true;
  };
}


// Bake the many stationary cut faces and vascular branches by material.
// Moving bones and changing surface buffers stay independent.
function batch(root:T.Group){
  const sets=new Map<Mat,T.Mesh<T.BufferGeometry,Mat>[]>();
  for(const o of root.children){
    if(!(o instanceof T.Mesh)||o.userData.deforms||o instanceof T.InstancedMesh)continue;
    if(!sets.has(o.material))sets.set(o.material,[]);
    sets.get(o.material)!.push(o);
  }
  for(const [material,list] of sets){
    if(list.length<2)continue;
    const positions:number[]=[],normals:number[]=[],colors:number[]=[],indices:number[]=[];
    for(const o of list){
      o.updateMatrix();
      const g=o.geometry.applyMatrix4(o.matrix),offset=positions.length/3;
      for(const k of g.index!.array)indices.push(offset+k);
      for(const [name,arr] of [['position',positions],['normal',normals],['color',colors]] as const){
        for(const x of g.getAttribute(name).array)arr.push(x);
      }
      root.remove(o);
      g.dispose();
    }
    const joined=new T.BufferGeometry();
    joined.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    joined.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    joined.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    joined.setIndex(indices);
    add(root,material,list[0].name,joined);
  }
}

export const mechanism:Mechanism = {
  title:['Orta kulakta sıvı ve basınç','Fluid and pressure in the middle ear'],
  kind:'change',
  note:[
    'Eğik kesitte dış kulak solda, nazofarenks sağ altta. Tüp kısaltıldı, zar hareketi büyütüldü. Tek başına sıvı akut enfeksiyon tanısı koydurmaz.',
    'In this oblique cut the ear canal is on the left and the nasopharynx at lower right. The tube is shortened and drum motion magnified. Fluid alone does not diagnose acute infection.',
  ],
  sources:[
    ['NIDCD','https://www.nidcd.nih.gov/health/ear-infections-children'],
    ['MSD Manual','https://www.msdmanuals.com/professional/ear-nose-and-throat-disorders/middle-ear-and-tympanic-membrane-disorders/otitis-media-acute'],
    ['Combined Effect of Fluid and Pressure on Middle Ear Function','https://pmc.ncbi.nlm.nih.gov/articles/PMC2346543/'],
  ],
  steps:[
    {at:0,title:['Havalanan orta kulak','Ventilated middle ear'],point:[-.137935,-.149595,.039944],
      text:['Sağlıklı zar çekiç sapına doğru içe eğimlidir. Yutkunma sırasında Östaki tüpü kısa süre açılır.',
        'The healthy eardrum slopes inward toward the malleus handle. Swallowing briefly opens the Eustachian tube.']},
    {at:.27,title:['Tüpün açılması zorlaşır','Impaired tube opening'],point:[2.63,-1.51,.026],
      text:['Üst solunum yolu enfeksiyonunda şişen mukoza tüpün kıkırdak bölümünü daraltabilir. Orta kulak yeterince havalanamaz.',
        'Mucosal swelling during a respiratory infection can narrow the cartilaginous tube and impair middle ear ventilation.']},
    {at:.47,title:['Akut iltihap','Acute inflammation'],point:[1.274,.7992,-.226],
      text:['Bu örnekte enfeksiyon orta kulağa yayılır. İç yüzeyi döşeyen mukozanın damarları belirginleşir.',
        'In this example infection spreads to the middle ear. Vessels in the inflamed lining become more prominent.']},
    {at:.68,title:['Zarın arkasında sıvı','Effusion behind the drum'],point:[.55,-.34,.04],
      text:['İltihaplı sıvı orta kulak boşluğunda birikir. Sağlam zar, sıvıyı dış kulak yolundan ayırır.',
        'Inflammatory fluid collects in the middle ear. The intact eardrum separates it from the external canal.']},
    {at:1,title:['Zar dışa bombeleşir','The drum bulges outward'],point:[-.943337,.09605,.025212],
      text:['Artan basınç zarı dış kulak yoluna iter. Sıvı ve basınç, zarın ve ona bağlı kemikçiklerin hareketini azaltır.',
        'Rising pressure pushes the drum into the ear canal. Fluid and pressure reduce movement of the drum and ossicles.']},
  ],
  eye:[-.16,.095,1],center:[.18,-.155,-.34],size:[7.92,4.98],
  build(root){
    const m=palette();
    section(root,m);
    const update=[auditoryTube(root,m),eardrum(root,m),ossicles(root,m),effusion(root,m)];
    const tones=([
      [m.fold,0xbd403c,true],[m.tubal,0x662523,true],[m.recess,0x802c34,false],
      [m.mucosa,0xba4c4b,false],[m.vessel,0x8b202c,false],[m.lining,0xde5045,false],
      [m.drum,0xeb7561,false],[m.radial,0xc45d51,false],[m.rim,0xf7aa88,false],
    ] as const).map(([mat,hex,tube])=>({mat,tube,normal:mat.color.clone(),hot:new T.Color(hex)}));
    const seek=(progress:number)=>{
      const s=state(progress);
      for(const t of tones)t.mat.color.lerpColors(t.normal,t.hot,t.tube?s.obstruction:s.redness);
      for(const fn of update)fn(s);
    };
    seek(0);
    batch(root);
    return seek;
  },
};
