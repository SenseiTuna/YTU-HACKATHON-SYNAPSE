import * as T from 'three';
import type { Mechanism } from './types.ts';
import { Tissue, cells, curve, type P, type Line, sin, cos, PI, tau, L, E, rand, bell } from './shared/g05.ts';

// Anterior cut, patient right on the viewer's left. The section passes
// through both tubal ostia, the endometrial cavity and the cervical canal.
const mid=2.045, horn=.74, y0=.94, front=.13;
const site=.46, xc=horn-4.16*site, yc=1.254;
const lerp=(a:P,b:P,t:number):P=>[L(a[0],b[0],t),L(a[1],b[1],t),L(a[2],b[2],t)];

function uterus(root:T.Group){
  const muscle=new Tissue(),lining=new Tissue();
  const side=curve([horn,y0-.205,front],[.748,.408,front],[.96,-.035,front],[1.39,-.716,front],
    [1.59,-1.206,front],[1.566,-1.672,front],[1.679,-1.937,front],[1.921,-1.94,front]);
  const lumen=curve([horn,y0-.094,front],[1.169,.564,front],[1.642,.104,front],[1.908,-.518,front],
    [1.985,-1.074,front],[1.936,-1.464,front],[1.972,-1.807,front],[1.921,-1.94,front]);
  const mirror=(p:P,which:number):P=>[mid+which*(mid-p[0]),p[1],p[2]];
  const outer=(s:number):P=>[L(horn,2*mid-horn,s),y0+.205+.582*sin(s*PI)**.71,front];
  const roof=(s:number):P=>[L(horn,2*mid-horn,s),y0+.094-.161*sin(s*PI),front];
  function cut(inside:Line,outside:Line,count:number){
    const layer=(u:number,w:number):P=>{
      const [x,y,z]=lerp(inside(u,0),outside(u,0),w);
      return [x,y,z+.028*sin(w*PI)+.006*sin(24*u)*sin(PI*w)];
    };
    muscle.surface(count,10,0xc46b65,(u,v)=>layer(u,v),undefined,.107);
    lining.surface(count,4,0xe5977c,(u,v)=>{
      const p=layer(u,.235*v);p[2]+=.007;return p;
    },undefined,.095);
    for(let j=0;j<10;j++){
      const w=j===0?0:j===9?.98:.091*j+.12;
      muscle.tube([0xf3b58f,0xb45759,0xd78972,0xd98072][j%4],u=>{
        const p=layer(u,w+.019*sin(21*u+j)*sin(PI*u));p[2]+=.006;
        return p;
      },j===0?.026:j===9?.019:.009,Math.ceil(count*.78),5);
    }
    for(let j=0;j<16;j++){
      const start=.84*rand(j+7);
      muscle.tube(j%3?0xdf8e7a:0xa34955,u=>{
        const p=layer(start+.129*u,.27+.54*rand(j)+.054*sin(j+u*5));p[2]+=.011;
        return p;
      },u=>.012*sin(PI*u),9,4);
    }
  }
  cut(roof,outer,53);
  for(const sign of [-1,1]){
    cut(u=>mirror(lumen(u,0),sign),u=>mirror(side(u,0),sign),58);
  }
  // The cavity is continuous across the cornua. The back of the fundus
  // meets the posterior wall on the same curve as its two lateral edges.
  for(const cavity of [true,false]){
    const wall=cavity?lining:muscle,profile=cavity?lumen:side;
    const rim=cavity?roof:outer,color=cavity?0x89353c:0xb66460;
    const back=(u:number,v:number):P=>{
      const a=profile(u,0),x=L(a[0],2*mid-a[0],v);
      const z=front-(cavity?.188:.936)*sin(v*PI)*(mid-a[0])/(mid-horn);
      return [x,a[1],z];
    };
    wall.surface(58,26,color,back);
    wall.surface(26,8,color,(u,v)=>lerp(rim(u),back(0,u),v));
    if(cavity)for(let i=1;i<12;i++)
      lining.tube(i%2?0xc36055:0xb04c49,u=>back(.097+.734*u,i/12+.019*sin(u*9+i)),.011,30,5);
  }
  // Join the back of each tubal ostium to the posterior uterine wall.
  // Keep the canal open on the cut face all the way into the cavity.
  for(const sign of [-1,1])for(const w of [0,1]){
    const tissue=w?muscle:lining;
    tissue.surface(26,9,w?0xc46f62:0xa14a47,(u,v)=>{
      const p=ring(0,PI*u,w,0);
      return mirror([p[0]+v*.42,p[1]-.128*v,p[2]-.146*v],sign);
    });
  }
  // Short contralateral stump at the edge of the specimen.
  const stump:Line=u=>[2*mid-horn+.446*u,y0+.06*u*u,front];
  muscle.duct(stump,.094,.111,0xbf6462,0xef9982,22);
  muscle.mount(root,'Uterine muscle and contralateral isthmus');
  lining.mount(root,'Endometrium and empty uterine cavity');
}

// Local orthogonal sections follow the curve from the right uterine horn
// to the abdominal ostium. The ampulla is proximal to the fimbrial fan.
function axis(u:number){
  const a=Math.max(0,(u-.71)/.29);
  const x=horn-4.16*u+.47*a*a,y=y0+(yc-y0)*E(u,0,.39)-.818*a*a;
  const dx=-4.16+.94*a/.29,dy=u<.39?(yc-y0)*6*u*(.39-u)/(.39**3):-1.636*a/.29;
  const d=Math.hypot(dx,dy);
  return {x,y,nx:dy/d,ny:-dx/d};
}
function radius(u:number,k:number,w:number){
  const bulge=k*bell((u-site)/.166)*E(u,.105,.269)*(1-E(u,.677,.821));
  const r=.094+.167*E(u,.147,.396)-.106*E(u,.593,.844)+.129*E(u,.859,1);
  const thickness=.111+.096*E(u,.12,.416)-.098*E(u,.568,.828)-.091*bulge;
  return r+.545*bulge+thickness*w;
}
function ring(u:number,a:number,w:number,k:number):P{
  const {x,y,nx,ny}=axis(u),r=radius(u,k,w);
  return [x+nx*r*cos(a),y+ny*r*cos(a),front-r*sin(a)];
}

// A third shape key separates only the lower wall at the implantation
// site. Both sides share the very same cut plane up to the onset of tearing.
function halfTube(root:T.Group,side:number){
  const shell=new Tissue(),ridges=new Tissue();
  const along=(u:number)=>L(site,side<0?1:0,u);
  for(const w of [0,1]){
    const col=w?0xc26862:0x85373d;
    shell.surface(56,20,col,(u,v,k)=>ring(along(u),PI*v,w,k),w?0xc46561:0x953845,.076);
  }
  for(const a of [0,PI]){
    shell.surface(56,7,0xcf7563,(u,v,k)=>ring(along(u),a,v,k),0xb65754,.084);
    for(let j=0;j<5;j++){
      const line:Line=(u,k)=>{
        const p=ring(along(u),a,.25*j+.052*sin(u*22+j)*sin(PI*u),k);
        p[2]+=.007;
        return p;
      };
      shell.tube([0xffba94,0xec987e,0xb85959,0xd0806d,0xf29985][j],line,
        (u,k)=>(j===0?.029:.012)*(1-.42*k*bell((along(u)-site)/.132)),58,6);
    }
  }
  // Longitudinal, branching mucosal folds are taller in the ampulla.
  for(let j=0;j<12;j++){
    const crest=(s:number,v:number,k:number):P=>{
      const {x,y}=axis(s);
      const a=PI*(j+.52+.25*sin(25*s+1.3*j))/12;
      const base=ring(s,a,0,k);
      const fold=(.206+.31*E(s,.17,.418))*(.81+.16*cos(38*s+j))*(1-.83*k*bell((s-site)/.169));
      return lerp(base,[x,y,front],fold*v);
    };
    ridges.surface(52,2,j%2?0xd77968:0xb75a57,(u,v,k)=>crest(along(u),v,k),0xbe5c59);
    ridges.tube(j%2?0xf19a79:0xe08471,(u,k)=>crest(along(u),1,k),
      u=>.009+.009*E(along(u),.13,.43),52,5,0xde8d79);
    for(let m=0;m<3;m++){
      ridges.tube(0xe99479,(u,k)=>{
        const s=along(.084+m*.302+u*.154);
        return lerp(crest(s,.67,k),ring(s,PI*(j+.98)/12,0,k),u);
      },u=>.011*(1-.75*u),8,4);
    }
  }
  for(let j=0;j<3;j++){
    const at=(u:number,k:number):P=>{
      const s=along(u),p=ring(s,j===2?0:PI,.42+.124*j+.114*sin(31*s+3*j),k);
      p[2]+=.021;return p;
    };
    shell.tube(j===1?0x844454:0xba3a43,at,(u,k)=>.012+.014*bell((along(u)-site)/.136)*k,52,6,0x892b3a);
  }
  if(side<0)shell.surface(36,4,0xda846b,(u,v,k)=>ring(1,PI*u,v,k));
  const curves=[shell,ridges].map((tissue,i)=>{
    const update=tissue.mount(root,i?'Ampullary mucosal folds':'Muscular and serosal tubal wall');
    const mesh=root.children[root.children.length-1] as T.Mesh;
    const g=mesh.geometry,attr=g.morphAttributes.position![0] as T.BufferAttribute;
    const split=attr.clone();
    for(let n=0;n<split.count;n++){
      const x=split.getX(n),y=split.getY(n),z=split.getZ(n);
      const weight=E(yc-y,.416,.733)*(1-E(Math.abs(x-xc),0,.574))*E(z,-.372,front);
      split.setXYZ(n,x+side*weight*(.175+.044*sin(y*42+z*23)),y+weight*(.076*side+.036*sin(28*z+x*8)),z+.093*weight);
    }
    const tmp=new T.BufferGeometry();
    tmp.setIndex(g.index);tmp.setAttribute('position',split);tmp.computeVertexNormals();
    g.morphAttributes.position!.push(split);
    g.morphAttributes.normal!.push(tmp.getAttribute('normal') as T.BufferAttribute);
    g.morphAttributes.color!.push(g.morphAttributes.color![0]);
    mesh.updateMorphTargets();
    return (size:number,tear:number)=>{
      update(size*(1-tear));mesh.morphTargetInfluences![1]=tear;
    };
  });
  return (size:number,tear:number)=>curves.forEach(set=>set(size,tear));
}

// A folded funnel beside the ovary, not a closed conduit into the ovary.
function adnexa(root:T.Group){
  const fan=new Tissue(),ovary=new Tissue(),fold=new Tissue();
  const {x,y,nx,ny}=axis(1);
  for(let i=0;i<19;i++){
    const a=i*tau/19;
    const length=.383+.244*rand(i)+.186*E(-cos(a),.3,1);
    const fringe=(u:number,v:number):P=>{
      const phi=a+v*.178+.089*sin(u*8+i);
      const r=.35+u*(.263+.112*sin(i))+.043*sin(6*u+i)*u;
      return [x+r*nx*cos(phi)-.113*u+.133*sin(i+3*u)*u,y+r*ny*cos(phi)-length*u+.07*sin(7*u+i)*u,
        front-r*sin(phi)+.059*sin(7*u+v)*u];
    };
    fan.surface(19,6,0xd67865,(u,v)=>{
      const a=tau*v,p=fringe(u,cos(a)*(1-.715*u));p[1]+=.034*sin(a);return p;
    });
    fan.tube(0xf1a080,u=>fringe(u,0),u=>.026*(1-.87*u),16,5);
  }
  // Complete the anterior half of the infundibular rim where the cut ends.
  fan.surface(32,5,0xc96c60,(u,v)=>ring(1,-PI*u,v,0));
  fan.tube(0xec9b79,u=>ring(1,tau*u,.76,0),.033,52,7);
  fan.mount(root,'Infundibulum and fimbriae');

  const center:P=[-2.457,-.968,-.113];
  const surface=(a:number,b:number,h=0):P=>{
    const noise=1+.031*cos(6*a+2*b)*sin(b)+.027*sin(7*b+2*a)*sin(b)+.014*sin(16*a+9*b)*sin(b);
    const dx=(.946+h)*cos(a)*sin(b)*noise,dy=(.567+h)*sin(a)*sin(b)*noise;
    return [center[0]+dx*.91+dy*.414,center[1]+dy*.91-dx*.414,center[2]+(.514+h)*cos(b)*noise];
  };
  ovary.surface(50,30,0xe0a886,(u,v)=>surface(tau*u,PI*v),undefined,.085);
  for(let i=0;i<28;i++){
    const a=i*2.4,b=.33+1.14*rand(i+14),r=.05+.066*rand(i+81);
    const p=surface(a,b,-r*.59);
    ovary.oval(i%4?0xeabd9a:0xd99878,p,[r*1.18,r,r],p,undefined,0xeabd9a,a,9);
  }
  // Ovarian vessels enter the medial hilum. The ligament attaches below the horn.
  const ligament=curve([1.057,.451,-.13],[.414,.034,-.242],[-.369,-.632,-.47],
    [-1.05,-1.011,-.44],[-1.726,-1.177,-.266]);
  fold.tube(0xd29077,ligament,u=>.097+.04*cos(PI*u)**4,46,11);
  for(let i=0;i<3;i++)fold.tube(i===1?0xe6a680:0xc8786a,u=>{
    const [x,y,z]=ligament(u,0);return [x,y+.037*(i-1)+.009*sin(16*u+i),z+.101];
  },.012,38,5);
  for(let i=0;i<7;i++){
    const a=i*.414-1.24;
    const trace=(u:number):P=>surface(a*u+.088*sin(11*u+i),1.57-1.04*u,.002);
    ovary.tube(i%3?0xbb5953:0x905565,trace,u=>.019*(1-.931*u),38,6);
    for(let j=0;j<3;j++)ovary.tube(0xca7361,u=>{
      const f=.135+j*.19+.17*u;
      return surface(a*f+.088*sin(11*f+i)-.16*u,1.57-1.04*f,.002);
    },u=>.009*(1-u),10,4);
  }
  ovary.mount(root,'Right ovary');
  fold.mount(root,'Ovarian ligament');
  const sheet=new Tissue();
  const leaf=(u:number,v:number,k:number):P=>{
    const top=ring(.023+.715*u,2.47,1,k);
    const bottom=ligament(Math.min(1,u*1.26),0);
    bottom[0]-=.66*E(u,.784,1);bottom[1]+=.446*E(u,.784,1);
    const p=lerp(top,bottom,v);
    p[2]-=sin(v*PI)*(.18+.061*sin(22*u+v*3));
    return p;
  };
  sheet.surface(54,18,0xb57069,leaf);
  const support=sheet.mount(root,'Posterior fold of the mesosalpinx',.38);
  const veins=new Tissue();
  const arc=(u:number)=>.90-.066*sin(5*u+1);
  veins.tube(0x934e55,(u,k)=>{
    const p=leaf(u,arc(u),k);p[2]+=.014;return p;
  },u=>.015+.012*(1-sin(u*PI)),51,6);
  for(let i=0;i<9;i++){
    const trunk=(u:number,k:number,offset=0):P=>{
      const f=(i+.47+.196*sin(6*u+i)+offset)/9;
      const p=leaf(f,arc(f)*(1-u),k);
      p[2]+=.014;return p;
    };
    veins.tube(i%2?0xa24e51:0x88505b,trunk,u=>.019-.01*u,22,5);
    for(const d of [-1,1])veins.tube(0xbb6761,(u,k)=>trunk(.38+.59*u,k,.382*u*d),u=>.014-.01*u,13,5);
  }
  const arcade=veins.mount(root,'Mesosalpingeal vessels',.68);
  return (size:number)=>{support(size);arcade(size);};
}

// Chorionic sac in section. Its adherent pole and the villous attachment
// are positioned relative to the *moving inner wall*, not to the camera.
function implant(root:T.Group){
  const sac=new Tissue(),fronds=new Tissue();
  const globe=new T.Group();root.add(globe);
  const surface=(angle:number,depth:number,r:number):P=>{
    const w=r*(1+.025*sin(6*angle)*cos(depth)+.016*sin(11*angle-3*depth));
    return [w*cos(angle)*cos(depth),.93*w*sin(angle)*cos(depth),-w*sin(depth)];
  };
  for(const [r,c] of [[1,0xc87955],[.767,0x9e604c]]){
    sac.surface(60,14,c,(u,v)=>surface(tau*u,v*PI/2,r));
  }
  sac.surface(60,5,0xeca469,(u,v)=>surface(tau*u,0,L(.767,1,v)));
  for(let i=0;i<4;i++)
    sac.tube(i%2?0xfbc585:0xe08f61,u=>surface(tau*u,0,.772+i*.069),.023,62,5);
  for(let i=0;i<47;i++){
    const a=i*2.4,r=.065+.07*rand(i);
    const p=surface(a,.33*rand(i+7),.991);
    sac.oval(i%2?0xeaa474:0xf3b278,p,[r*.87,r,r*.79],p,undefined,0xf3b278,a,7);
  }
  sac.mount(globe,'Ampullary gestational sac');
  for(let i=0;i<17;i++){
    const a=L(-2.073,-1.069,i/16);
    const p=surface(a,0,.944);
    const d=.129+.094*rand(i);
    const stalk=(u:number):P=>[p[0]+d*u*cos(a)+.033*sin(6*u+i),p[1]+d*u*sin(a),.028+u*.063];
    fronds.tube(0xd07955,stalk,u=>.044-.024*u,9,5);
    for(let j=0;j<3;j++){
      const h=.33+.22*j;
      const twig=(u:number):P=>{
        const q=stalk(h+.19*u);
        return [q[0]+(j%2?1:-1)*u*.046,q[1]-.025*u,q[2]+.019*u];
      };
      fronds.tube(0xefab71,twig,u=>.023-.012*u,7,5);
      fronds.oval(0xf5bc84,twig(1),[.028,.038,.024],undefined,undefined,0xf5bc84,0,6);
    }
  }
  const anchor=new T.Group();globe.add(anchor);
  fronds.mount(anchor,'Chorionic villi at the implantation site');
  const n=48,invading=cells(root,'Trophoblastic invasion',n,0xffbb79,8);
  return (t:number,size:number,tear:number)=>{
    const appose=E(t,.046,.257),penetrate=E(t,.259,.528);
    const r=.161*appose+.132*penetrate+.336*size;
    const inner=yc-radius(site,size,0),thickness=radius(site,size,1)-radius(site,size,0);
    globe.visible=r>.0001;
    // The sac rounds out as the wall thins, keeping villous tips inside the serosa.
    globe.position.set(xc-.06*tear,inner+r*.846+.057*size+.043*tear,front+.021);
    globe.scale.set(r*(1.14-.159*size),r,r*.764);
    anchor.scale.set(1,.942+.135*penetrate-.241*size,1);
    for(let i=0;i<n;i++){
      const offset=(i%12-5.5+.475*sin(3.38*i))/5.9;
      const x=xc+offset*r*.79;
      const s=(horn-x)/4.16;
      const depth=(.094+.147*Math.floor(i/12)+.258*rand(i+8))*penetrate;
      const y=yc-radius(s,size,0)-depth*thickness;
      const q=penetrate*(.013+.019*rand(i))*(1-tear*E(.73-Math.abs(offset),0,.222));
      invading(i,[x+Math.sign(offset)*.041*tear,y+.048*tear*Math.sign(offset),front+.026+.01*rand(i+9)],q,q*1.19,q+.03*penetrate*(1-tear),.2*sin(i));
    }
  };
}

function peritoneum(root:T.Group){
  const tissue=new Tissue(),blood=new Tissue();
  const floor=(x:number,z:number)=>-2.138+.069*(x-xc)**2+.212*(z-.37)**2+.018*sin(x*6+z);
  const base=(u:number,v:number):P=>{
    const x=L(-3.64,1.389,u),z=L(-1.115,1.246,v)+.091*sin(12*u)-.31*(2*u-1)**6;
    return [x,floor(x,z)+.162*(2*u-1)**8,z];
  };
  tissue.surface(60,23,0xb56e68,base,undefined,.085);
  tissue.surface(60,23,0xb47167,(u,v)=>{
    const [x,y,z]=base(u,v);return [x,y-.097,z];
  });
  for(const s of [0,1])tissue.surface(23,2,0xad5f58,(u,v)=>{
    const [x,y,z]=base(s,u);return [x,y-.097*v,z];
  });
  for(const s of [0,1])tissue.surface(60,2,0xa85c56,(u,v)=>{
    const [x,y,z]=base(u,s);return [x,y-.097*v,z];
  });
  for(let i=0;i<6;i++){
    const x=rand(i+17)*.716,z=rand(i+14)*.666;
    tissue.tube(i%2?0xb76661:0xe39b87,u=>base(x+.226*u,z+.299*u+.03*sin(6*u+i)),.012,19,5);
  }
  tissue.mount(root,'Pelvic peritoneal surface');
  const drop=cells(root,'Intraperitoneal bleeding',27,0xb32131,8);
  const stains=cells(root,'Blood at the tubal defect',11,0x921e33,8);
  blood.surface(56,14,0x8e202e,(u,v,k)=>{
    const a=tau*u,r=k*(1+.071*sin(7*a)+.075*sin(3*a+.39))*v;
    const x=xc+1.29*cos(a)*r,z=.32+.651*sin(a)*r;
    return [x,floor(x,z)+k*(.016+.141*(1-v**3)+.017*sin(21*v)*sin(PI*v)),z];
  });
  const jet=new Tissue();
  jet.tube(0x9b1e30,(u,k)=>[xc+.057*sin(u*4)*k,.544-.907*u*k,.21+.114*E(u,0,.57)*k],
    (u,k)=>k*(.096-.062*u+.012*sin(16*u)),29,11);
  const stream=jet.mount(root,'Bleeding from the disrupted ampullary wall',1,.29);
  const puddle=blood.mount(root,'Blood collecting in the peritoneal cavity',1,.28);
  return (t:number,tear:number)=>{
    const phase=E(t,.813,.883),pool=E(t,.924,1);
    stream(phase);
    puddle(pool);
    for(let i=0;i<11;i++){
      const h=i/10,x=xc+tear*.198*(2*h-1);
      const r=(.022+.031*rand(i))*E(t,.758+.017*rand(i),.891);
      stains(i,[x,.402+.061*sin(i)+.036*(2*h-1),.176+tear*.107],r,r*1.36,r);
    }
    for(let i=0;i<27;i++){
      const q=E(t,.858+i*.005,.943+i*.005);
      const h=L(.12,-2.037,q*q);
      const r=phase*(.036+.031*rand(i))*E(q,0,.102)*(1-E(q,.964,1));
      const x=xc+.016*sin(i*2.12)+q*(.169*sin(i)*q+.026);
      drop(i,[x,h,.262+.123*q+.112*sin(i+.32)*q],r,r*(1.22+1.12*q),r,.081*sin(i));
    }
  };
}

function build(root:T.Group){
  uterus(root);
  const support=adnexa(root);
  const proximal=halfTube(root,1),distal=halfTube(root,-1);
  const sac=implant(root),bleed=peritoneum(root);
  const pose=(t:number)=>{
    const size=.171*E(t,.235,.491)+.829*E(t,.473,.762),tear=E(t,.775,.927);
    support(size);proximal(size,tear);distal(size,tear);
    sac(t,size,tear);bleed(t,tear);
  };
  pose(0);
  return pose;
}

export const mechanism:Mechanism={
  title:['Ektopik gebelik · Sağ tüp ampullası','Ectopic pregnancy · Right tubal ampulla'],
  kind:'change',center:[.045,.008,0],eye:[.033,.173,1],size:[7.87,5.04],
  note:['Bu örnekte sağ tüp boyuna açıldı. Yerleşim bölgesi ve duvar katmanları büyütüldü. Zaman, doku boyutları ve kan miktarı temsilîdir. Her dış gebelik rüptürle sonuçlanmaz.',
    'The right tube is opened lengthwise with the implantation site and wall layers enlarged. Timing, tissue dimensions and blood volume are illustrative. Not all ectopic pregnancies rupture.'],
  sources:[
    ['NCBI Bookshelf · Anatomy of the fallopian tube','https://www.ncbi.nlm.nih.gov/books/NBK547660/'],
    ['Clinics · Trophoblastic invasion in ampullary ectopic pregnancy','https://pubmed.ncbi.nlm.nih.gov/28076513/'],
    ['NCBI Bookshelf · Broad ligaments','https://www.ncbi.nlm.nih.gov/sites/books/NBK499943/'],
    ['RCOG · Ectopic pregnancy','https://www.rcog.org.uk/for-the-public/browse-our-patient-information/ectopic-pregnancy/'],
    ['MSD Manual · Ectopic pregnancy','https://www.msdmanuals.com/professional/gynecology-and-obstetrics/early-pregnancy-disorders/ectopic-pregnancy'],
  ],
  steps:[
    {at:0,title:['Rahim boşluğu ve tüp','Uterine cavity and tube'],point:[0.7519223,0.8895926,0.1276451],
      text:['Sağ tüpün dar istmusu rahim boşluğunu geniş ampullaya bağlar. Tüpün saçaklı ucu overin yanında periton boşluğuna açılır.',
        'The uterine cavity leads through the narrow isthmus to the wider ampulla of the right tube. Its fringed end opens into the peritoneal cavity beside the ovary.']},
    {at:.25,title:['Ampullada yerleşim','Implantation in the ampulla'],point:[-1.1744922,1.1274193,0.0570829],
      text:['Gebelik sağ tüpün ampullasındaki mukozaya yerleşir. Bu örnekte rahim içinde gebelik kesesi yoktur.',
        'In this example, implantation occurs in the mucosa of the right tubal ampulla. The uterine cavity remains empty.']},
    {at:.5,title:['Trofoblastın duvara ilerlemesi','Trophoblast invades the wall'],point:[-1.172126,0.8093392,0.1941806],
      text:['Trofoblast hücreleri mukozadan kas tabakasına doğru ilerler. Yerleşim bölgesindeki küçük damarlar zarar görebilir.',
        'Trophoblast cells extend from the mucosa into the muscle layer. Small vessels at the implantation site may be damaged.']},
    {at:.75,title:['Tüp duvarı gerilir','The tube distends'],point:[-1.1732208,2.1240851,0.1536134],
      text:['Gebelik kesesi büyüdükçe ampulla genişler. Bu kesitte gerilen duvar incelmiş, dış tabaka henüz bütünlüğünü korumuştur.',
        'The expanding gestational sac distends the ampulla. Here the stretched wall has thinned and its outer layer is still intact.']},
    {at:1,title:['Olası rüptür ve iç kanama','Possible rupture and internal bleeding'],point:[-1.183448,-1.9956517,0.7085452],
      text:['Tüp duvarı yırtılırsa karın içine kanama olabilir. Rüptür şüphesi acil tıbbi değerlendirme gerektirir.',
        'If the tube ruptures, blood can collect in the peritoneal cavity. Suspected rupture requires emergency medical assessment.']},
  ],
  build,
};
