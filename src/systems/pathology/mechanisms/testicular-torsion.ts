import * as T from 'three';
import type {Mechanism} from './types.ts';
import {Tissue, type P, type Line, E, L, curve, rand, bell, sin, cos, PI, tau} from './shared/g05.ts';

// Left testis seen laterally. Local +X points posteriorly, +Y superiorly.
// The tunica vaginalis is opened. The section travels with the organ.
// No clock, diagnostic threshold or reduction manoeuvre is encoded.
const cx=-.285,cy=-1.438,rx=1.29,ry=1.548,rz=1.14;
const cut=.315, spread=Math.sqrt(1-cut*cut);
const meet=.614,top=3.226;
const rust=0x9b4247, violet=0x74658a, pooled=0x4e3558;
const ivory=0xefcca2;
const section=(a:number,r:number,h:number):P=>[
  cx+rx*spread*r*cos(a),cy+ry*spread*r*sin(a),rz*cut+h,
];
const capsule=(a:number,b:number,d=0):P=>[
  cx+(rx+d)*cos(a)*sin(b),cy+(ry+d)*sin(a)*sin(b),(rz+d)*cos(b),
];
const start=Math.acos(cut);
const grain=(x:number,y:number)=>.013*sin(26*x+8*y)*cos(19*y)+.007*cos(37*x-9*y);

function gland(host:T.Group){
  const shell=new Tissue(),tissue=new Tissue(),fibres=new Tissue();
  shell.surface(100,38,0xe9c097,(u,v)=>capsule(tau*u,L(start,PI,v)),0x885162,.052);
  shell.surface(100,6,0xf6d6ae,(u,v)=>section(tau*u,1-.079*v,.019*sin(PI*v)),0xcd8e85);
  shell.tube(0xf4d6b0,u=>section(tau*u,.998,0),.027,124,8,0xb57879);
  shell.tube(0xda9881,u=>section(tau*u,.926,.004),.015,124,7,0x794559);
  // A second, thin reflection of the opened serous investment stops at the hilum.
  shell.surface(99,6,0xecc6ad,(u,v)=>{
    const a=.684+u*(tau-1.29);
    return capsule(a,start+.105*v,.012+.029*bell((v-.21)*5));
  },0xb47883);
  shell.tube(0xf9dabe,u=>capsule(.684+u*(tau-1.29),start,.037),.011,99,7,0xe8ac9c);
  const hilum:P=[.475,-1.26,.365];
  const ray=(a:number,r:number,h:number):P=>{
    const [x,y]=section(a,.934,0);
    return [L(hilum[0],x,r),L(hilum[1],y,r),hilum[2]+h];
  };
  // Wedge-shaped lobules have a common posterior convergence, not a central lumen.
  const edges=Array.from({length:21},(_,j)=>.23+tau*j/20+.043*sin(tau*7*j/20));
  for(let i=0;i<20;i++){
    const a=edges[i],b=edges[i+1];
    const arch=(u:number,v:number)=>.055*sin(PI*u)*sin(PI*v);
    tissue.surface(10,25,[0xe3a66d,0xd99768,0xe3a47d,0xd89471][i%4],(u,v)=>{
      const [x,y,z]=ray(L(a,b,u),v,arch(u,v));
      return [x,y,z+grain(x,y)*sin(PI*v)];
    },[0x82435a,0x733249,0x934655,0x79394e][i%4],.114);
    fibres.tube(0xf4c18c,u=>ray(a,u,.009),u=>.007+.01*u,28,7,0xbb7679);
    // Tangled seminiferous tubules on the cut plane, enlarged for legibility.
    for(let j=0;j<3;j++){
      const seed=rand(i*4+j),base=.182+j*.315;
      fibres.tube(j%2?0xefbc84:0xe7ac77,u=>{
        const h=tau*(u*(7+3*seed)+seed),r=.097+.872*u+.023*sin(h);
        const v=base+.091*cos(h)+.035*sin(17*u+i);
        const [x,y,z]=ray(L(a,b,v),r,arch(v,r));
        return [x,y,z+grain(x,y)*sin(PI*r)+.007+.009*sin(3*h)];
      },u=>.003+.009*sin(PI*u),78,5,j%2?0x9e5365:0x8c4355);
    }
  }
  shell.oval(0xebc29a,hilum,[.131,.483,.062],undefined,undefined,0xbd8584,-.113,28);
  for(let i=0;i<6;i++){
    const h=(i-2.5)*.028;
    fibres.tube(0xf6dbad,u=>[.46+h+.041*sin(17*u+i),-1.62+.774*u,.421-.008*cos(11*u)],.008,28,5,0xc88683);
  }
  const wall=shell.mount(host,'Tunica albuginea, serosal reflection and mediastinum',1,.39);
  const lobules=tissue.mount(host,'Testicular lobules');
  const structure=fibres.mount(host,'Septa, coiled tubules and rete testis');
  return (congestion:number,ischemia:number)=>{
    wall(.48*congestion+.52*ischemia);
    lobules(.29*congestion+.71*ischemia);
    structure(.29*congestion+.71*ischemia);
  };
}

// From the efferent ductules at the superior pole, along the posterior
// border and around the inferior pole. The ductus continues from the tail.
const epid=curve([.051,.047,-.004],[.458,-.042,-.015],[.848,-.381,-.051],
  [1.079,-1.153,-.067],[1.045,-1.942,-.045],[.823,-2.429,-.028],[.514,-2.731,-.015]);
const thickness=(u:number)=>.153+.127*bell((u-.137)/.175)+.093*bell((u-.949)/.108);
const vas=curve(epid(1,0),[.796,-2.804,-.092],[1.272,-2.328,-.22],[1.418,-1.422,-.282],
  [1.317,-.641,-.316],[.987,.004,-.274],[.528,.25,-.134],
  [.351,.436,-.051],[.351,.534,-.051],[.351,meet,-.051]);

function adnexa(host:T.Group){
  const body=new Tissue(),duct=new Tissue();
  body.tube(0xc68969,epid,thickness,92,18,0x9e5b6b);
  for(let j=0;j<2;j++){
    body.oval(0xdb946d,epid(j,0),[.225,.173,.166],undefined,undefined,0x9f5a65,0,20);
  }
  // Loops follow a rotating normal frame around the epididymal core.
  for(let j=0;j<5;j++){
    body.tube([0xecac7c,0xe8a77d,0xe1986e][j%3],u=>{
      const h=tau*(u*7+j/5),v=.013+.974*u+.019*sin(23*tau*u+j);
      const [x,y,z]=epid(v,0),a=epid(v-.002,0),b=epid(v+.002,0);
      const phi=Math.atan2(b[1]-a[1],b[0]-a[0]);
      const r=thickness(v)*(.94+.052*sin(59*tau*u+j));
      return [x-r*sin(phi)*cos(h),y+r*cos(phi)*cos(h),z+r*sin(h)];
    },u=>.024+.017*bell((u-.14)/.25),218,7,0xaf656c);
  }
  for(let i=0;i<8;i++)duct.tube(0xf0c89d,u=>[
    .484+.031*sin(12*u+i)+.011*i,-.91+.731*u,.393-.286*u+.025*sin(31*u+i)
  ],u=>.008+.007*u,38,6,0xd1988a);
  duct.tube(ivory,vas,.096,108,16,0xe7ba97);
  for(let i=0;i<4;i++)duct.tube(0xd89c77,u=>{
    const [x,y,z]=vas(u,0),h=i*PI*.5+.35*sin(12*u);
    const a=vas(u-.002,0),b=vas(u+.002,0),w=Math.atan2(b[1]-a[1],b[0]-a[0]);
    return [x-.093*sin(w)*cos(h),y+.093*cos(w)*cos(h),z+.087*sin(h)];
  },u=>.009*(1-E(u,.7,.85)),80,5,0xd59674);
  const tail=body.mount(host,'Epididymis: head, body and tail',1,.46);
  const continuation=duct.mount(host,'Efferent ductules and ductus deferens');
  return (k:number)=>{tail(k);continuation(k);};
}


// All five superior joins are shared with the deforming cord, in the same
// local frame. The superior ends of the cord remain in the inguinal canal.
const stems:P[]=[[-.214,meet,.18],[.09,meet,.178],[-.275,meet,-.122],[.023,meet,-.183],vas(1,0)];
const caliber=[.102,.115,.088,.105,.096];
function circulation(host:T.Group){
  const plexus=new Tissue(),capsular=new Tissue(),delivery=new Tissue();
  // Each distal tube ends in a plane normal to local Y. Its last 16
  // perimeter positions are shared geometrically with the moving sweep.
  const margin=(a:number,d:number)=>capsule(a,start,d);
  const gate=margin(1.672,.032);
  const feeder=curve(stems[0],[-.214,.534,.18],[-.214,.462,.18],[-.261,.317,.224],[-.371,.218,.29],gate);
  delivery.tube(0xc54b42,feeder,u=>.102-.042*E(u,.154,1),31,16,0x863a46);
  for(const s of [-1,1]){
    const route:Line=u=>margin(1.672+s*u*2.77,.032);
    delivery.tube(0xba4e43,route,u=>.043-.032*u,63,9,0x763040);
    for(let i=0;i<7;i++){
      const u=(i+.22)/7;
      const a=1.672+s*2.77*u;
      const b=PI-.186;
      const twig:Line=v=>capsule(a+.068*sin(7*v+i)*v,L(start,b,.85*v),.023-.013*v);
      delivery.tube(0xb64539,twig,v=>.024-.017*v,28,7,0x79394b);
      const origin=twig(.41,0);
      const fork=curve(origin,capsule(a+.104*s,1.987,.02),capsule(a+.17*s,2.156,.013));
      delivery.tube(0xc45148,fork,v=>.012*(1-.86*v),18,6,0x813443);
    }
  }
  // Anastomosing venous arcades around the distal artery. The blood
  // channel expands on the testicular side of the compressed segment.
  for(let j=0;j<3;j++){
    const [ax,,az]=stems[j+1],end:P=[ax,.48,az];
    const neck=caliber[j+1];
    plexus.tube(violet,u=>[ax,L(.46,meet,u),az],(u,k)=>neck*(1+.185*k-.11*bell(u/.24)),16,16,pooled);
    const cap:P=[ax,.476,az];
    plexus.oval(violet,cap,[neck*.89,.091,neck*.89],cap,[neck*1.05,.111,neck*1.05],pooled,0,16,0);
    const a0=[1.342,2.141,1.619][j],b0=[1.224,1.831,2.016][j];
    for(let i=0;i<3;i++){
      const a=a0+(i-1)*.222,b=b0+(i-1)*.041;
      const p=capsule(a,b,.037),h=3*j+i;
      const route:Line=(u,k)=>{
        const w=sin(PI*u);
        return [L(p[0],end[0],u)+w*((i-1)*.093+.054*sin(11*u+h))*(1+.34*k),
          L(p[1],end[1],u)+.037*sin(tau*u+h)*w,
          L(p[2],end[2],u)+w*(.048*cos(8*u+h)+(i-1)*.036)];
      };
      plexus.tube(violet,route,(u,k)=>.036+.011*sin(PI*u)+.022*k,28,8,pooled);
      const drift=(i-1)*.61+.21*sin(h);
      const vein:Line=u=>capsule(a+drift*u+.048*sin(9*u+h)*u,b+(2.83-b)*u,.023);
      capsular.tube(0x7d6576,vein,(u,k)=>(.034+.029*k)*(1-.79*u),36,8,0x56314f);
      for(let l=0;l<3;l++){
        const v=(l+1)/5;
        const fork=curve(vein(v,0),capsule(a+drift*v+.074,b+(2.83-b)*v+.083,.023),
          capsule(a+drift*v+.188,b+(2.83-b)*v+.166,.018));
        capsular.tube(0x886a7b,fork,(u,k)=>(.015+.009*k)*(1-.77*u),15,6,0x5c314f);
      }
    }
    plexus.tube(violet,u=>{
      const h=a0-.222+.444*u;
      return capsule(h,b0-.041+.082*u,.027);
    },(_u,k)=>.035+.027*k,21,7,pooled);
  }
  // Exposed ends of small septal branches at the cut.
  for(let j=0;j<13;j++){
    const a=.67+j*.382;
    const branch:Line=u=>{
      const [x,y,z]=section(a,.941-.532*u,0);
      return [L(x,.475,.49*u)+.018*sin(12*u),L(y,-1.26,.51*u),z+.051+.022*sin(u*PI)];
    };
    capsular.tube(j%3?rust:violet,branch,(u,k)=>(.016+(j%3?0:.009*k))*(1-.72*u),26,7,
      j%3?0x722c43:pooled);
  }
  const a=delivery.mount(host,'Testicular artery and capsular branches',1,.34);
  const v=plexus.mount(host,'Pampiniform venous plexus',1,.38);
  const c=capsular.mount(host,'Capsular veins and septal vessels',1,.42);
  return (stasis:number,ischemia:number)=>{a(ischemia);v(stasis);c(stasis);};
}

// A single indexed sweep for the five channels and their longitudinal
// wall fibres. No topology or material is allocated when scrubbing.
const N=94,M=16;
const band=(f:number)=>bell((f-Math.round(f))/.149);
const angle=(t:number)=>tau*(.56*E(t,.03,.47)+.409*E(t,.353,.936));
const tilt=(t:number)=>-.113+.506*E(t,.116,.778);
function bundle(host:T.Group){
  const g=new T.BufferGeometry();
  const n=stems.length*(N+1)*(M+1);
  const xyz=new T.BufferAttribute(new Float32Array(n*3),3);
  const rgb=new T.BufferAttribute(new Float32Array(n*3),3);
  xyz.setUsage(T.DynamicDrawUsage);rgb.setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',xyz);g.setAttribute('color',rgb);
  const ix:number[]=[];
  for(let j=0;j<stems.length;j++)for(let i=0;i<N;i++)for(let l=0;l<M;l++){
    const h=(j*(N+1)+i)*(M+1)+l;
    ix.push(h,h+M+1,h+1,h+1,h+M+1,h+M+2);
  }
  g.setIndex(ix);
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.37}));
  mesh.name='Cord: testicular artery, draining veins and ductus deferens';
  mesh.frustumCulled=false;
  host.add(mesh);
  const base=[0xbd4138,0x6d668e,0x62658b,0x817292,ivory].map(c=>new T.Color(c));
  const dark=[0x743142,pooled,pooled,pooled,0xe7ba97].map(c=>new T.Color(c));
  const amber=new T.Color(0xffc197),sky=new T.Color(0xc4ceec);
  const tone=new T.Color(),temp=new T.Color();
  // Back half of the opened spermatic fascia. Follow the outer contour
  // of the cord, leaving its anterior face exposed for the flow study.
  const back=new T.BufferGeometry(),width=26;
  const sleeve=new T.BufferAttribute(new Float32Array(3*(N+1)*(width+1)),3);
  const pigment:number[]=[],faces:number[]=[];
  for(let i=0;i<=N;i++)for(let l=0;l<=width;l++){
    const h=i*(width+1)+l;
    if(i&&l)faces.push(h-width-2,h-1,h,h-width-2,h,h-width-1);
    const x=.81+.07*cos(i*.3+4*l)+.05*sin(i*.71+l);
    pigment.push(x,.66*x,.43*x);
  }
  back.setAttribute('color',new T.Float32BufferAttribute(pigment,3));
  back.setAttribute('position',sleeve);
  back.setIndex(faces);
  const fascia=new T.Mesh(back,new T.MeshStandardMaterial({
    vertexColors:true,transparent:true,opacity:.21,depthWrite:false,roughness:.54,side:T.DoubleSide}));
  fascia.name='Opened covering of the cord';
  fascia.frustumCulled=false;host.add(fascia);
  const v=new T.Vector3(),tangent=new T.Vector3(),lateral=new T.Vector3(),front=new T.Vector3();
  const points=Array.from({length:N+1},()=>new T.Vector3());
  const rotations=new Float32Array(N+1);
  const local=new T.Vector3();
  return (t:number,distal:T.Group,stasis:number,ischemia:number)=>{
    const twist=angle(t),tight=E(t,.105,.73),venous=E(t,.235,.568);
    const inflow=1-E(t,.577,.946),outflow=1-venous;
    const speedV=3.66*(Math.min(t,.235)+.18*(1-(1-E(t,.235,.568))**.68));
    const speedA=4.37*(Math.min(t,.577)+.202*(1-(1-E(t,.577,.946))**.64));
    const at=distal.position,S=distal.scale;
    for(let j=0;j<stems.length;j++){
      const [x,,z]=stems[j],artery=j===0,duct=j===4,vein=!artery&&!duct;
      for(let i=0;i<=N;i++){
        const u=i/N,near=1-E(u,0,.42),w=1-E(u,.049,.918);
        const spin=twist*w,tiltHere=tilt(t)*near;
        const pinch=tight*bell((u-.49)/.204)*sin(PI*u);
        const size=(1+.132*sin(PI*u)-.238*pinch)*(1+.069*(1-E(t,.47,.96))*sin(PI*u));
        const ax=x*size*L(1,S.x,near),az=z*size*L(1,S.z,near);
        const dx=ax*cos(spin)+az*sin(spin);
        const dz=-ax*sin(spin)+az*cos(spin);
        const dy=meet*S.y;
        rotations[i]=spin;
        const lift=(at.y+dy*cos(tilt(t)))*(1-u)+top*u;
        points[i].set((at.x-dy*sin(tilt(t)))*(1-u)-.12*u+.102*sin(PI*u)+dx*cos(tiltHere),
          lift+dx*sin(tiltHere),at.z*(1-u)+dz+.062*sin(PI*u));
      }
      // Match not only the rim, but the outgoing tangent as well. The
      // correction decays along the cord without shifting the anchored top.
      local.set(0,2.46/N,0).applyQuaternion(distal.quaternion);
      local.add(points[0]).sub(points[1]);
      for(let i=1;i<N;i++){
        const w=i*Math.exp(-(i-1)/(N*.083))*(1-E(i/N,.28,.68));
        points[i].addScaledVector(local,w);
      }
      for(let i=0;i<=N;i++){
        const u=i/N,p=points[i],spin=rotations[i];
        tangent.subVectors(points[Math.min(i+1,N)],points[Math.max(0,i-1)]).normalize();
        lateral.set(cos(spin),0,-sin(spin));
        lateral.addScaledVector(tangent,-tangent.dot(lateral)).normalize();
        front.crossVectors(lateral,tangent).normalize();
        const waist=bell((u-.49)/.168)*sin(PI*u),downstream=1-E(u,.065,.464);
        const narrowing=vein?.739*venous:artery?.631*ischemia:.164*tight;
        const r=caliber[j]*(1-waist*narrowing+(vein?.185*stasis*downstream:0));
        const flow=duct?0:artery?inflow:outflow;
        // Moving highlights travel down the artery and up the veins.
        const wave=band(6*u+(artery?speedA:-speedV)+.22*j);
        const shade=duct?stasis:artery?ischemia*(.43+.55*downstream):stasis*(.57+.42*downstream);
        tone.copy(base[j]).lerp(dark[j],shade);
        for(let l=0;l<=M;l++){
          const h=tau*l/M,idx=((j*(N+1)+i)*(M+1)+l);
          const ru=r*(1+.018*sin(h*5+u*11));
          v.copy(p).addScaledVector(lateral,ru*cos(h)).addScaledVector(front,ru*sin(h));
          if(u<.101){
            const radius=caliber[j]*(vein?1+.185*stasis:1);
            local.set(radius*cos(h),0,radius*sin(h));
            local.multiply(S).applyQuaternion(distal.quaternion).add(p);
            v.lerp(local,1-E(u,0,.101));
          }
          xyz.setXYZ(idx,v.x,v.y,v.z);
          temp.copy(tone).lerp(artery?amber:sky,E(u,0,.082)*.85*wave*flow*(.64+.36*cos(2*h)));
          temp.multiplyScalar(1+E(u,0,.122)*(.072*sin(14*u+4*h)+.042*cos(65*u+3*h)));
          rgb.setXYZ(idx,temp.r,temp.g,temp.b);
        }
      }
    }
    for(let i=0;i<=N;i++){
      const u=i/N,near=1-E(u,0,.42),phi=tilt(t)*near;
      const x=(at.x-meet*S.y*sin(tilt(t)))*(1-u)-.12*u+.102*sin(PI*u);
      const y=(at.y+meet*S.y*cos(tilt(t)))*(1-u)+top*u;
      const z=.062*sin(PI*u);
      const r=(.482+.035*near+.042*sin(PI*u))*(1-.208*tight*bell((u-.49)/.208));
      for(let l=0;l<=width;l++){
        const a=PI*l/width;
        const h=r*(1+.014*cos(13*a+rotations[i])+ .009*sin(17*u+9*a));
        sleeve.setXYZ(i*(width+1)+l,x+h*cos(a)*cos(phi),y+h*cos(a)*sin(phi),z-.967*h*sin(a));
      }
    }
    sleeve.needsUpdate=true;
    back.computeVertexNormals();back.computeBoundingSphere();
    xyz.needsUpdate=true;rgb.needsUpdate=true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
  };
}

function build(root:T.Group){
  const unit=new T.Group();
  unit.name='Left testis and epididymis rotating together';
  root.add(unit);
  const testis=gland(unit),epididymis=adnexa(unit),blood=circulation(unit),cord=bundle(root);
  const pose=(value:number)=>{
    const t=T.MathUtils.clamp(value,0,1);
    const stasis=E(t,.264,.662),oedema=E(t,.391,.881),ischemia=E(t,.581,.996);
    unit.scale.set(1+.137*oedema,1+.086*oedema,1+.132*oedema);
    unit.rotation.set(0,angle(t),tilt(t),'ZYX');
    unit.position.set(.164-.424*E(t,.305,.806),.283*E(t,.13,.783),0);
    testis(stasis,ischemia);
    epididymis(stasis);
    blood(stasis,ischemia);
    cord(t,unit,stasis,ischemia);
  };
  pose(0);
  return pose;
}

export const mechanism:Mechanism={
  title:['Testis torsiyonu · Kordun dönmesi','Testicular torsion · Twisting of the cord'],
  kind:'change',
  eye:[.127,.064,1],center:[0,.072,0],size:[4.83,6.67],
  note:['Sol testisin intravajinal torsiyonu örnekleniyor. Dönüş, akış izleri ve süre temsilîdir. Ani testis ağrısı acil değerlendirme gerektirir.',
    'One example of left intravaginal torsion. Rotation, flow tracers and timing are illustrative. Sudden testicular pain needs emergency assessment.'],
  sources:[
    ['EAU · Acute scrotum','https://uroweb.org/guidelines/paediatric-urology/chapter/acute-scrotum'],
    ['American Family Physician · Testicular torsion','https://www.aafp.org/afp/2013/1215/p835'],
    ['NCBI Bookshelf · Anatomy of the testes','https://www.ncbi.nlm.nih.gov/books/NBK470201/'],
  ],
  steps:[
    {at:0,title:['Kord ve dolaşım','Cord and circulation'],
      text:['Arter testise kan getirir, toplardamarlar kanı geri taşır. Epididim kuyruğundan çıkan açık renkli sperm kanalı da kordun içindedir.',
        'The artery supplies the testis and the veins drain it. The pale vas deferens runs from the epididymal tail into the cord.'],
      point:[-0.091259,1.952165,0.379326]},
    {at:.25,title:['Kord burulur','The cord twists'],
      text:['Testis ve epididim tunika vajinalis içinde birlikte döner. Kordun alt bölümü de bu hareketle burulur.',
        'The testis and epididymis rotate together within the tunica vaginalis, twisting the lower part of the spermatic cord.'],
      point:[0.248261,1.717807,0.478206]},
    {at:.5,title:['Venöz dönüş azalır','Venous drainage falls'],
      text:['İnce duvarlı toplardamarlar sıkışır. Arterden hâlâ kan gelirken testis tarafındaki venlerde kan göllenir.',
        'The thin-walled veins are compressed. Blood pools on the testicular side while arterial inflow continues.'],
      point:[-0.267043,1.066719,0.057303]},
    {at:.75,title:['Ödem ve azalan kan akımı','Swelling and reduced inflow'],
      text:['Göllenme ve sıvı birikimiyle testis şişer. Bu örnekte korddaki arterin taşıdığı kan da azalır.',
        'Venous congestion and fluid accumulation cause swelling. In this example arterial inflow through the cord also falls.'],
      point:[0.076176,2.164338,0.244895]},
    {at:1,title:['İskemi riski','Risk of ischaemia'],
      text:['Yetersiz kan akımı testis dokusunu oksijensiz bırakabilir. Torsiyon şüphesinde beklemeden acile başvurulmalıdır.',
        'Reduced blood supply can deprive testicular tissue of oxygen. Suspected torsion requires immediate emergency care.'],
      point:[-0.32112,-1.228688,0.337636]},
  ],
  build,
};
