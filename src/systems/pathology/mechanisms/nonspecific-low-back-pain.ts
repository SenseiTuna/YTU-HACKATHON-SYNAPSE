import type { Mechanism } from './types.ts';
import {
  BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, Mesh,
  MeshStandardMaterial, Vector3,
} from 'three';

type Point = [number,number,number];
type Frame = { a:number; c:number; s:number; y:number; z:number };
type Update = (frames:Frame[], drive:number)=>void;
const clamp = (t:number)=>Math.min(1,Math.max(0,t));
const ramp = (t:number,from:number,to:number)=>{
  const u=clamp((t-from)/(to-from));
  return u*u*(3-2*u);
};
const mix = (a:number,b:number,u:number)=>a+(b-a)*u;

// HRA female v1.10 has six lumbar levels. Keep the numbering and contacts
// of this specimen. Work in mm within the rig and return metres to Three.
const bones=['HRAF0825','HRAF0850','HRAF0851','HRAF0852','HRAF0853','HRAF0854','HRAF0855'];
const discs=['HRAF0903','HRAF0902','HRAF0901','HRAF0900','HRAF0899','HRAF0898'];
// Disc centre (Y,Z), local endplate slope dY/dZ and half thickness.
const joints=[
  [920,-103,-.56,6.2],[953.3,-99,-.17,4.9],[987.2,-99,-.03,4.5],
  [1020.7,-103,.05,4.6],[1054.8,-110,.13,4.8],[1087.9,-116,.09,3.7],
];
const shares=[.135,.185,.20,.20,.16,.12];
const eye:Point=[.91,.095,-.56];
const across=new Vector3(eye[2],0,-eye[0]).normalize();
function offset(guarded:boolean):Point {
  const h=guarded ? .118 : -.056;
  return [across.x*h,-.986,.131+across.z*h];
}

function frameList():Frame[] {
  return bones.map(()=>({a:0,c:1,s:0,y:0,z:0}));
}
function rotate(f:Frame,y:number,z:number,angle:number,parent?:Frame) {
  f.a=(parent?.a??0)+angle;
  f.c=Math.cos(f.a);
  f.s=Math.sin(f.a);
  const dc=(parent?.c??1)-f.c, ds=(parent?.s??0)-f.s;
  f.y=(parent?.y??0)+dc*y-ds*z;
  f.z=(parent?.z??0)+ds*y+dc*z;
}
function pose(frames:Frame[],guarded:boolean,t:number) {
  // Both start the same unloaded reach. The moment arm of trunk weight grows
  // during flexion. One example brakes earlier and eases back a little.
  const start=ramp(t,0,.36), reach=ramp(t,.22,.86), settle=ramp(t,.72,1);
  const pelvic=5*start+(guarded ? 4.6 : 7.8)*reach;
  const flexion=7*start+(guarded ? 7.5 : 23.5)*reach+(guarded ? -3 : 1.4)*settle;
  const rad=Math.PI/180;
  rotate(frames[0],814,-62,pelvic*rad);
  for(let i=0;i<6;i++){
    const j=joints[i];
    rotate(frames[i+1],j[0],j[1],flexion*rad*shares[i],frames[i]);
  }
  // Illustrative recruitment, not a force, EMG recording or pain score.
  const brake=.11+.34*ramp(t,.04,.35);
  return guarded ? brake+.49*ramp(t,.24,.6)-.11*settle
    : brake+.12*ramp(t,.3,.52)-.5*ramp(t,.56,.93);
}

function landmark(guarded:boolean,t:number,level:number,p:Point):Point {
  const frames=frameList();
  pose(frames,guarded,t);
  const f=frames[level],q=offset(guarded);
  return [q[0]+p[0]/1000,q[1]+(f.c*p[1]-f.s*p[2]+f.y)/1000,
    q[2]+(f.s*p[1]+f.c*p[2]+f.z)/1000];
}

// A small amount of the original atlas cavity shading reveals the sacral
// foramina and facets. No colour change or lesion is applied to bone or disc.
function finish(mesh:Mesh,disc:boolean) {
  const geo=mesh.geometry,p=geo.getAttribute('position'),shade=geo.getAttribute('shade');
  const mat=mesh.material as MeshStandardMaterial;
  mat.vertexColors=true;
  mat.color.set(disc ? 0x9dbbbb : 0xe6d2b1);
  mat.roughness=disc ? .45 : .73;
  mat.metalness=0;
  mat.needsUpdate=true;
  if(geo.getAttribute('color'))return;
  const colors=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
    const occlusion=shade ? clamp(shade.getX(i)) : 1;
    const stratum=Math.sin(710*p.getY(i)+.64*Math.cos(210*p.getZ(i)));
    const grain=1+.028*Math.sin(12.74*i+23*stratum);
    const value=(.32+.68*occlusion*occlusion)*grain;
    colors[3*i]=value;
    colors[3*i+1]=value*(.978+.022*occlusion);
    colors[3*i+2]=value*(.945+.055*occlusion);
  }
  geo.setAttribute('color',new BufferAttribute(colors,3));
}

// Index buffers never change. Reuse the normal attributes on every seek.
function normalUpdater(geo:BufferGeometry) {
  const indices=geo.index!.array;
  const positions=geo.getAttribute('position').array;
  const normal=geo.getAttribute('normal') as BufferAttribute;
  normal.setUsage(DynamicDrawUsage);
  const n=normal.array;
  return ()=>{
    n.fill(0);
    for(let i=0;i<indices.length;i+=3){
      const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
      const x=positions[b]-positions[a],y=positions[b+1]-positions[a+1],z=positions[b+2]-positions[a+2];
      const u=positions[c]-positions[a],v=positions[c+1]-positions[a+1],w=positions[c+2]-positions[a+2];
      const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
      n[a]+=nx; n[a+1]+=ny; n[a+2]+=nz;
      n[b]+=nx; n[b+1]+=ny; n[b+2]+=nz;
      n[c]+=nx; n[c+1]+=ny; n[c+2]+=nz;
    }
    for(let i=0;i<n.length;i+=3){
      const inv=1/(Math.sqrt(n[i]*n[i]+n[i+1]*n[i+1]+n[i+2]*n[i+2])||1);
      n[i]*=inv; n[i+1]*=inv; n[i+2]*=inv;
    }
    normal.needsUpdate=true;
  };
}

// Bind each endplate to its own vertebra. Intermediate disc vertices follow
// both frames, so the anterior and posterior margins move continuously.
function bindDisc(mesh:Mesh,index:number):Update {
  const geo=mesh.geometry;
  const p=geo.getAttribute('position') as BufferAttribute;
  p.setUsage(DynamicDrawUsage);
  const rest=new Float32Array(p.array),weights=new Float32Array(p.count);
  const [y,z,slope,h]=joints[index];
  for(let i=0;i<p.count;i++){
    const distance=1000*p.getY(i)-y-slope*(1000*p.getZ(i)-z);
    weights[i]=ramp(distance,-h*.88,h*.88);
  }
  const refresh=normalUpdater(geo);
  mesh.frustumCulled=false;
  return frames=>{
    const l=frames[index],u=frames[index+1];
    for(let k=0,i=0;k<p.count;k++,i+=3) {
      const a=weights[k],b=rest[i+1],d=rest[i+2];
      const c=mix(l.c,u.c,a),s=mix(l.s,u.s,a);
      p.array[i+1]=c*b-s*d+mix(l.y,u.y,a)*.001;
      p.array[i+2]=s*b+c*d+mix(l.z,u.z,a)*.001;
    }
    p.needsUpdate=true;
    refresh();
  };
}

// Ray/triangle intersections on HRAF0825 and the six spinous processes.
// In each row, the negative-X side precedes the positive-X side.
const sacral:Point[][]=[
  [[-8,904,-158.53],[8,904,-152.64]],
  [[-13,891,-163.84],[13,891,-163.06]],
  [[-17,882,-169.45],[17,882,-165.99]],
  [[-23,878,-167.67],[23,878,-166.55]],
  [[-29,884,-165.60],[29,884,-163.72]],
  [[-34,895,-157.03],[34,895,-159.07]],
];
const spinous:Point[][]=[
  [[-6.68,941,-157],[.88,941,-157]],
  [[-4,963,-161],[2.41,963,-161]],
  [[-1.15,997,-165],[4.04,997,-165]],
  [[-1.18,1030,-165],[5.04,1030,-165]],
  [[-1.27,1065,-168],[4.23,1065,-168]],
  [[-2.61,1095,-170],[5.79,1095,-170]],
];
const deep:Point[][]=[
  [[-21,952,-125.31],[21,952,-131.01]],
  [[-21,974,-135.61],[21,974,-142.37]],
  [[-21,1008,-150],[21,1008,-148.31]],
  [[-21,1041,-154.45],[21,1041,-153.73]],
];
const crest:Point[]=[
  [-3,906,-167],[-2.27,942.09,-164.37],[.02,963.64,-168.30],
  [2.14,999.29,-173.52],[1.52,1033.08,-174.49],[1.12,1066.17,-177.36],[2.09,1092.16,-177.62],
];

type Ring = {
  rest:Vector3; centre:Vector3; first:number; low:number; blend:number;
  width:number; depth:number; belly:number;
};
type Band = {rings:Ring[]; length:number; contractile:boolean};

// Merge all bands into one indexed surface per specimen. The two sets of
// fibres pass over the posterior elements at different depths. Each fibre
// ends on its own bone, not on a free-floating line between vertebral centres.
function bindSoftTissue(parent:Group):Update {
  const sides=30;
  const bands:Band[]=[];
  const indices:number[]=[],quiet:number[]=[],active:number[]=[],flute:number[]=[];
  const low=new Color(0xaa5948),high=new Color(0xbf4635),tendon=new Color(0xe5d3b6);
  const ligament=new Color(0xd3b993);
  const vx=new Float32Array(sides),vz=new Float32Array(sides);
  for(let j=0;j<sides;j++){
    vx[j]=Math.cos(j*2*Math.PI/sides);
    vz[j]=Math.sin(j*2*Math.PI/sides);
  }

  function band(start:Point,end:Point,from:number,to:number,side:number,bandId:number,
                kind:'deep'|'fan'|'midline') {
    const contractile=kind!=='midline',fan=kind==='fan';
    const n=fan ? 28 : contractile ? 16 : 6;
    const rings:Ring[]=[];
    const width=fan ? 5.25+bandId*.51 : contractile ? 5.6 : 2.45;
    const depth=fan ? 7.2+bandId*.62 : contractile ? 6.25 : 1.8;
    const lift=fan ? 8.6+1.24*bandId : contractile ? 16-1.8*bandId : 1.05;
    const seed=2.43*bandId+.37*side;
    let length=0;
    for(let i=0;i<=n;i++){
      const u=i/n,arc=Math.sin(Math.PI*u);
      const t=fan ? u*u : u;
      const x=mix(start[0],end[0],t)+side*arc*(fan ? 2.9+.36*bandId : 1.7);
      const y=mix(start[1],end[1],u);
      const z=mix(start[2],end[2],u)-lift*arc;
      const rest=new Vector3(x,y,z);
      const first=flute.length;
      // Piecewise binding keeps fibres draped around the arch during flexion.
      let k=from;
      while(k<to-1&&y>spinous[k][0][1])k++;
      const min=k===from?start[1]:spinous[k-1][0][1];
      const max=k===to-1?end[1]:spinous[k][0][1];
      const blend=clamp((y-min)/(max-min));
      const belly=contractile ? Math.pow(arc,.72)*(.95+.09*Math.sin(6*u+seed)) : 0;
      const radius=contractile ? .138+.87*belly : .86+.14*arc;
      rings.push({rest,centre:new Vector3(),first,low:k,blend,width:width*radius,depth:depth*radius,belly});
      if(i)length+=rest.distanceTo(rings[i-1].rest);
      for(let j=0;j<sides;j++){
        const q=j*2*Math.PI/sides;
        const grain=Math.sin(q*9+seed+.48*Math.sin(u*6+q*2));
        const glint=Math.pow((1+Math.sin(q*6+seed+.85*u))*.5,5);
        const fold=Math.cos(q*3+seed+.9*u);
        flute.push(1+.021*grain+.038*fold+.012*glint);
        const pale=contractile?clamp(
          .08+.095*glint+.045*grain+
          .78*(1-ramp(u,.012,.22+.075*fold))+.87*ramp(u,.72+.08*fold,.987)
        ):1;
        const shade=(.89+.085*grain+.08*glint+.035*fold)*(fan?1:.89);
        const tip=contractile?tendon:ligament;
        quiet.push(shade*mix(low.r,tip.r,pale),shade*mix(low.g,tip.g,pale),shade*mix(low.b,tip.b,pale));
        active.push(shade*mix(high.r,tip.r,pale),shade*mix(high.g,tip.g,pale),shade*mix(high.b,tip.b,pale));
        if(i){
          const a=first-sides+j,b=first-sides+(j+1)%sides;
          indices.push(a,a+sides,b,b,a+sides,b+sides);
        }
      }
    }
    const bottom=rings[0].first,top=rings[n].first;
    for(let j=1;j<sides-1;j++){
      indices.push(bottom,bottom+j,bottom+j+1,top,top+j+1,top+j);
    }
    bands.push({rings,length,contractile});
  }

  for(let s=0;s<2;s++){
    for(let i=0;i<4;i++)band(deep[i][s],spinous[i+2][s],i+1,i+3,2*s-1,i,'deep');
    for(let i=0;i<6;i++)band(sacral[i][s],spinous[i][s],0,i+1,2*s-1,i,'fan');
  }
  for(let i=0;i<6;i++)band(crest[i],crest[i+1],i,i+1,0,i,'midline');

  const geometry=new BufferGeometry();
  const xyz=new Float32Array(quiet.length),rgb=new Float32Array(quiet);
  const pos=new BufferAttribute(xyz,3).setUsage(DynamicDrawUsage);
  const col=new BufferAttribute(rgb,3).setUsage(DynamicDrawUsage);
  geometry.setAttribute('position',pos);
  geometry.setAttribute('color',col);
  geometry.setAttribute('normal',new BufferAttribute(new Float32Array(quiet.length),3).setUsage(DynamicDrawUsage));
  geometry.setIndex(indices);
  const muscle=new Mesh(geometry,new MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:0}));
  muscle.name='Multifidus · sacral and segmental bands, midline connective tissue';
  muscle.frustumCulled=false;
  parent.add(muscle);
  const refresh=normalUpdater(geometry);
  const tangent=new Vector3(),acrossBand=new Vector3(),outward=new Vector3();

  return (frames,drive)=>{
    for(const b of bands){
      let length=0;
      const rings=b.rings;
      for(let i=0;i<rings.length;i++){
        const {rest:p,centre,low,blend:t}=rings[i];
        const l=frames[low],h=frames[low+1];
        const c=mix(l.c,h.c,t),s=mix(l.s,h.s,t);
        centre.set(p.x,c*p.y-s*p.z+mix(l.y,h.y,t),s*p.y+c*p.z+mix(l.z,h.z,t));
        if(i)length+=centre.distanceTo(rings[i-1].centre);
      }
      // Preserve the overall taper during eccentric lengthening. The small
      // change in profile is an exaggerated cue for recruitment, not swelling.
      const stretch=b.contractile ? Math.sqrt(b.length/length) : 1;
      for(let i=0;i<rings.length;i++){
        const r=rings[i],p=r.centre;
        tangent.subVectors(rings[Math.min(rings.length-1,i+1)].centre,rings[Math.max(0,i-1)].centre).normalize();
        acrossBand.set(tangent.y,-tangent.x,0).normalize();
        outward.crossVectors(acrossBand,tangent);
        const w=r.width*stretch*(1+.08*drive*r.belly);
        const d=r.depth*stretch*(1+.19*drive*r.belly);
        for(let j=0;j<sides;j++){
          const a=r.first+j,at=a*3;
          const u=vx[j]*w*flute[a],v=vz[j]*d*flute[a];
          xyz[at]=(p.x+u*acrossBand.x+v*outward.x)*.001;
          xyz[at+1]=(p.y+u*acrossBand.y+v*outward.y)*.001;
          xyz[at+2]=(p.z+v*outward.z)*.001;
        }
      }
    }
    for(let i=0;i<rgb.length;i++)rgb[i]=mix(quiet[i],active[i],drive);
    pos.needsUpdate=col.needsUpdate=true;
    refresh();
  };
}

function specimen(root:Group,parts:ReadonlyMap<string,Mesh>,guarded:boolean) {
  const group=new Group();
  group.name=guarded?'Guarded movement':'Reference movement';
  group.position.set(...offset(guarded));
  root.add(group);
  const frames=frameList(),updates:Update[]=[];
  function add(id:string,disc:boolean) {
    const original=parts.get(id);
    if(!original)throw new Error('Missing lumbar surface '+id);
    const mesh=guarded ? original.clone(false) : original;
    if(disc&&guarded)mesh.geometry=original.geometry.clone();
    mesh.name=id;
    finish(mesh,disc);
    group.add(mesh);
    return mesh;
  }
  const segments=bones.map(id=>add(id,false));
  discs.forEach((id,i)=>updates.push(bindDisc(add(id,true),i)));
  updates.push(bindSoftTissue(group));
  return (t:number)=>{
    const drive=pose(frames,guarded,t);
    for(let i=0;i<segments.length;i++){
      const f=frames[i],mesh=segments[i];
      mesh.position.set(0,f.y*.001,f.z*.001);
      mesh.rotation.x=f.a;
    }
    for(const update of updates)update(frames,drive);
  };
}

export const mechanism:Mechanism = {
  atlas:true, kind:'function',
  title:['Öne eğilirken bel kaslarının yanıtı','Back muscle responses during forward bending'],
  eye,center:[0,.002,0],size:[.394,.308],
  note:[
    'Bu atlas örneğinde altı bel omuru var. Kas demetleri ve hareketler temsili. Kas yanıtı kişiden kişiye değişir ve ağrının kaynağını belirlemez.',
    'This atlas specimen has six lumbar vertebrae. Muscle bundles and motion are illustrative. Muscle responses vary and do not identify the source of pain.',
  ],
  sources:[
    ['WHO','https://www.who.int/news-room/fact-sheets/detail/low-back-pain'],
    ['JOSPT · van Dieën et al.','https://pubmed.ncbi.nlm.nih.gov/29895230/'],
    ['PubMed · flexion relaxation','https://pubmed.ncbi.nlm.nih.gov/34553264/'],
    ['BMC Musculoskeletal Disorders · Laird et al.','https://pubmed.ncbi.nlm.nih.gov/25012528/'],
    ['JOSPT · pain sensitivity','https://pubmed.ncbi.nlm.nih.gov/31443625/'],
    ['BMC Musculoskeletal Disorders · Soer et al.','https://pmc.ncbi.nlm.nih.gov/articles/PMC9288015/'],
  ],
  steps:[
    {
      at:0,title:['Ortak başlangıç','Same starting position'],
      text:[
        'İki örnekte de omurlar, diskler ve sakrum aynı. İlk görünümde solda karşılaştırma örneği, sağda ağrıya eşlik edebilen koruyucu hareket var.',
        'Both examples share the same vertebrae, discs and sacrum. The initial view shows the reference on the left and a possible response to pain on the right.',
      ],
      point:landmark(false,0,0,[34,895,-159.07]),
    },
    {
      at:.23,title:['Gövde ağırlığı','Trunk weight'],
      text:[
        'Gövde öne eğildikçe ağırlığın beli öne bükme etkisi artar. Arkadaki multifidus demetleri uzarken diğer sırt kaslarıyla birlikte hareketi frenler.',
        'As the trunk bends forward, its weight creates a larger bending moment. The posterior multifidus bundles lengthen while helping other back muscles brake the movement.',
      ],
      point:landmark(false,.23,3,[4.04,997,-165]),
    },
    {
      at:.48,title:['Koruyucu yanıt','Guarding'],
      text:[
        'Ağrıya duyarlılık artabilir. Sağdaki örnekte kaslar daha uzun süre etkin kalıyor. Demetlerin belirginleşmesi bu etkinliği temsil ediyor.',
        'Sensitivity to pain can increase. In the example on the right, the muscles stay active longer. More prominent bundles illustrate that activity.',
      ],
      point:landmark(true,.48,2,[21.2,963,-177]),
    },
    {
      at:.74,title:['Hareket aralığı','Range of motion'],
      text:[
        'Solda sakrum öne dönerken bel kavsi azalıyor. Sağda daha erken yavaşlayan hareket, daha az eğilmeyle sonuçlanıyor.',
        'On the left, the sacrum tilts forward and the lumbar curve flattens. On the right, movement slows earlier and the spine bends less.',
      ],
      point:landmark(true,.74,6,[5.79,1095,-170]),
    },
    {
      at:1,title:['Eğilmenin sonunda','At the end of bending'],
      text:[
        'Solda sırt kaslarının etkinliği azalıyor. Sağda kaslar etkin kalırken gövde hafifçe doğruluyor. Bu fark tek başına disk hasarı göstermez.',
        'Back muscle activity falls on the left. On the right, the muscles remain active as the trunk eases back slightly. This difference alone does not indicate disc damage.',
      ],
      point:landmark(false,1,4,[20.45,1029.48,-175.94]),
    },
  ],
  build(root,parts){
    const reference=specimen(root,parts,false);
    const guarded=specimen(root,parts,true);
    function seek(progress:number) {
      const t=clamp(progress);
      reference(t);
      guarded(t);
    }
    seek(0);
    return seek;
  },
};
