import {patch,series,path,mix,thread,ribbon,bead} from './mesh.js';
import {ease} from './narrative.js';

// Oblique cut. Left is lateral. The anteromedial auditory tube runs
// downwards towards the nasopharynx at the lower right.
export const superior=[-.615,.864,0],inferior=[-.275,-.91,0];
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
const ridge=path(floor,56);
const sidewall=path(roof,96).slice(-34);
function limits(y,curve){
  const xs=[];
  for(let i=1;i<curve.length;i++){
    const [x0,y0]=curve[i-1],[x1,y1]=curve[i];
    if((y0-y)*(y1-y)<=0 && y1!==y0)xs.push(mix(x0,x1,(y-y0)/(y1-y0)));
  }
  return xs;
}
export function bounds(y) {
  const xs=limits(y,ridge);
  const left=xs.length?Math.min(...xs):.356;
  let right=xs.length?Math.max(...xs):.356;
  if(y>=-1.035)right=mix(1.535,1.66,(y+1.035)/.388);
  if(y>=-.647)right=limits(y,sidewall).at(-1)??1.472;
  return [left,right];
}

const lerp3=(a,b,u,z=0)=>[mix(a[0],b[0],u),mix(a[1],b[1],u),z];
function wall(parent,m,key,inside,outside,surface,base=m.bone){
  const n=inside.length-1;
  const p=(i,v,z)=>lerp3(inside[i],outside[i],v,z);
  const strip=(mat,a,b,z,k)=>patch(parent,mat,key,n,10,(u,v,i)=>p(i,mix(a,b,v),z+k*Math.sin(Math.PI*v)));
  strip(surface,0,.154,.011,.023);
  strip(m.muscle,.154,.253,.011,.01);
  strip(base,.253,1,.011,.046);
  patch(parent,m.cortex,key,n,15,(u,v,i)=>p(i,1-.08*v*v,-v*1.14+.011));
  thread(parent,surface,key,inside,.035,n);
}

function posterior(parent,mat,key,outline,center){
  patch(parent,mat,key,outline.length-1,22,(u,v,i)=>{
    const f=Math.cos(v*Math.PI*.5);
    const boundary=outline[i][2]||0;
    return lerp3(center,outline[i],f,boundary-(1.13+boundary)*Math.sin(v*Math.PI*.5));
  });
}
function hairs(parent,m){
  for(let sign of [1,-1]) for(let i=0;i<9;i++){
    const a=i/10, x=-3.58+.822*a;
    const y=sign>0?.597-.037*Math.sin(a*Math.PI):-.69-.043*Math.sin(a*Math.PI);
    const length=.065+.079*(.5+.5*Math.sin(12*a+sign));
    thread(parent,m.dark,'canal',[[x,y+sign*.062,-.034],[x-.02,y,-.044],[x-.091,y-sign*length,-.098]],
      .006+i%3*.001,8);
  }
}

export function section(parent,m) {
  const top=path(upperCanal,68),bottom=path(lowerCanal,68);
  const above=path([[-3.67,1.123],[-3.369,1.204],[-2.88,1.117],[-2.38,1.209],[-1.88,1.243],
    [-1.44,1.181],[-1.19,1.217],[-.947,1.32]],68);
  const below=path([[-3.67,-1.141],[-3.39,-1.232],[-2.88,-1.186],[-2.38,-1.08],[-1.88,-1.097],
    [-1.39,-1.217],[-.826,-1.347],[-.452,-1.391]],68);
  wall(parent,m,'canal',top,above,m.skin);
  wall(parent,m,'canal',bottom,below,m.skin);
  const passage=(sign,u,v,i)=>{
    const a=v*Math.PI;
    const fraction=(1-Math.cos(a))*.5;
    const p=lerp3(top[i],bottom[i],fraction,
      sign*.78*mix(Math.sin(a),Math.sin(Math.PI*fraction)**.86,ease(u,.71,1)));
    p[1]+=.014*Math.sin(29*u)*Math.sin(a)*(1-u);
    return p;
  };
  patch(parent,m.canal,'canal',68,34,(...args)=>passage(-1,...args));
  patch(parent,m.glass,'',68,34,(...args)=>passage(1,...args));
  // Exposed lateral cut rim around the lumen, visible in oblique views.
  const rimAt=(u,v)=>{
    const upper=u<.5;
    const back=t=>lerp3(upper?top[0]:bottom[0],upper?above[0]:below[0],1-.08*t*t,.011-1.14*t);
    const outside=u<.283?back(u/.283):u>.717?back((1-u)/.283):
      lerp3(lerp3(top[0],above[0],.92),lerp3(bottom[0],below[0],.92),(u-.283)/.434,-1.129);
    const inside=passage(-1,0,u,0);
    return [inside[0]-.027*Math.sin(v*Math.PI),mix(inside[1],outside[1],v),mix(inside[2],outside[2],v)];
  };
  patch(parent,m.skin,'canal',68,4,(u,v)=>rimAt(u,v*.26));
  patch(parent,m.cartilage,'canal',68,10,(u,v)=>rimAt(u,.26+v*.74));
  hairs(parent,m);

  const upper=path(roof,96),lower=path(floor,56);
  const superiorBone=path([above.at(-1),[-.94,1.524],[-.699,1.968],[-.16,2.184],[.564,2.13],
    [1.157,1.88],[1.49,1.471],[1.84,1.075],[1.996,.62],[1.974,.18],
    [1.949,-.107],[1.941,-.221],[2.002,-.343]],96);
  const inferiorBone=path([below.at(-1),[-.175,-1.515],[.222,-1.599],[.738,-1.616],
    [1.098,-1.5],[1.332,-1.414],[1.402,-1.459]],56);
  wall(parent,m,'cavity',upper,superiorBone,m.lining);
  wall(parent,m,'cavity',lower,inferiorBone,m.lining);
  // The tympanic annulus and tubal orifice meet the recessed wall along
  // their actual semicircular openings, including the depth of the section.
  const orifice=series(16,t=>lerp3(roof.at(-1),floor.at(-1),.5-.5*Math.cos(Math.PI*t),
    -.45*Math.sin(Math.PI*t)));
  const annulus=series(58,t=>lerp3(inferior,superior,t,-.78*Math.sin(Math.PI*t)**.86));
  const outline=[...upper,...orifice.slice(1,-1),...lower.slice().reverse(),...annulus.slice(1)];
  posterior(parent,m.recess,'cavity',outline,[.46,.24]);
  // Front transparent cap over the middle ear. Leave the cut margins clear.
  patch(parent,m.glass,'',outline.length-1,18,(u,v,i)=>{
    const z=-(outline[i][2]||0);
    return lerp3([.46,.24],outline[i],Math.cos(v*Math.PI*.5),z+(1.09-z)*Math.sin(v*Math.PI*.5)+.015);
  });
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
export function lumen(t,s){
  const x=mix(1.5975,3.455,t),y=mix(-.841,-1.946,t)-.05*Math.sin(Math.PI*t);
  const closure=ease(t,.15,.51)*(1-ease(t,.74,.991));
  const opening=.17*s.ventilation;
  const half=.194-.067*Math.sin(Math.PI*t)+.112*ease(t,.788,1);
  const h=mix(half,.005+opening,closure);
  const spread=(.0625*(1-t)+.05*Math.sin(Math.PI*t))*(1-closure*(1-s.ventilation));
  return [[x+spread,y+h,0],[x-spread,y-h,0]];
}
export function auditoryTube(parent,m){
  const n=56;
  const top=patch(parent,m.fold,'tube',n,10), bottom=patch(parent,m.fold,'tube',n,10);
  const canal=patch(parent,m.tubal,'tube',n,16);
  const edgeA=ribbon(parent,m.skin,'tube',n,.022);
  const edgeB=ribbon(parent,m.skin,'tube',n,.022);
  const outside=[[],[]];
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
  const lip=series(16,t=>lerp3(rim.at(-1),rim[0],.5-.5*Math.cos(Math.PI*t),-.45*Math.sin(Math.PI*t)));
  posterior(parent,m.canal,'pharynx',rim.concat(lip.slice(1)),[3.73,-1.923]);
  const torus=path([[3.455,-1.64],[3.469,-1.531],[3.426,-1.396],[3.459,-1.171],
    [3.407,-.972],[3.504,-.836],[3.647,-.862]],24);
  patch(parent,m.fold,'pharynx',24,16,(u,v,i)=>lerp3(torus[i],rim[i],v,.153*Math.sin(Math.PI*v)));
  thread(parent,m.fold,'pharynx',rim.slice(0,25),.044,30);
  const fold=path([[3.291,-2.427],[3.497,-2.531],[3.692,-2.569],[3.965,-2.54]],16);
  patch(parent,m.muscle,'pharynx',16,12,(u,v,i)=>lerp3(fold[i],rim[64-i],v,.084*Math.sin(Math.PI*v)));
  thread(parent,m.fold,'pharynx',rim.slice(48),.036,18);
  return s=>{
    const pairs=series(n,t=>lumen(t,s));
    for(const [i,shape,edge] of [[0,top,edgeA],[1,bottom,edgeB]]){
      shape((u,v,j)=>lerp3(pairs[j][i],outside[i][j],v,.008+.044*Math.sin(Math.PI*v)));
      edge(pairs.map(p=>p[i]));
    }
    canal((u,v,i)=>lerp3(pairs[i][0],pairs[i][1],.5-.5*Math.cos(Math.PI*v),
      -.45*Math.sin(Math.PI*v)));
  };
}
