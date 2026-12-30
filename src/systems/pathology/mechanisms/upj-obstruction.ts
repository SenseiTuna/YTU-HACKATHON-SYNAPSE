import * as T from 'three';
import type { Mechanism } from './types.ts';
import { Tissue, type P, type Line, curve, cells, E, L, PI, tau, sin, cos, rand, fract } from './shared/g05.ts';

// Anterior view of a coronal section of the right kidney. The positive x
// axis is medial, +y cranial. All three infundibula join one open pelvis.
type XY=[number,number];
const z=.211;
const point=(x:number,y:number,depth=z):P=>[x,y,depth];
const mix=(a:P,b:P,t:number):P=>[L(a[0],b[0],t),L(a[1],b[1],t),L(a[2],b[2],t)];
const shift=(p:P,d:number):P=>[p[0],p[1],p[2]+d];
const outline:XY[]=[
  [1.26,1.192],[1.386,2.204],[.696,2.928],[-.164,3.094],[-.998,2.961],
  [-1.661,2.49],[-2.127,1.739],[-2.443,.966],[-2.544,.01],[-2.536,-.867],
  [-2.262,-1.676],[-1.747,-2.238],[-1.063,-2.555],[-.208,-2.512],[.545,-2.104],
  [1.094,-1.455],[1.046,-.659],[.75,-.362],[.536,.202],[.789,.843],
];
const boundary=new T.CatmullRomCurve3(outline.map(([x,y])=>new T.Vector3(x,y,.025)),true);
const rim=(s:number):P=>{
  const p=boundary.getPoint(s/10);
  p.z-=.51*E(s,7.99,8.395)*(1-E(s,9.674,10));
  return p.toArray();
};
const origins:XY[]=[[.486,1.783],[-.287,2.02],[-1.051,1.76],[-1.468,.747],
  [-1.558,-.236],[-1.407,-1.229],[-.739,-1.541],[.026,-1.246]];
const lobes=origins.map(([x,y],i)=>{
  const [a,b]=rim(i+.5),length=Math.hypot(a-x,b-y);
  return {x,y,nx:(a-x)/length,ny:(b-y)/length,length};
});
function local(i:number,d:number,w:number,depth:number):P{
  const {x,y,nx,ny}=lobes[i];
  return [x+d*nx-w*ny,y+d*ny+w*nx,depth];
}
// The tip of each pyramid and the closed end of its cup share this arc.
// Initially convex, the papilla becomes flatter as the calyx rounds out.
function papilla(i:number,v:number,k:number):P{
  const a=2*v-1,d=lobes[i].length;
  return local(i,d*(.392*k)+(.181-.134*k)*a*a,a*(.154+.163*k),z+.014*(1-a*a));
}
function field(i:number,u:number,v:number,k:number):P{
  const edge=rim(i+.086+.828*v),pole=papilla(i,v,k);
  const base=mix(edge,point(lobes[i].x,lobes[i].y),.335-.166*k);
  base[2]=.081+.019*sin(PI*v);
  const p=mix(pole,base,u);
  p[2]+=.027*sin(PI*u)*sin(PI*v);
  return p;
}
function parenchyma(root:T.Group){
  const skin=new Tissue(),cortex=new Tissue(),medulla=new Tissue(),vessels=new Tissue();
  const centre=point(-.687,.226,-.891);
  const rear=(s:number,v:number):P=>{
    const p=mix(centre,rim(s),sin(v*PI/2));
    p[2]=L(.025,rim(s)[2],E(v,.406,1))-cos(v*PI/2)*(1.409+.039*sin(s*tau*.6)*v);
    return p;
  };
  skin.surface(164,34,0xa94740,(u,v)=>rear(10*u,v),undefined,.054);
  const bed=(s:number,v:number):P=>{
    const p=mix(centre,rim(s),v);
    p[2]=L(.025,rim(s)[2],v)-.924*(1-E(v,.035,.78))+.013*sin(2.7*tau*s)*sin(v*PI);
    return p;
  };
  cortex.surface(164,22,0xbb6252,(u,v)=>bed(10*u,v),undefined,.117);
  skin.tube(0xe69472,u=>rim(10*u),.034,186,7);
  skin.tube(0x933f39,u=>rear(10*u,.968),.018,186,6);
  // Cortical columns continue between adjacent pyramids. The inner border
  // migrates outwards with the pyramid bases in the late thin-rim example.
  function band(s:number,v:number,k:number):P{
    s=Math.max(0,Math.min(8,s));
    const edge=rim(s),i=Math.min(7,Math.floor(s)),u=s-i;
    const f=E(Math.abs(u-.5),.271,.5);
    const inner=field(i,1,Math.min(1,Math.max(0,(u-.086)/.828)),k);
    const gap=bed(s,.551+.218*k);
    gap[2]=-.045-.149*k;
    const p=mix(mix(inner,gap,f),edge,v);
    p[2]+=.026*sin(v*PI)+.009*sin(17*s+7*v)*sin(v*PI);
    return p;
  }
  cortex.surface(192,16,0xce7562,(u,v,k)=>band(8*u,v,k),0xc06b5c,.147);
  for(let j=0;j<188;j++){
    const s=8*(j+.284*rand(j))/188;
    cortex.tube(j%3?0xd88b71:0xb55c53,(u,k)=>{
      const p=band(s+.007*sin(7*u+j),.044+.738*u,k);
      return shift(p,.003);
    },u=>.006*sin(PI*u),7,4);
  }
  for(let i=0;i<8;i++){
    medulla.surface(22,16,0x9f514b,(u,v,k)=>field(i,u,v,k),0xa85f56,.109);
    // The lateral faces descend into the sinus, beneath the visible cut.
    for(const side of [0,1])medulla.surface(22,5,0x98443e,(u,v,k)=>{
      const p=field(i,u,side,k);return shift(p,-v*.49);
    });
    for(let j=0;j<21;j++){
      const f=(j+.49)/21;
      const trace:Line=(u,k)=>{
        const v=f+.014*sin(j+6*u)*sin(PI*u);
        return shift(field(i,u,v,k),.005);
      };
      medulla.tube([0xd08166,0xc47462,0x843a3a,0xe09874][j%4],trace,
        u=>.006+.009*u,18,5);
    }
    medulla.surface(7,16,0xe69b74,(u,v,k)=>shift(field(i,u*.164,v,k),.011),0xdd9474);
    medulla.tube(0xf0b087,(v,k)=>shift(papilla(i,v,k),.006),.021,16,7);
    for(let j=0;j<6;j++){
      const v=.102+.151*j;
      const at=(k:number)=>shift(field(i,.069+.019*sin(j+i),v,k),.014);
      medulla.oval(0x904c41,at(0),[.013,.012,.011],at(1),undefined,undefined,0,6);
    }
    // Interlobar vessels approach from the sinus. Their arcuate branches
    // turn along the base, with finer cortical branches towards the capsule.
    for(const sign of [-1,1]){
      const colour=sign>0?0xa93439:0x725367;
      const rootSide=sign>0?.053:.005;
      const arcade:Line=(u,k)=>shift(field(i,1-.979*rootSide,u,k),.017+rootSide*.59);
      vessels.tube(colour,arcade,u=>.024-.016*u,23,6);
      vessels.tube(colour,(u,k)=>{
        const end=arcade(0,k),start=field(i,.046,0,k);
        const p=mix(shift(start,-.529),end,u);
        return [p[0]+.053*sin(PI*u),p[1]-.029*sin(PI*u),p[2]+.214*sin(u*PI)];
      },u=>.039-.015*u,23,7);
      const hilum:P=[-.368,.951-.326*i,-.732-.079*sign];
      vessels.tube(colour,(u,k)=>mix(hilum,shift(field(i,.046,0,k),-.529),u),
        u=>.052-.013*u,14,6);
      for(let j=0;j<5;j++){
        const q=.083+j*.187;
        vessels.tube(colour,(u,k)=>{
          const p=band(i+.086+.828*q+.029*sin(6*u+i)*u,.732*u,k);
          return mix(arcade(q,k),shift(p,.012+.024*rootSide),E(u,0,.245));
        },u=>.012*(1-.818*u),14,5);
      }
    }
  }
  skin.mount(root,'Renal capsule and posterior surface');
  const thin=cortex.mount(root,'Renal cortex and columns');
  const compress=medulla.mount(root,'Medullary pyramids and papillary tips');
  const align=vessels.mount(root,'Interlobar and arcuate vascular branches');
  return (k:number)=>{thin(k);compress(k);align(k);};
}

const groups=[
  {first:0,head:[[.142,1.38],[-.129,1.486],[-.479,1.496],[-.83,1.307]]},
  {first:3,head:[[-.958,.714],[-1.096,.272],[-.991,-.151]]},
  {first:5,head:[[-1.109,-.831],[-.897,-.974],[-.565,-1.024],[-.304,-.889]]},
] as const;
function head(g:number,v:number):P{
  const row=groups[g].head,s=(row.length-1)*v,j=Math.min(Math.floor(s),row.length-2);
  const a=row[j],b=row[j+1];
  return [L(a[0],b[0],s-j),L(a[1],b[1],s-j),z-.149*sin(PI*v)];
}
function cup(g:number,j:number,u:number,v:number,k:number):P{
  const i=groups[g].first+j,n=groups[g].head.length-1,a=2*v-1;
  const tip=papilla(i,v,k),outlet=head(g,(j+v)/n);
  const q=mix(tip,outlet,u);
  const {nx,ny}=lobes[i];
  // The fornices turn around the papilla before tapering into the neck.
  const radius=(.086+.077*k)*sin(PI*Math.sqrt(u))*(1-E(u,.18,.929))-(.032-.059*k)*sin(PI*E(u,.231,1));
  const bend=sin(u*PI)*(.011+.067*k);
  q[0]+=-(radius*a)*ny+bend*nx;
  q[1]+=(radius*a)*nx+bend*ny;
  q[2]-=(.118+.092*k)*sin(u*PI)*sin(v*PI);
  return q;
}
// Endpoints of the three major calyces on a single pelvic perimeter.
// The joins are open edges shared by the reservoir and the inflow patches.
const ports:XY[][]=[
  [[.14,.814],[-.242,.815],[-.526,.466],[-.516,.087],[-.381,-.211],[.029,-.278]],
  [[.234,1.075],[-.54,1.069],[-.794,.611],[-.819,-.037],[-.711,-.546],[.087,-.643]],
];
function inlet(g:number,v:number,k:number){
  const a=ports[k][g*2],b=ports[k][g*2+1];
  return point(L(a[0],b[0],v),L(a[1],b[1],v),z-(.164+.165*k)*sin(PI*v));
}
function major(g:number,u:number,v:number,k:number):P{
  const a=head(g,v),b=inlet(g,v,k);
  const p=mix(a,b,u);
  const axis=inlet(g,1,k),origin=inlet(g,0,k);
  const pinch=(.213-.197*k)*(2*v-1)*sin(u*PI);
  p[0]-=(axis[0]-origin[0])*pinch;
  p[1]-=(axis[1]-origin[1])*pinch;
  p[2]-=(.034+.032*k)*sin(PI*u)*sin(PI*v);
  return p;
}
const outletX=1.59,outletY=-.493;
function ureter(u:number,v:number,k:number):P{
  const d=2.974*u;
  const r=.123+.052*(1-E(d,0,.185))-.085*k*E(d,0,.161)*(1-E(d,.274,.51));
  return [outletX+.17*E(d,.101,1.79)+.035*sin(d*3.64)*E(d,.5,1)+(2*v-1)*r,
    outletY-d,z-r*sin(PI*v)];
}

const dome=[0,1].map(k=>curve(inlet(0,0,k),point(.631+.194*k,.721+.326*k),
  point(1.19+.242*k,.439+.349*k),point(1.553+.299*k,.132+.222*k),
  point(1.712+.173*k,-.104)));
const lip=[0,1].map(k=>curve(inlet(2,1,k),point(.451,-.207-.362*k),
  point(.936,-.214-.198*k),point(1.246,-.314-.068*k)));
const banks=[0,1].map(k=>[
  new T.CubicBezierCurve3(new T.Vector3(...lip[k](1,k)),new T.Vector3(1.37,-.354-.024*k,z),
    new T.Vector3(outletX-.175,-.432,z),new T.Vector3(...ureter(0,0,0))),
  new T.CubicBezierCurve3(new T.Vector3(...dome[k](1,k)),new T.Vector3(1.795+.114*k,-.227-.036*k,z),
    new T.Vector3(outletX+.175,-.39,z),new T.Vector3(...ureter(0,1,0))),
]);
function funnel(u:number,v:number,k:number):P{
  const [a,b]=banks[k],p=a.getPoint(u).lerp(b.getPoint(u),v);
  return [p.x,p.y,z-L(.223+.071*k,.175,E(u,0,1))*sin(PI*v)];
}
const sinus=(k:number):P=>point(.394,.233,z-.248-.219*k);
const fan=(path:Line,u:number,v:number,k:number):P=>{
  const centre=sinus(k),border=path(u,k),p=mix(centre,border,v);
  p[2]=L(centre[2],border[2],v*v*(3-2*v));return p;
};
// Several patches meet at each open calyceal mouth. Filter their cut
// normals together in the section plane. This preserves every lumen vertex
// while avoiding specular spokes where many triangles share a single pole.
function blendLining(mesh:T.Mesh){
  const g=mesh.geometry;
  const stride=52;
  for(const k of [0,1]){
    const p=k?g.morphAttributes.position![0]:g.getAttribute('position');
    const normal=k?g.morphAttributes.normal![0]:g.getAttribute('normal');
    if(k===1){
      const attr=g.morphAttributes.color![0],rest=g.getAttribute('color');
      for(let i=0;i<p.count;i++){
        const weight=E(p.getX(i),1.22,1.39)*(1-E(p.getY(i),outletY,-.201));
        if(weight)attr.setXYZ(i,L(attr.getX(i),rest.getX(i),weight),L(attr.getY(i),rest.getY(i),weight),L(attr.getZ(i),rest.getZ(i),weight));
      }
    }
    const grid=Array.from({length:stride*stride},()=>new T.Vector3());
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();
    const xs=(x:number)=>20+6*x,ys=(y:number)=>20+6*y;
    const index=g.index!;
    for(let i=0;i<index.count;i+=3){
      a.fromBufferAttribute(p,index.getX(i));
      b.fromBufferAttribute(p,index.getX(i+1));
      c.fromBufferAttribute(p,index.getX(i+2));
      if(Math.min(a.z,b.z,c.z)>.167)continue;
      const x=xs((a.x+b.x+c.x)/3),y=ys((a.y+b.y+c.y)/3);
      n.crossVectors(b.sub(a),c.sub(a));
      if(n.z<0)n.negate();
      const ix=Math.floor(x),iy=Math.floor(y);
      for(let j=iy-1;j<=iy+2;j++)for(let l=ix-1;l<=ix+2;l++)
        grid[j*stride+l].addScaledVector(n,Math.exp(-.641*((l-x)**2+(j-y)**2)));
    }
    grid.forEach(v=>v.normalize());
    for(let i=0;i<p.count;i++){
      const w=1-E(p.getZ(i),.157,.203);
      if(!w)continue;
      const x=xs(p.getX(i)),y=ys(p.getY(i)),ix=Math.floor(x),iy=Math.floor(y);
      const index=iy*stride+ix;
      a.copy(grid[index]).lerp(grid[index+1],x-ix);
      b.copy(grid[index+stride]).lerp(grid[index+stride+1],x-ix);
      a.lerp(b,y-iy).normalize();
      n.fromBufferAttribute(normal,i);
      if(n.z<0)a.negate();
      n.lerp(a,w).normalize();
      normal.setXYZ(i,n.x,n.y,n.z);
    }
  }
}
function collectingSystem(root:T.Group){
  const cups=new Tissue(),pelvis=new Tissue(),neck=new Tissue(),serosa=new Tissue();
  const cover=(p:P)=>shift(p,-.036-.057*E(z-p[2],0,.132));
  function trim(t:Tissue,path:Line,r:number,steps:number){
    t.tube(0xc97654,path,r,steps,9);
    t.tube(0xffcb89,(u,k)=>shift(path(u,k),.806*r),.333*r,steps,6);
  }
  for(let g=0;g<3;g++){
    const n=groups[g].head.length-1;
    for(let j=0;j<n;j++){
      cups.surface(30,16,0xb87143,(u,v,k)=>cup(g,j,u,v,k),0xe0a452,.074);
      for(const side of [0,1])
        trim(cups,(u,k)=>cup(g,j,u,side,k),.038,30);
      for(let f=1;f<4;f++){
        cups.tube(f===2?0xd69051:0xcd854b,(u,k)=>shift(cup(g,j,u,f/4,k),.003),.007,20,5,0xe5ad60);
      }
    }
    pelvis.surface(31,n*16,0xc48045,(u,v,k)=>major(g,u,v,k),0xe5a758);
    for(const side of [0,1])trim(pelvis,(u,k)=>major(g,u,side,k),.039,31);
    const path:Line=(u,k)=>inlet(g,u,k);
    pelvis.surface(n*16,21,0xc48749,(u,v,k)=>fan(path,u,v,k),0xe9af60);
    if(g<2){
      const gap:Line=(u,k)=>{
        const p=mix(inlet(g,1,k),inlet(g+1,0,k),u);
        p[0]+=.079*sin(PI*u);return p;
      };
      trim(pelvis,gap,.043,17);
      pelvis.surface(17,21,0xc48749,(u,v,k)=>fan(gap,u,v,k),0xe9af60);
    }
  }
  for(const bank of [dome,lip]){
    const path:Line=(u,k)=>bank[k](u,k);
    pelvis.surface(58,21,0xc48749,(u,v,k)=>fan(path,u,v,k),0xe9af60);
    serosa.surface(58,21,0xbd7665,(u,v,k)=>cover(fan(path,u,v,k)));
    trim(pelvis,path,.047,58);
  }
  const seam=(u:number,v:number,k:number)=>fan(a=>funnel(0,a,k),u,v,k);
  pelvis.surface(24,21,0xc48749,seam,0xe9af60);
  serosa.surface(24,21,0xc17a66,(u,v,k)=>cover(seam(u,v,k)));
  pelvis.surface(24,24,0xc48749,funnel,0xe9af60);
  const outside=(u:number,v:number,k:number):P=>{
    const p=funnel(u,v,k),q=cover(p);
    const f=E(u,0,1);
    q[0]+=(2*v-1)*.047*f;
    q[2]=L(q[2],p[2]-.047*sin(PI*v),f);
    return q;
  };
  serosa.surface(24,24,0xbd7665,outside);
  for(const edge of [0,1]){
    // Carry both the mucosal lip and muscular cut faces into the UPJ.
    pelvis.tube(0xc97654,(u,k)=>funnel(u,edge,k),u=>L(.047,.018,E(u,0,1)),24,9);
    pelvis.tube(0xffcb89,(u,k)=>shift(funnel(u,edge,k),.037882*(1-E(u,0,1))),
      u=>L(.015651,.018,E(u,0,1)),24,6);
    serosa.surface(24,6,0xc46f58,(u,v,k)=>{
      const a=mix(funnel(u,edge,k),outside(u,edge,k),v);
      a[2]+=.011*E(u,0,1)*sin(PI*v);return a;
    });
  }
  // Only a short intrinsic segment changes calibre. The ureter distal to
  // the UPJ shares exactly the same coordinates in the two shape keys.
  neck.surface(84,24,0xc88449,ureter);
  const width=(u:number,k:number)=>.047+.024*E(u,0,.054)+.045*k*E(u,0,.072)*(1-E(u,.103,.17));
  neck.surface(84,24,0xbf7262,(u,v,k)=>{
    const p=ureter(u,v,k),w=width(u,k);
    p[0]+=(2*v-1)*w;
    p[2]-=w*sin(PI*v);
    return p;
  });
  for(const side of [0,1]){
    const muscle=(u:number,v:number,k:number):P=>{
      const p=ureter(u,side,k),w=width(u,k);
      return [p[0]+(2*side-1)*v*w,p[1],p[2]+.011*sin(PI*v)];
    };
    neck.surface(84,6,0xc46f58,muscle);
    for(const w of [0,.42,.87]){
      neck.tube(w===0?0xffc58a:0xe29170,(u,k)=>muscle(u,w,k),w===0?.018:u=>.014*E(u,0,.048),84,6);
    }
    // Longitudinal changes of the intrinsic wall blend continuously into
    // the normal muscular coat, with no occluding band across the lumen.
    for(let i=0;i<4;i++){
      const f=.18+.18*i;
      neck.tube(0xe48d67,(u,k)=>shift(muscle(.009+.163*u,f+.058*sin(i+u*8),k),.007),
        (u,k)=>(.005+.009*k)*sin(PI*u),21,6,i%2?0xab5750:0xca7761);
    }

  }
  // The rim profiles meet the calyces without a transverse cap.
  const blunt=cups.mount(root,'Minor calyces and fornices',1,.375);
  blendLining(root.children[root.children.length-1] as T.Mesh);
  const distend=pelvis.mount(root,'Major calyces and renal pelvis',1,.328);
  blendLining(root.children[root.children.length-1] as T.Mesh);
  const external=serosa.mount(root,'Posterior wall of the renal pelvis');
  blendLining(root.children[root.children.length-1] as T.Mesh);
  // The last section is an open half-tube. Expose the cut wall thickness
  // at its distal edge without closing off the lumen.
  neck.surface(24,4,0xda8c70,(u,v,k)=>{
    const a=ureter(1,u,k),w=width(1,k)*v;
    return [a[0]+w*(2*u-1),a[1],a[2]-w*sin(PI*u)];
  });
  const narrow=neck.mount(root,'Ureteropelvic junction and ureter',1,.411);
  // Both patches use the same cross section at the dependent pelvic outlet.
  // Give the lip and the ureter a common tangent and mucosal pigment there.
  const colour=new T.Color(0xc98e50),n=new T.Vector3(),target=new T.Vector3();
  for(const mesh of [root.children[root.children.length-3],root.children[root.children.length-1]]){
    const geometry=(mesh as T.Mesh).geometry;
    for(const k of [0,1]){
      const position=k?geometry.morphAttributes.position![0]:geometry.getAttribute('position');
      const normal=k?geometry.morphAttributes.normal![0]:geometry.getAttribute('normal');
      const pigment=k?geometry.morphAttributes.color![0]:geometry.getAttribute('color');
      for(let i=0;i<position.count;i++){
        const dx=position.getX(i)-outletX,dy=position.getY(i)-outletY;
        if(Math.abs(dx)>.224||Math.abs(dy)>.139||position.getZ(i)>z-.006)continue;
        const blend=1-E(Math.abs(dy),0,dy<0?.086:.139);
        n.fromBufferAttribute(normal,i);
        target.set(-PI*.5*sin(PI*dx/.35),0,1).normalize();
        if(n.z<0)target.negate();
        n.lerp(target,blend).normalize();
        normal.setXYZ(i,n.x,n.y,n.z);
        pigment.setXYZ(i,L(pigment.getX(i),colour.r,blend),L(pigment.getY(i),colour.g,blend),L(pigment.getZ(i),colour.b,blend));
      }
    }
  }
  return (n:number,p:number,d:number)=>{narrow(n);distend(p);blunt(d);external(p);};
}

function hilarVessels(root:T.Group){
  const vessels=new Tissue();
  // The cut hilar stumps lie above the UPJ. In this case there is no
  // crossing vessel responsible for obstruction. Vein anterior to artery.
  for(const vein of [false,true]){
    const c=vein?0x865b68:0xb1383d,inner=vein?0x482f46:0x681e25;
    const depth=vein?-.653:-.811;
    const axis=curve([-.368,.746,depth],[.025,.881,depth],
      vein?[.71,1.18,-.391]:[.527,1.332,-.552],
      vein?[1.019,1.17,.298]:[.989,1.378,.029],
      vein?[1.397,1.158,.432]:[1.431,1.408,.149],
      vein?[1.949,1.096,.521]:[1.944,1.551,.284]);
    const r=vein?.114:.102;
    vessels.tube(c,axis,u=>r*(.696+.304*E(u,.32,.79)),60,15);
    vessels.tube(inner,axis,u=>r*.691*(.696+.304*E(u,.32,.79)),60,15);
    const end=axis(1,0),dir=new T.Vector3(...end).sub(new T.Vector3(...axis(.999,0))).normalize();
    const a=new T.Vector3(-dir.y,dir.x,0).normalize(),b=dir.clone().cross(a);
    vessels.surface(15,4,vein?0xbc8580:0xeb8970,(u,v)=>{
      const p=new T.Vector3(...end),w=r*L(.691,1,v);
      return p.addScaledVector(a,cos(tau*u)*w).addScaledVector(b,sin(tau*u)*w).toArray();
    });
    vessels.tube(c,u=>[-.368,.951-.326*u*7,depth],.055,28,8);
  }
  vessels.mount(root,'Cut renal artery and vein');
}

function drainage(root:T.Group){
  const inflow=cells(root,'Antegrade flow from the papillae',24,0xffda75,8);
  const exit=cells(root,'Urine draining through the UPJ',12,0xffdf84,9);
  // Integral of smoothstep. A declining velocity must never reverse the
  // tracers, even while the diameter and reservoir are changing.
  const delay=(t:number)=>{
    const u=Math.max(0,Math.min(1,(t-.027)/.22));
    return .22*(u**3-.5*u**4)+Math.max(0,t-.247);
  };
  return (t:number,n:number,p:number,d:number)=>{
    let slot=0;
    for(let g=0;g<3;g++){
      const count=groups[g].head.length-1;
      for(let j=0;j<count;j++)for(let i=0;i<3;i++){
        const phase=fract(i/3+rand(36*g+j)+1.58*t-.897*delay(t));
        const via=(k:number)=>{
          if(phase<.38)return cup(g,j,phase/.38,.5,k);
          if(phase<.726){
            const u=(phase-.38)/.346;
            return major(g,u,L((j+.5)/count,.5,u),k);
          }
          return fan(u=>inlet(g,u,k),.5,(1-phase)/.274,k);
        };
        const a=mix(via(0),via(1),phase<.38?d:p);
        const r=.042*E(Math.min(phase,1-phase),0,.069);
        inflow(slot++,shift(a,.026),r,r,r*.78);
      }
    }
    for(let i=0;i<12;i++){
      const phase=fract(i/12+2.037*t-1.632*delay(t));
      const pos=(k:number)=>phase<.208?fan(v=>funnel(0,v,k),.5,phase/.208,k):
        phase<.292?funnel((phase-.208)/.084,.5,k):ureter((phase-.292)/.708,.5,k);
      const a=mix(pos(0),pos(1),phase<.292?p:n);
      const active=i%4===0?1:1-n;
      const small=E(Math.abs(phase-.345),.024,.104);
      const r=.047*active*E(Math.min(phase,1-phase),0,.049)*L(1,.367+.633*small,n);
      exit(i,shift(a,.022),r,phase>.292?2.15*r:r,r);
    }
  };
}

function build(root:T.Group){
  const thin=parenchyma(root),system=collectingSystem(root),flow=drainage(root);
  hilarVessels(root);
  const pose=(t:number)=>{
    const narrowing=E(t,.027,.247),pelvis=E(t,.222,.542);
    const cups=.584*E(t,.422,.762)+.416*E(t,.731,1);
    thin(cups);system(narrowing,pelvis,cups);flow(t,narrowing,pelvis,cups);
  };
  pose(0);
  return pose;
}

export const mechanism:Mechanism={
  title:['Üreteropelvik bileşke darlığı · Sağ böbrek','Ureteropelvic junction obstruction · Right kidney'],
  kind:'change',eye:[.119,.058,1],center:[-.284,-.147,0],size:[4.934,6.825],
  note:['İlk kare olağan anatomiyi gösterir. Olguda darlık doğuştan vardır. Kalikslerin dallanması kişiden kişiye değişir. Akış izleri, doku oranları ve süre temsilîdir.',
    'The first view is a reference. The narrowing in this example is present from birth. Calyceal branching is one anatomical variant. Tracers, tissue proportions and timing are illustrative.'],
  sources:[
    ['Children’s Hospital of Philadelphia · UPJ obstruction','https://www.chop.edu/conditions-diseases/ureteropelvic-junction-upj-obstruction'],
    ['NCBI Bookshelf · Ureteropelvic junction obstruction','https://www.ncbi.nlm.nih.gov/books/NBK560740/'],
    ['Frontiers in Pediatrics · Imaging of UPJ-type hydronephrosis','https://pmc.ncbi.nlm.nih.gov/articles/PMC7526330/'],
    ['NCBI Bookshelf · Kidney anatomy','https://www.ncbi.nlm.nih.gov/books/NBK482385/'],
  ],
  steps:[
    {at:0,title:['Olağan drenaj','Normal drainage'],point:[-1.5056325,0.7476917,0.2336851],
      text:['İdrar papillalardan küçük kalikslere, oradan büyük kaliksler ve böbrek pelvisi üzerinden üretere akar.',
        'Urine flows from the papillae into minor calyces, then through major calyces and the renal pelvis into the ureter.']},
    {at:.25,title:['Doğuştan dar bileşke','Congenital junctional narrowing'],point:[1.6555574,-0.7162157,0.2352806],
      text:['Sağ böbrek pelvisinin üretere açıldığı kısa bölüm doğuştan dardır. Bu örnekte sorun duvarın kendi yapısından kaynaklanır. İdrar geçişi yavaşlar.',
        'A short segment where the right renal pelvis meets the ureter is narrow from birth. An intrinsic abnormality of the wall slows drainage.']},
    {at:.5,title:['Böbrek pelvisi genişler','The renal pelvis expands'],point:[0.896812,0.4952697,-0.0251426],
      text:['Pelvis üretere yeterince hızlı boşalamayınca idrar birikir. Darlığın altındaki üreter normal çapını korur.',
        'Urine collects as the pelvis drains too slowly. The ureter below the narrowing retains its usual calibre.']},
    {at:.75,title:['Kaliksler yuvarlaklaşır','The calyces become rounded'],point:[-0.2670954,2.1031048,0.0683584],
      text:['Genişleme kalikslere uzanır ve papillalar yassılaşır. Bu örnekte hidronefroza çıkıştaki darlık neden olur. İdrar mesaneden geri kaçmaz.',
        'Dilatation extends into the calyces and the papillae flatten. Here the narrowing impedes drainage without reflux from the bladder.']},
    {at:1,title:['Parankim incelebilir','The parenchyma may thin'],point:[-2.3713602,0.9182614,0.0909903],
      text:['Ağır ve uzun süren tıkanıklıkta genişleyen kalikslerin üzerindeki böbrek dokusu incelebilir. Her olgu bu aşamaya ilerlemez.',
        'Severe, persistent obstruction may thin the kidney tissue overlying the dilated calyces. Not every case progresses this far.']},
  ],
  build,
};
