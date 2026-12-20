import * as T from 'three';
import {V,PI,sin,cos,exp,tau,spline,patch,strand,surfaceKit} from './tissue.js';

// Midline view from the patient's left. +X posterior, +Y cranial.
// Only the contralateral adnexa are retained behind the section.
const anterior=spline([[.112,-.685],[-.155,-.59],[-.143,-.306],[-.24,-.125],[-.59,.003],
  [-.986,.139],[-1.273,.352],[-1.39,.64],[-1.322,.918],[-1.10,1.105]]);
const posterior=spline([[.112,-.685],[.375,-.711],[.478,-.427],[.523,-.088],[.552,.24],
  [.483,.565],[.238,.91],[-.15,1.151],[-.638,1.322],[-1.10,1.105]]);
const canal=spline([[.112,-.685],[.178,-.514],[.19,-.29],[.153,-.114],[.013,.113],
  [-.212,.322],[-.467,.506],[-.722,.686],[-.95,.844]]);
const rectalFace=spline([[1.015,-1.92],[.841,-1.54],[.936,-1.24],[1.052,-.936],[1.02,-.55],
  [1.189,-.077],[1.317,.273],[1.44,.699],[1.448,1.121],[1.607,1.61],[1.815,1.97]]);
const rectalBack=spline([[1.428,-1.92],[1.288,-1.557],[1.619,-1.23],[1.87,-.89],[1.939,-.453],
  [1.952,.02],[2.055,.46],[2.113,.852],[2.144,1.31],[2.236,1.69],[2.412,1.91]]);
const side=(a,b,u,v,z)=>a.getPoint(u).lerp(b.getPoint(u),v).setZ(z);
function halfWall(a,b,zScale,front=false){
  return patch(84,28,(u,v)=>{
    const p=a.getPoint(u),q=b.getPoint(u),d=p.distanceTo(q)*zScale;
    return p.lerp(q,.5-.5*cos(v*PI)).setZ((front?1:-1)*d*sin(PI*v));
  });
}

export function posteriorSurface(u,z){
  const a=anterior.getPoint(u),b=posterior.getPoint(u);
  const f=Math.sqrt(Math.max(0,1-(z/(a.distanceTo(b)*.736))**2));
  return a.lerp(b,.5+.5*f).setZ(z);
}
export function serosa(u,z){
  const p=posteriorSurface(u,z);
  const tangent=posterior.getTangent(u);
  return p.add(new V(tangent.y,-tangent.x,0).multiplyScalar(.019));
}

function uterus({put}){
  const wall={target:'uterus',grain:1.03};
  put('Myometrium • far wall',halfWall(anterior,posterior,.736),0x954f69,wall);
  put('Perimetrium • transparent near wall',halfWall(anterior,posterior,.736,true),0x62dfd2,
    {glass:true,order:6});
  // Build both banks of the cavity. The cervical passage remains open at the external os.
  function lumen(u,s){
    const c=canal.getPoint(u),d=canal.getTangent(u);
    const end=Math.sqrt(Math.min(1,(1-u)*22));
    const w=(.024+.017*exp(-((u-.18)**2)/.006)+.009*sin(PI*u))*end;
    return c.addScaledVector(new V(d.y,-d.x,0),s*w);
  }
  function lining(u,s){
    const c=canal.getPoint(u),d=canal.getTangent(u);
    const w=.071+.072*T.MathUtils.smoothstep(u,.26,.48)+.008*sin(37*u+s)+.004*sin(82*u);
    const end=T.MathUtils.smoothstep(u,.905,1);
    return c.addScaledVector(new V(d.y,-d.x,0),s*w*(1-end)).addScaledVector(d,.13*end);
  }
  for(const s of [-1,1]){
    const edge=s===1?posterior:anterior;
    const bank=(u,v)=>{
      const p=lining(u,s).lerp(edge.getPoint(u),v);
      const f=sin(v*PI);
      const fibres=v+.031*sin(9*u+6*v)+.017*sin(13*u-12*v+s);
      p.z=f*(.014+.002*sin(137*fibres+2*sin(19*u))+.0038*sin(48*fibres+s*cos(28*v)));
      return p;
    };
    put('Myometrium • section',patch(100,78,bank),0xc57980,wall);
    put('Uterine serous margin',patch(88,3,(u,v)=>bank(u,.965+.035*v)),0xe8ae9c,wall);
    for(const cervix of [true,false]){
      put(cervix?'Endocervix':'Endometrium',patch(90,16,(a,v)=>{
        const u=cervix?.31*a:.31+.69*a;
        const q=lumen(u,s).lerp(lining(u,s),v);
        q.z=sin(PI*v)*(.031+.006*sin(157*u+s)+.004*sin(251*u));
        return q;
      }),cervix?0xc99b9c:0xffc4a0,{target:cervix?'uterus':'endometrium',shine:.42,grain:.87});
    }
    // Small arcuate vessels stay inside the muscle section.
    for(let j=0;j<4;j++){
      const nodes=Array.from({length:13},(_,i)=>{
        const u=.26+.15*j+.012*i;
        return bank(u,.59+.11*sin(i*.62+j)+.026*cos(i*2.2)).setZ(.024).toArray();
      });
      put('Arcuate vessel',strand(spline(nodes),u=>.007*sin(PI*u),26,5),0x984653,{shine:.19});
    }
  }
  put('Cavitas uteri',patch(86,9,(u,v)=>lumen(u,-1).lerp(lumen(u,1),v).setZ(-.034*sin(PI*v))),
    0x502539,{target:'endometrium',shine:.08});
}

function viscera({put}){
  // Nested walls enclose a concave lumen in each neighbouring organ.
  function organ(name,front,back,color,lining,lumen,depth,folds,target){
    const a=spline(front),b=spline(back);
    const cut=(u,v)=>{
      const d=a.getPoint(u).distanceTo(b.getPoint(u));
      const t=v<.5?v:1-v;
      const r=sin(PI*v)*d;
      return side(a,b,u,v,-depth*r+.044*r*cos(2*PI*folds*u+1.8*cos(PI*v))+.01*sin(t*88)*r);
    };
    put(name+' • lumen',patch(128,32,cut),lumen,{target,grain:.8});
    for(const s of [0,1]){
      const lip=(u,v)=>{
        const ratio=.15+.032*sin(tau*folds*u+s)+.022*cos(tau*folds*2*u);
        return side(a,b,u,s+(1-2*s)*ratio*v,.028*sin(PI*v)+.005*sin(120*u)*v);
      };
      put(name+' • wall',patch(110,10,lip),color,{target});
      put(name+' • mucosa',patch(118,6,(u,v)=>lip(u,.67+.33*v).add(new V(0,0,.004))),
        lining,{target,shine:.25});
      put(name+' • inner edge',patch(118,5,(u,v)=>{
        const p=lip(u,1),q=cut(u,s+(1-2*s)*(.15+.032*sin(tau*folds*u+s)+.022*cos(tau*folds*2*u)));
        return p.lerp(q,v);
      }),lining,{target});
    }
    put(name+' • near wall',halfWall(a,b,depth,true),0x77ccdd,{glass:true,order:5});
  }
  organ('Rectum',rectalFace.points.map(p=>p.toArray()),rectalBack.points.map(p=>p.toArray()),
    0x806b9d,0xb496ae,0x433952,.56,6,'rectum');
  organ('Vagina',[[-1.146,-1.972],[-.976,-1.635],[-.812,-1.3],[-.584,-.972],[-.384,-.683],[-.198,-.478]],
    [[-.698,-2.008],[-.497,-1.698],[-.238,-1.372],[.073,-1.046],[.431,-.904],[.552,-.524]],
    0x936073,0xd18d93,0x582f44,.65,13);
  organ('Vesica urinaria',[[-1.52,-1.92],[-1.48,-1.61],[-1.49,-1.285],[-1.766,-1.089],
    [-1.904,-.81],[-1.859,-.485],[-1.653,-.265],[-1.311,-.183]],
    [[-1.361,-1.923],[-1.285,-1.643],[-1.208,-1.329],[-.95,-1.1],
    [-.71,-.794],[-.59,-.489],[-.791,-.281],[-1.311,-.183]],
    0x428398,0x88babe,0x1a4559,.45,6);
}

function reflection({put}){
  // From the posterior fornix to the ventral rectum. The free rim is the
  // sagittal cut edge of the peritoneal reflection, not a ligament.
  const valley=spline([serosa(.238,0).toArray(),[.556,-.535],[.632,-.667],[.754,-.723],[.893,-.667],
    [.99,-.536],[1.046,-.335],[1.165,-.071],[1.303,.276],[1.422,.694],[1.43,1.111]]);
  const pocket=(u,v)=>{
    const p=valley.getPoint(u);
    const z=-.47*v;
    p.z=z;
    p.y+=.17*v*v*exp(-((u-.33)**2)/.051);
    p.x+=.036*v*sin(PI*u*8)+.07*v*v*(u-.33);
    return p.lerp(serosa(.238,-.249*v),1-T.MathUtils.smoothstep(u,0,.162));
  };
  const film={target:'peritoneum',alpha:.58,order:2,shine:.53};
  put('Peritoneum pelvis',patch(96,20,(u,v)=>serosa(.238+.586*u,-(.249+.29*u)*v)),
    0xe6bda5,film);
  put('Excavatio rectouterina',patch(90,24,pocket),0xbd8f91,{...film,target:'pouch'});
  const rim=(name,fn,col,target)=>put(name,strand(spline(Array.from({length:45},(_,i)=>fn(i/44).toArray())),.016,88),
    col,{target,shine:.62});
  rim('Posterior peritoneal margin',u=>serosa(.238+.586*u,0),0xf1c9ae,'peritoneum');
  rim('Rectouterine reflection',u=>pocket(u,0),0xd4a998,'pouch');
  return pocket;
}

// The far side of the pelvic floor and the loose connective tissue above it
// are kept in shadow. The posterior recess stays open above its reflection.
function support({put}){
  const top=spline([[-2.26,-1.25],[-1.826,-.824],[-1.354,-.607],[-.701,-.521],
    [-.11,-.288],[.472,-.538],[.747,-.748],[1.055,-.564],[1.613,-.654],[2.084,-1.231]]);
  const lower=spline([[-2.27,-1.82],[-1.78,-1.906],[-1.35,-1.91],[-.853,-1.938],
    [-.33,-1.902],[.158,-1.876],[.688,-1.84],[1.208,-1.785],[1.655,-1.624],[2.085,-1.294]]);
  const layer=(u,v)=>{
    const p=side(top,lower,u,v,-.875+.57*(2*u-1)**8+.079*v);
    p.z+=.016*sin(29*u+5*v)+.011*cos(51*u-7*v)+.006*sin(53*v);
    return p;
  };
  put('Pelvic connective tissue',patch(88,38,layer),0x25394a,{grain:1.55,shine:.04});
  put('Pelvic floor',patch(96,21,(u,v)=>{
    const p=layer(u,.757+.243*v);
    p.z+=.036+.041*sin(PI*v)+.004*sin(73*v+3*sin(14*u));
    return p;
  }),0x69475f,{grain:1.3,shine:.11});
  const pubic=spline([[-1.311,-.183],[-1.126,-.187],[-.79,-.273],[-.553,-.378],
    [-.365,-.312],[-.219,-.16],[-.344,-.051],[-.603,.025]]);
  put('Vesicouterine reflection',patch(64,16,(u,v)=>{
    const p=pubic.getPoint(u);
    p.z=-.43*v*sin(PI*u);
    p.y+=(.059*v*v+.007*sin(18*u)*v)*sin(PI*u);
    return p;
  }),0x4c969e,{grain:.7,shine:.16,alpha:.56,order:2});
}

function landmarks({put}){
  // Narrow landmarks at either edge give the anteroposterior orientation.
  const front=spline([[2.08,-1.297],[2.357,-.89],[2.469,-.17],[2.51,.694],[2.447,1.449],[2.238,1.98]]);
  const back=spline([[2.091,-1.319],[2.473,-.919],[2.679,-.17],[2.816,.72],[2.835,1.485],[2.877,1.95]]);
  for(let j=0;j<6;j++){
    put(j===0?'Coccyx':'Sacrum',patch(16,16,(u,v)=>{
      const t=(j+.027+.937*u)/6;
      return side(front,back,t,v,-.21+.14*sin(PI*v)*sin(PI*u));
    }),0x465972,{grain:1.05,shine:.08});
  }
  put('Symphysis pubica',patch(38,28,(u,v)=>new V(-2.18+.14*sin(v*PI)*cos(tau*u)-.14*v,
    -1.56+.42*cos(PI*v),.209*sin(PI*v)*sin(tau*u))),0x557284,{grain:.94});
}

export function makePelvis(){
  const group=new T.Group();
  const kit=surfaceKit(group);
  landmarks(kit);
  support(kit);
  viscera(kit);
  uterus(kit);
  const pocket=reflection(kit);
  const targets={
    uterus:new V(-.84,.997,.016),endometrium:new V(-.453,.61,.036),
    rectum:rectalFace.getPoint(.69),peritoneum:serosa(.385,0),pouch:pocket(.29,0)
  };
  return {group,kit,targets,update:kit.update};
}
