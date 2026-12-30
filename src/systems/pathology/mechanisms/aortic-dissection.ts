import { BufferGeometry, Float32BufferAttribute, Mesh, type MeshStandardMaterial } from 'three';
import type { Mechanism } from './types.ts';
import { type P, type Studio, studio, pi, sin, cos, exp, ease, mix, hash, lerp } from './shared/g01/tissue.ts';

// Left lateral longitudinal section. Distance d follows blood from the ascending
// segment to the arch, then increases caudally on the descending segment.
// d=0 is the distal tangent of the arch. X in a section points to its convex side.
const arc=2.065, turn=-pi*arc, start=turn-1.87, end=5.21;
const entry=.368, branchLevel=3.395, media=.115, outer=.267;
const bell=(x:number)=>exp(-x*x);
const radius=(d:number)=>.93-.103*ease(d,turn-1,1.5)-.041*ease(d,1.5,end)+.014*sin(.97*d);
type Frame={x:number;y:number;z:number;nx:number;ny:number;r:number};
function section(d:number):Frame{
  const r=radius(d);
  if(d<turn) {
    const u=d-turn,k=-.115*u,w=1/Math.hypot(1,k);
    return {x:-.23-arc+.0575*u*u,y:1.12+u,z:-.322+.039*u+.074*u*u,nx:-w,ny:-k*w,r};
  }
  if(d<0){
    // HRAF0729 in left lateral projection has a low, anteriorly biased
    // crown. Its origins turn from deeper to more superficial positions.
    const a=(d-turn)/arc,c=cos(a),s=sin(a);
    const dx=(arc-.472*c)*s,dy=1.735*c+.087*cos(2*a),w=1/Math.hypot(dx,dy);
    return {x:-.23-arc*c-.236*s*s,y:1.12+1.735*s+.087*s*c,
      z:.14-.231*(1+c)+.214*s*s+.07*s,nx:-dy*w,ny:dx*w,r};
  }
  const k=.081*1.184*sin(1.184*d)-.022*d,w=1/Math.hypot(1,k);
  return {x:arc-.23+.081*(1-cos(1.184*d))-.011*d*d,y:1.12-d,z:.14-.041*d,nx:w,ny:k*w,r};
}
const surface=(f:Frame,x:number,z:number):P=>[f.x+f.nx*x,f.y+f.ny*x,f.z+z];
const wall=(d:number,a:number,h:number):P=>{
  const f=section(d),r=f.r+h;
  return surface(f,r*cos(a),-r*sin(a));
};
type Branch={d:number;r:number;tip:number;length:number;lean:number;bend:number;depth:number;name:string};
// Separate ostial and shaft radii. Projected calibre, relative spacing and
// depth follow HRAF0738/37, 0733/34, 0735/36; lengths are cropped for display.
const branches:Branch[]=[
  {d:-4.413,r:.285,tip:.201,length:1.156,lean:.272,bend:.063,depth:-.79,name:'Brachiocephalic trunk'},
  {d:-3.804,r:.198,tip:.151,length:1.387,lean:.044,bend:.051,depth:.185,name:'Left common carotid'},
  {d:-2.951,r:.349,tip:.226,length:1.257,lean:-.479,bend:.081,depth:.308,name:'Left subclavian'},
  {d:branchLevel,r:.142,tip:.125,length:1.414,lean:.286,bend:-.033,depth:-.15,name:'Posterior intercostal'},
];
const layers:[number,number,string][]=[
  [0,.032,'#f7d0a0'],[.032,.052,'#ce805d'],[.052,media,'#bc6051'],
  [media,.195,'#b04e43'],[.195,.213,'#e0a172'],[.213,outer,'#d18a70'],
];
const intima='#a4483d',coat='#b96d55';
const caliber=(b:Branch,h:number)=>b.r+h*(b.d<0?.248:.174);
function aperture(b:Branch,v:number,h:number){
  const f=section(b.d),left=wall(b.d-.001,0,h),right=wall(b.d+.001,0,h);
  const k=((right[0]-left[0])*f.ny-(right[1]-left[1])*f.nx)/.002;
  const d=b.d-caliber(b,h)*cos(pi*v)/k;
  const angle=Math.asin(caliber(b,h)*sin(pi*v)/(radius(d)+h));
  return {d,angle};
}
// The inner and outer ostial rims are also the first rings of the branch.
// Thus the parent wall has actual openings rather than tubes on a closed wall.
function branch(b:Branch,u:number,v:number,h:number):P{
  const {d,angle}=aperture(b,v,h),a=wall(d,angle,h),f=section(b.d);
  const cv=cos(pi*v),sv=sin(pi*v),rb=caliber(b,h);
  const narrow=(b.r-b.tip)*(1-exp(-6.2*u))+.012*sin(2*pi*u);
  // All wall layers turn at a common physical station. Using u directly
  // would make the back wall shortcut the bend in the deeper first branch.
  const r=rb-narrow,run=u*(.48+.52*ease(u,0,.54))*(outer-h+b.length);
  const w=Math.max(0,(run+h-outer)/b.length),bend=ease(w,0,.34);
  const along=b.lean*w*(.64+.36*w)+b.bend*sin(pi*w);
  const depth=b.depth*w*(.58+.42*w),a0=f.r+h;
  const x=f.nx*(a0+run)+f.ny*(along-r*cv),y=f.ny*(a0+run)-f.nx*(along-r*cv);
  return [
    mix(a[0]+f.nx*run+f.ny*(along+narrow*cv),f.x+x,bend),
    mix(a[1]+f.ny*run-f.nx*(along+narrow*cv),f.y+y,bend),
    mix(a[2]+narrow*sv,f.z-r*sv,bend)+depth,
  ];
}
function vessel(s:Studio){
  const begin=(i:number,h:number)=>i?aperture(branches[i-1],1,h).d:start;
  const finish=(i:number,h:number)=>i===branches.length?end:aperture(branches[i],0,h).d;
  for(let i=0;i<=branches.length;i++){
    const n=[46,9,9,68,20][i];
    for(const h of [0,outer]){
      const x=begin(i,h),y=finish(i,h);
      s.sheet('Aortic convexity',h?coat:intima,n,28,(u,v)=>wall(mix(x,y,u),v*pi/2,h),false,.076);
    }
    for(const [lo,hi,color] of layers)s.sheet('Convex wall in section',color,n,5,(u,v)=>{
      const h=mix(lo,hi,v);
      return wall(mix(begin(i,h),finish(i,h),u),0,h);
    },false,.109);
  }
  for(const b of branches){
    for(const h of [0,outer]){
      s.sheet('Aortic convexity',h?coat:intima,26,28,(u,v)=>{
        const a=aperture(b,u,h);
        return wall(a.d,mix(a.angle,pi/2,v),h);
      },false,.076);
      s.sheet(b.name,h?coat:intima,16,26,(u,v)=>branch(b,u,v,h),false,.069);
    }
    for(const side of [0,1])for(const [lo,hi,color] of layers)s.sheet('Branch section',color,16,3,
      (u,v)=>branch(b,u,side,mix(lo,hi,v)),false,.092);
    s.sheet('Branch cut edge','#eab28a',26,6,(u,v)=>branch(b,1,u,v*outer),false);
  }
  // The adventitial surface, outer media and ends do not move with the flap.
  s.sheet('Intact adventitia',coat,168,28,(u,v)=>wall(mix(start,end,u),pi*(1-.5*v),outer),false,.083);
  s.sheet('Exposed media','#813037',88,28,(u,v)=>wall(mix(entry,end,u),pi*(1-.5*v),media),false,.13);
  s.sheet('Proximal intima',intima,94,28,(u,v)=>wall(mix(start,entry,u),pi*(1-.5*v),0),false,.079);
  for(const [lo,hi,color] of layers){
    const b=lo<media?entry:end;
    s.sheet('Concave wall in section',color,lo<media?107:164,5,(u,v)=>wall(mix(start,b,u),pi,mix(lo,hi,v)),false,.101);
  }
  for(const d of [start,end])s.sheet('Transverse cut edge','#df906d',66,12,
    (u,v)=>wall(d,pi*u,v*outer),false,.083);
  s.sheet('Proximal lip','#f2bb8c',28,7,(u,v)=>wall(entry,pi*(1-.5*u),media*v),false,.096);

  // Fine adventitial vessels follow the back of the same curved host.
  for(const side of [-1,1]){
    const angle=(d:number)=>pi/2+side*(.45+.092*sin(d*1.68)+.038*sin(4*d));
    const trunk=(d:number)=>wall(d,angle(d),outer+.005);
    s.tube('Vasa vasorum','#994439',.017,Array.from({length:78},(_,i)=>trunk(mix(start,end,i/77))),126);
    for(let i=0;i<8;i++){
      const d=start+1.5*i,dir=i%2?1:-1;
      s.tube('Vasa vasorum','#ab5540',.011,Array.from({length:11},(_,j)=>{
        const k=d+j*.103;
        return wall(k,angle(k)+dir*.29*sin(j*.138),outer+.005);
      }),14);
    }
  }
}

// Times sample one possible antegrade dissection. Distension of the false
// lumen is independent of distal extension, so a mobile flap can be seen
// before it compromises flow. Wall coordinates are never globally scaled.
const state=(t:number)=>({
  tear:ease(t,.074,.268),entryFlow:ease(t,.242,.429),
  tracking:ease(t,.284,.588),propagation:ease(t,.459,.744),
  compression:ease(t,.733,.982),phase:t*26,
});
type State=ReturnType<typeof state>;
function lift(d:number,q:State) {
  const front=.047+.646*q.tear+1.668*q.tracking+2.241*q.propagation;
  const distal=1-ease(d-entry,front*.659,front);
  const local=bell((d-branchLevel)/1.26);
  const flutter=.051*sin(q.phase-2.81*d)*q.entryFlow;
  const width=.43*q.tear+.258*q.entryFlow+.315*q.propagation+.781*q.compression*local+flutter;
  return radius(d)*width*distal;
}
const retract=(v:number)=>.155*cos(v*pi/2)**2*(1+.071*sin(37*v)+.055*cos(19*v));
const loss=(z:number,r:number)=>Math.max(0,1-(z/r)**2);

// In a transverse plane z is depth from the longitudinal cut. Translate
// every point of the inner media by the same amount at a given depth.
// This maintains layer ordering even when the flap crosses the old axis.
function flap(s:Studio,q:State){
  const n=88,k=24;
  const lines=Array.from({length:n+1},(_,i)=>{
    const d=mix(entry,end,i/n);
    return {d,f:section(d),recoil:1-ease(d,entry,entry+.68),shift:0};
  });
  const samples=Array.from({length:k+1},(_,i)=>({
    ca:cos(pi*i/(2*k)),sa:sin(pi*i/(2*k)),back:retract(i/k),
  }));
  const prepare=()=>{for(const l of lines)l.shift=lift(l.d,q);};
  prepare();s.drive(prepare);
  function sheet(u:number,v:number,h:number):P{
    const a=lines[Math.round(u*n)],b=samples[Math.round(v*k)];
    const d=a.d+b.back*q.tear*a.recoil,f=a.recoil?section(d):a.f;
    const r=f.r+h,z=-r*b.sa;
    const move=(a.recoil?lift(d,q):a.shift)*loss(z,f.r);
    return surface(f,-r*b.ca+move,z);
  }
  for(const h of [0,media])s.sheet(h?'Split medial surface':'Intimal flap',h?'#a25147':intima,
    n,k,(u,v)=>sheet(u,v,h),true,.056);
  for(const [lo,hi,color] of layers.slice(0,3))s.sheet('Flap in section',color,n,4,(u,v)=>{
    const p=sheet(u,0,mix(lo,hi,v));p[2]+=.007*sin(pi*v);return p;
  },true,.081);
  s.sheet('Torn intimal edge','#ffe1b3',k,7,(u,v)=>sheet(0,u,media*v),true,.126);
  // Swept fibres need continuous tangents between indexed surface samples.
  function edge(u:number,v:number,h:number):P{
    const d0=mix(entry,end,u),d=d0+retract(v)*q.tear*(1-ease(d0,entry,entry+.68));
    const f=section(d),a=v*pi/2,r=f.r+h,z=-r*sin(a);
    return surface(f,-r*cos(a)+lift(d,q)*loss(z,f.r),z);
  }
  s.sweep('Torn free edge','#efb780',u=>.022*q.tear*(1-u),u=>edge(0,u,0),k,[0,1,0]);
  for(let i=0;i<3;i++)s.sweep('Exposed elastic lamella','#efb68e',u=>.009*q.tear*(1-u),u=>{
    const p=sheet(0,(1+3*i)/k,.025+.017*i);
    return [p[0]-.043*u,p[1]+.106*u*q.tear,p[2]+.014*sin(u*pi+i)];
  },9,[0,0,1]);
  // A low blood meniscus is recessed behind the edges, leaving the rent open.
  s.sheet('Blood in the media','#6b2534',n,9,(u,v)=>{
    const l=lines[Math.round(u*n)],d=l.d+retract(0)*q.tear*l.recoil;
    const f=l.recoil?section(d):l.f,h=l.recoil?lift(d,q):l.shift;
    const z=-.017-.066*sin(pi*v)*Math.min(1,h/.172);
    const r=Math.sqrt((f.r+media)**2-z*z);
    return surface(f,-r+h*loss(z,f.r)*v,z);
  },true,.098);
  // The long exposed inner face is textured with fibres of the split media.
  for(let j=0;j<3;j++){
    s.sweep('Medial fibres','#dc8865',u=>.009*ease(lift(mix(entry,end,u),q),.08,.32)*sin(pi*u),
      u=>edge(u,0,.074+.016*j),n);
  }
}

const level=branchLevel-.321,scale=1.426,cx=-1.714,cy=-2.589;
const ring=(x:number,y:number,z:number):P=>[cx+scale*x,cy+scale*y,z];
function transverse(s:Studio,q:State){
  const r=radius(level);
  let movement=lift(level,q);
  s.drive(()=>{movement=lift(level,q);});
  function arcPoint(inner:boolean,u:number,h:number,z:number):P{
    const a=pi*(u-.5),y=(r+h)*sin(a);
    const dx=inner&&h<=media?movement*loss(y,r):0;
    return ring((inner?-1:1)*(r+h)*cos(a)+dx,y,z);
  }
  // Outer media and adventitia remain a continuous circular cuff.
  for(const [lo,hi,color] of layers){
    if(lo>=media){
      s.sheet('Unbroken outer wall',color,118,6,(u,v)=>{
        const a=2*pi*u,k=r+mix(lo,hi,v);
        return ring(k*cos(a),k*sin(a),.032+.009*sin(pi*v));
      },false,.096);
    }else for(const inner of [false,true])s.sheet(inner?'Transverse flap':'True lumen lining',color,64,5,
      (u,v)=>arcPoint(inner,u,mix(lo,hi,v),.032+.009*sin(pi*v)),inner,.069);
  }
  for(const h of [outer,media])s.sheet('Transverse section rim',h===outer?coat:'#913c35',118,8,(u,v)=>{
    const a=u*2*pi;
    return ring((r+h)*cos(a),(r+h)*sin(a),.032-.547*v);
  },false,.058);
  for(const inner of [false,true])for(const h of [0,media])s.sheet('Intimal thickness',h?'#9c4937':'#9c3732',64,9,
    (u,v)=>arcPoint(inner,u,h,.032-.545*v),inner,.05);

  const column=(y:number,secondary:boolean)=>{
    const dx=movement*loss(y,r);
    const half=Math.sqrt(Math.max(0,r*r-y*y));
    const adventitia=Math.sqrt(Math.max(0,(r+media)**2-y*y));
    return secondary?[-adventitia,-adventitia+dx]:[-half+dx,half];
  };
  for(const secondary of [true,false]){
    s.sheet(secondary?'False lumen':'True lumen',secondary?'#642338':'#a03735',62,14,(u,v)=>{
      const y=r*sin(pi*(u-.5)),[a,b]=column(y,secondary);
      return ring(mix(a,b,v),y,-.39+.014*sin(8*u+4*v));
    },true,.064);
    s.cells(secondary?'False lumen blood':'True lumen blood',secondary?'#ba5152':'#ef9070',
      secondary?69:113,(o,i,t)=>{
        const y=(2*hash(i+74)-1)*r*.888,[a,b]=column(y,secondary);
        const f=(hash(i+301)+t*(secondary?.95:1.87))%1;
        const k=Math.min(1,8*f,8*(1-f))*ease(b-a,.081,.34);
        const x=mix(a,b,.136+.728*hash(i+17));
        o.position.set(...ring(x,y,-.37+f*.317));
        const size=(.039+.032*hash(i+333))*k;
        o.scale.set(size,size*.537,size);o.rotation.set(i*2.6+f,i*.35,i);
      },true);
  }
}


// The arch, adventitia and all ostia are immobile. Bake their material colours
// into linear vertex colours once, retaining the seams between wall layers.
function combineWalls(s:Studio,startAt:number){
  const groups=new Map<string,Mesh<BufferGeometry,MeshStandardMaterial>[]>();
  for(const m of s.root.children.slice(startAt))if(m instanceof Mesh){
    const list=groups.get(m.name)??[];
    list.push(m);groups.set(m.name,list);
  }
  for(const list of groups.values()){
    if(list.length<2)continue;
    const g=new BufferGeometry(),index:number[]=[];
    const count=list.reduce((n,m)=>n+m.geometry.attributes.position.count,0);
    const p=new Float32Array(3*count),n=new Float32Array(p.length),c=new Float32Array(p.length);
    let offset=0;
    for(const m of list){
      const attrs=m.geometry.attributes,rgb=m.material.color.toArray();
      p.set(attrs.position.array,3*offset);n.set(attrs.normal.array,3*offset);
      for(let j=0;j<3*attrs.position.count;j++)c[3*offset+j]=rgb[j%3]*(attrs.color?.array[j]??1);
      for(const j of m.geometry.index!.array)index.push(j+offset);
      offset+=attrs.position.count;
    }
    for(const [key,arr] of [['position',p],['normal',n],['color',c]] as const)
      g.setAttribute(key,new Float32BufferAttribute(arr,3));
    g.setIndex(index);
    const first=list[0];
    first.geometry=g;first.material.vertexColors=true;first.material.color.set(0xffffff);
    for(const m of list.slice(1))s.root.remove(m);
  }
}

function circulation(s:Studio,q:State){
  // Progress is always measured along the vessel, even as the flow corridor
  // shifts sideways. The two open ends of the specimen fade the tracers.
  const count=83;
  s.cells('Antegrade aortic flow','#f49a78',count,(o,i,t)=>{
    const u=((i+.33*sin(i*6.831))/count+t*.826)%1,d=mix(start,end,u),f=section(d);
    const dx=d>entry-.54?lift(d,q)*ease(d,entry-.54,entry+.14):0;
    const space=2*f.r-dx;
    const x=dx*.5+space*(.163*sin(i*45)+.067*cos(2.7*d+i));
    const k=Math.min(.075+.019*hash(i+77),.193*space)*Math.min(1,u*41,(1-u)*41);
    o.position.set(...surface(f,x,-.073+.066*sin(i*25.7)));
    o.scale.set(1.26*k,.72*k,k);o.rotation.set(.52*cos(i+16*t),0,Math.atan2(-f.nx,f.ny));
  },true);
  for(const b of branches){
    const distal=b.d>0;
    const sample=Array.from({length:65},(_,i)=>lerp(branch(b,i/64,0,0),branch(b,i/64,1,0),.5));
    s.stream(b.name+' flow','#ffc398',u=>{
      if(u<.33){
        const v=u/.33,d=b.d-.41*(1-v)**2,f=section(d);
        const x=mix(distal?lift(d,q)*.5:0,f.r,v);
        return lerp(surface(f,x,-.012*(1-v)),sample[0],v**6);
      }
      const p=64*(u-.33)/.67,i=Math.min(63,Math.floor(p));
      return lerp(sample[i],sample[i+1],p-i);
    },distal?10:11,distal?.051:.06,()=>distal?1-.67*q.compression:1,
    t=>distal?2.1*t-1.63*Math.max(0,t-.751):2.24*t);
  }
  const secondary=27;
  s.cells('Entry jet and false lumen flow','#f17d60',secondary,(o,i,t)=>{
    const u=(i/secondary+1.333*t)%1,d=mix(entry-.51,end-.19,u),f=section(d);
    const width=lift(d,q),enter=ease(d,entry-.51,entry+.062);
    const x=mix(-.116,-f.r-media+width*(.5+.189*sin(i+3*d)),enter);
    const k=.064*q.entryFlow*ease(width,.086,.334)*ease(u,0,.061);
    o.position.set(...surface(f,x,-.011));
    o.scale.set(1.39*k,.76*k,k);
    o.rotation.set(.73*sin(15*t+i),0,-pi/2-.86*sin(pi*enter));
  },true);
}

export const mechanism:Mechanism={
  title:['Stanford B aort diseksiyonu','Stanford type B aortic dissection'],
  kind:'change',
  eye:[.038,.071,1],center:[.37,.52,-.14],size:[8.35,9.79],
  note:[
    'Akut aort diseksiyonu acildir. Bu örnekte dış duvar sağlam kalır. Sol alttaki kesit, interkostal dalın hemen üstünü büyütür. Yalnızca seçili dallar gösterilir. Süre, doku oranları ve akış izleri temsilîdir.',
    'Acute aortic dissection is an emergency. The outer wall stays intact in this example. The enlarged section at lower left is just above the intercostal branch. Only selected branches are shown. Timing, tissue proportions and flow tracers are illustrative.',
  ],
  sources:[
    ['MSD Manual Professional · Aortic Dissection','https://www.msdmanuals.com/professional/cardiovascular-disorders/diseases-of-the-aorta-and-its-branches/aortic-dissection'],
    ['ACC · 2022 ACC/AHA Aortic Disease Guideline, Part 2','https://www.acc.org/latest-in-cardiology/ten-points-to-remember/2022/11/01/12/21/2022-guideline-on-aortic-disease-2-gl-ad'],
    ['Annals of Cardiothoracic Surgery · Open fenestration for complicated acute aortic B dissection','https://www.annalscts.com/article/view/4169/html'],
    ['European Journal of Cardio-Thoracic Surgery · Primary entry tear in type B dissection','https://pubmed.ncbi.nlm.nih.gov/22345286/'],
    ['Anatomy of the aortic segmental arteries','https://pmc.ncbi.nlm.nih.gov/articles/PMC11649645/'],
  ],
  steps:[
    {at:0,title:['Sağlam aort duvarı','Intact aortic wall'],text:[
      'Kan aort kavsinden geçer ve son dal olan sol subklavyen arterin çıkışını aşıp tek lümen içinde aşağı akar.',
      'Blood passes the left subclavian artery, the last branch of this arch, and descends through a single lumen.',
    ],point:[.284684,3.961883,.246945]},
    {at:.25,title:['İntimada giriş yırtığı','Intimal entry tear'],text:[
      'Sol subklavyen arter çıkışının ilerisinde, inen torasik aortanın iç tabakası yırtılır. Çıkan aorta bu tip B örneğinde korunur.',
      'The lining of the descending thoracic aorta tears beyond the left subclavian origin. The ascending aorta is spared in this type B example.',
    ],point:[1.343905,.576578,.114411]},
    {at:.5,title:['Kan media tabakasına girer','Blood enters the media'],text:[
      'Kan yırtıktan girer ve media tabakasını lifleri boyunca ayırır. Koyu renkli yalancı lümen, damar duvarı içinde aşağı doğru uzar.',
      'Blood enters the tear and separates the layers of the media. The darker false lumen extends downwards within the wall.',
    ],point:[1.253044,-.109901,.009357]},
    {at:.75,title:['İki lümen arasında flep','A flap between two lumens'],text:[
      'İntima ve medianın bir bölümü hareketli bir flep oluşturur. Enine kesitte flebin solunda yalancı lümen, sağında gerçek lümen izlenir.',
      'The intima and part of the media form a mobile flap. In cross section the false lumen lies to its left and the true lumen to its right.',
    ],point:[-1.798149,-2.589279,.035075]},
    {at:1,title:['Gerçek lümene bası','True lumen compression'],text:[
      'Yalancı lümendeki basınç flebi karşı duvara iter. Gerçek lümen daralınca ağzı açık kalan arka interkostal artere bile daha az kan ulaşabilir.',
      'Pressure in the false lumen pushes the flap towards the opposite wall. Less blood may reach the posterior intercostal artery through the narrowed true lumen even though its opening remains patent.',
    ],point:[2.434375,-2.29986,.007333]},
  ],
  build(root){
    const s=studio(root),q=state(0);
    s.drive(t=>Object.assign(q,state(t)));
    const startAt=root.children.length;
    vessel(s);combineWalls(s,startAt);
    flap(s,q);transverse(s,q);circulation(s,q);
    s.pose(0);
    return s.pose;
  },
};
