import type { Mechanism } from './types.ts';
import * as T from 'three';
import { bell, cable, cloud, cos, lerp, noise, ramp, sin, tint } from './shared/g06.ts';

// Parasagittal section through the right radioscaphoid articulation.
// Local X points towards the palm, Y proximally, Z towards the thumb.
// Positions in mm. Sample the actual triangles, not their bounding boxes.
type Edge=[number,number,number,number];
type Outline={left:number;right:number;range:(x:number)=>[number,number]};
const depth=3.4, sections=16;
function slice(bone:T.Mesh,plane:number,offset:number):Outline {
  const g=bone.geometry,p=g.attributes.position,index=g.index!.array;
  const edges:Edge[]=[];
  let left=Infinity,right=-Infinity;
  for(let i=0;i<index.length;i+=3){
    const hits:number[]=[];
    for(let k=0;k<3;k++){
      const a=index[i+k],b=index[i+(k+1)%3],xa=p.getX(a)*1000,xb=p.getX(b)*1000;
      if((xa<plane)===(xb<plane))continue;
      const f=(plane-xa)/(xb-xa);
      hits.push(1000*lerp(p.getZ(a),p.getZ(b),f),1000*lerp(p.getY(a),p.getY(b),f)-889+offset);
    }
    if(hits.length!==4)continue;
    let [x,y,u,v]=hits;
    // Limit the shaft to keep the recess large enough to examine.
    if(y>7.8&&v>7.8)continue;
    if(y>7.8){x=lerp(u,x,(7.8-v)/(y-v));y=7.8}
    if(v>7.8){u=lerp(x,u,(7.8-y)/(v-y));v=7.8}
    edges.push([x,y,u,v]);left=Math.min(left,x,u);right=Math.max(right,x,u);
  }
  const rim=edges.flatMap(([x,y,u,v])=>[...(y===7.8?[x]:[]),...(v===7.8?[u]:[])]);
  if(rim.length>=2)edges.push([Math.min(...rim),7.8,Math.max(...rim),7.8]);
  function range(x:number):[number,number]{
    let a=Infinity,b=-Infinity;
    for(const [x0,y0,x1,y1] of edges){
      if(x<Math.min(x0,x1)-1e-6||x>Math.max(x0,x1)+1e-6)continue;
      const y=lerp(y0,y1,(x-x0)/(x1-x0||1));
      a=Math.min(a,y);b=Math.max(b,y);
    }
    if(!Number.isFinite(a))throw Error('Missing radioscaphoid section');
    return [a,b];
  }
  return {left,right,range};
}

const synovitis=(t:number)=>ramp(t,.012,.35);
const effusion=(t:number)=>ramp(t,.17,.53);
const growth=(t:number)=>ramp(t,.46,.81);
const damage=(t:number)=>ramp(t,.733,1);
const dorsal=7.24,palmar=24.9;
const clamp=(x:number)=>Math.min(1,Math.max(0,x));

// All layers use the same sampled columns. Fluid is the space left between
// the synovial surfaces. It cannot extend through the capsule or enter bone.
function profile(i:number,radius:Outline,scaphoid:Outline){
  const d=i/sections,z=-depth*d;
  const a=scaphoid.left,b=scaphoid.right;
  const start=radius.range(dorsal)[0],end=radius.range(palmar)[0];
  const lTip=scaphoid.range(a)[1],rTip=scaphoid.range(b)[1];
  const stops=[radius.left,dorsal,a,b,palmar,radius.right];
  // Denser sampling at the dorsal margin and near the scaphoid poles.
  const counts=[0,16,72,176,204,220];
  return Array.from({length:221},(_,j)=>{
    let k=0;while(j>counts[k+1])k++;
    const f=(j-counts[k])/(counts[k+1]-counts[k]);
    const x=lerp(stops[k],stops[k+1],k===2?.5-.5*cos(Math.PI*f):f);
    const [rad,upper]=radius.range(x);
    const [lower,carpal]=j>=72&&j<=176?scaphoid.range(x):[0,0];
    const left=j<72,right=j>176;
    const u=clamp(left?(x-dorsal)/(a-dorsal):(palmar-x)/(palmar-b));
    const arch=left||right?Math.sqrt(Math.max(0,sin(Math.PI*u))):0;
    const limit=left?lerp(start,lTip,u):lerp(end,rTip,u);
    const margin=bell((x-10.42+.19*sin(4*d))/1.43)*bell((d-.14)/.64);
    const notch=ramp(x,7.6,9.2)*(1-ramp(x,11,11.55))*margin*(2.63+.17*cos(9*x+4*d)+.11*sin(15*x-7*d));
    const articular=ramp(x,11.42,12.16)*(1-ramp(x,23.66,24.52));
    const proximal=ramp(x,a+.08,a+.81)*(1-ramp(x,b-.95,b-.12));
    const attack=bell((x-13.9)/3.65)*(.77+.23*cos(d*3));
    const scallop=.91+.09*sin(9.7*x+7*d);
    const rr=articular*(.685+.055*sin(3*x+d));
    const sr=proximal*(.62+.04*cos(2.4*x-3*d));
    const dFold=left?1:.37;
    const ridge=.81+.118*cos(x*6+4*d)+.061*sin(x*12-6*d);
    const bow=(1-ramp(x,7.96,11.51))*bell(d/1.26);
    const edge=ramp(x,dorsal,dorsal+.89)*(1-ramp(x,palmar-.54,palmar));
    const out={x,z,rad,upper,lower,carpal,margin,attack,
      shift:0,bone:rad,roof:rad,pannus:rad,floor:carpal,lining:carpal,capsule:carpal,cartilage:carpal,
      update(inflamed:number,fluid:number,invasion:number,loss:number){
        out.bone=rad+notch*loss;
        out.roof=out.bone-rr*(1-loss*attack*scallop*.94);
        out.cartilage=carpal+sr*(1-loss*attack*scallop*.63);
        // The two recesses unfold outward. Bone positions stay fixed.
        out.shift=-bow*(.12+.62*inflamed+2.04*fluid);
        out.floor=(left||right)?Math.min(out.roof,limit)-arch*(left?1.12+.93*inflamed+2.14*fluid:.92+.52*fluid):out.cartilage;
        out.capsule=out.floor-.66*arch;
        const space=Math.max(0,out.roof-out.floor);
        const syn=arch*(.265+dFold*1.65*ridge*inflamed);
        out.lining=out.floor+Math.min(.57*space,syn);
        // The reflected lining is confined to exposed marginal bone at
        // baseline. A vascular front can then spread across the cartilage.
        const rim=1-ramp(x,10.9,11.49);
        const reach=1-ramp(x,10.72+6.1*invasion,11.47+6.31*invasion);
        const thickness=(.19+.55*inflamed)*rim+invasion*(1.14*ridge+.38)+loss*notch*.87;
        out.pannus=out.roof-Math.min(.85*(out.roof-out.lining),edge*reach*thickness);
      },
    };
    return out;
  });
}
type Column=ReturnType<typeof profile>[number];
type Bound='upper'|'bone'|'roof'|'pannus'|'lining'|'floor'|'capsule'|'cartilage'|'carpal'|'lower';
type Pose=(t:number)=>void;

// Relief on the cut cancellous surface. The trabeculae are illustrative,
// with an intact dense subchondral rim except where the erosion opens.
function lattice(x:number,y:number){
  const a=x*1.34+.19*sin(3*y)+.05*cos(x*6+y),b=y*1.16+.15*cos(4*x);
  const ix=Math.floor(a),iy=Math.floor(b);
  let nearest=10,next=10;
  for(let i=ix-1;i<=ix+1;i++)for(let j=iy-1;j<=iy+1;j++){
    const s=i*112+j*53;
    const d=(i+.15+.7*noise(s)-a)**2+(j+.15+.7*noise(s+3)-b)**2;
    if(d<nearest){next=nearest;nearest=d}else if(d<next)next=d;
  }
  return (1-ramp(Math.sqrt(next)-Math.sqrt(nearest),.02,.29));
}
function displaced(c:Column,y:number){
  // Zero displacement on the radial surface and beyond the scaphoid pole.
  return c.x+c.shift*ramp(c.rad-y,0,4.55);
}
type Finish='bone'|'cartilage'|'lining'|'pannus'|'capsule'|'fluid';
type Band={name:string;kind:Finish;lo:Bound;hi:Bound;start:number;end:number;rows:number;color:number};

// Same area-weighted vertex normals as BufferGeometry, accumulated in
// persistent arrays. Only called when the surface position buffer changed.
function normalWriter(g:T.BufferGeometry){
  const p=g.attributes.position.array as Float32Array,idx=g.index!.array;
  const attr=new T.BufferAttribute(new Float32Array(p.length),3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('normal',attr);
  const n=attr.array;
  return ()=>{
    n.fill(0);
    for(let k=0;k<idx.length;k+=3){
      const a=3*idx[k],b=3*idx[k+1],c=3*idx[k+2];
      const ux=p[c]-p[b],uy=p[c+1]-p[b+1],uz=p[c+2]-p[b+2];
      const vx=p[a]-p[b],vy=p[a+1]-p[b+1],vz=p[a+2]-p[b+2];
      const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
      n[a]+=x;n[a+1]+=y;n[a+2]+=z;
      n[b]+=x;n[b+1]+=y;n[b+2]+=z;
      n[c]+=x;n[c+1]+=y;n[c+2]+=z;
    }
    for(let i=0;i<n.length;i+=3){
      const x=n[i],y=n[i+1],z=n[i+2],k=1/(Math.sqrt(x*x+y*y+z*z)||1);
      n[i]=x*k;n[i+1]=y*k;n[i+2]=z*k;
    }
    attr.needsUpdate=true;
  };
}

// Closed ribbons sharing all anatomical interfaces. No change in topology
// or geometry allocation while seeking. Flat cut and curved outer surfaces
// have separate normals at their common edge.
function slab(root:T.Group,grid:Column[][],b:Band):Pose{
  const {lo,hi,kind,rows,start,end}=b;
  const bone=kind==='bone',cartilage=kind==='cartilage',soft=kind==='lining'||kind==='pannus';
  const points:{c:Column;v:number;face:boolean;relief:number;grain:number;rim:number}[]=[];
  const indices:number[]=[];
  const albedo=new T.Color(b.color),pore=new T.Color(0xae7350),cortex=new T.Color(0xf0d5a8);
  const blush=new T.Color(0xb34542),exposed=new T.Color(0xb7764d),worn=new T.Color(0x587d81);
  const fluid=new T.Color(0xe6c77c),col=new T.Color();
  function patch(n:number,m:number,flip:boolean,loc:(i:number,j:number)=>[number,number,number],cut=false){
    const base=points.length;
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const [a,v,d]=loc(i,j),c=grid[d][a],y=lerp(c[lo],c[hi],v);
      const grain=.057*sin(15*c.x+7*y)*cos(11*y-9*c.z)+.055*(noise(a+31*j)-.5);
      const relief=bone&&cut?lattice(c.x,y):0;
      const inner=hi==='upper'?v:1-v;
      const rim=ramp((c[hi]-c[lo])*inner,.34,.78)*ramp(Math.min(i,n-i),0,5);
      points.push({c,v,face:cut,relief,grain,rim});
      if(i===n||j===m)continue;
      const q=base+i+j*(n+1);
      if(flip)indices.push(q,q+n+1,q+1,q+1,q+n+1,q+n+2);
      else indices.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1);
    }
  }
  const width=end-start;
  patch(width,rows,false,(i,j)=>[start+i,j/rows,0],true);
  patch(width,2,true,(i,j)=>[start+i,j/2,sections]);
  for(const edge of [0,1]){
    patch(width,sections,!edge,(i,j)=>[start+i,edge,j]);
    patch(3,sections,!!edge,(i,j)=>[edge?end:start,i/3,j]);
  }
  const geometry=new T.BufferGeometry();
  const attr=()=>new T.BufferAttribute(new Float32Array(points.length*3),3).setUsage(T.DynamicDrawUsage);
  const pos=attr(),color=attr();
  geometry.setAttribute('position',pos);geometry.setAttribute('color',color);geometry.setIndex(indices);
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
    roughness:bone?.76:cartilage?.29:kind==='fluid'?.22:.52,
    transparent:kind==='fluid',opacity:kind==='fluid'?.62:1,depthWrite:kind!=='fluid'});
  if(kind==='fluid')material.side=T.FrontSide;
  const mesh=new T.Mesh(geometry,material);
  mesh.frustumCulled=false;mesh.name=b.name;root.add(mesh);
  const normals=normalWriter(geometry);
  const scaphoid=bone&&lo==='lower';
  // Cache non-eroding shaft and marrow vertices. The part of the radius
  // outside the notch has fixed geometry, even when its tint varies.
  const moving:number[]=[];
  if(bone&&!scaphoid)for(let i=0;i<points.length;i++){
    const {c,v,face}=points[i];
    if((c.x>=7.6&&c.x<=11.55)||(face&&v<.36&&c.margin>0))moving.push(i);
  }
  let previous=-1;
  const update=(t:number)=>{
    const loss=damage(t),inflammation=synovitis(t),fill=effusion(t);
    const key=scaphoid?0:bone||cartilage?loss:kind==='capsule'||kind==='lining'?Math.min(t,.53):t;
    if(key===previous)return;
    const first=previous<0;
    previous=key;
    let dirty=false;
    const sparse=bone&&!first;
    const count=sparse?moving.length:points.length;
    for(let j=0;j<count;j++){
      const i=sparse?moving[j]:j;
      const {c,v,face,relief,grain,rim}=points[i];
      const y=lerp(c[lo],c[hi],v);
      let z=c.z;
      col.copy(albedo);
      if(bone&&face){
        const erosion=hi==='upper'?loss*c.margin*(1-ramp(v,.03,.36)):0;
        const net=(1-relief)*rim*(.78+.21*cos(6*y-2*c.x)*sin(4*c.x));
        col.copy(cortex).lerp(pore,net*.72).lerp(exposed,erosion*.91);
        z+=.087*(relief-.48)*rim*ramp(v,0,.07)*(1-ramp(v,.93,1));
      }else if(cartilage)col.lerp(worn,loss*c.attack).multiplyScalar(.81+.24*sin(v*2.9));
      else if(soft){
        col.lerp(blush,inflammation*.94).multiplyScalar(.93+.095*sin(17*c.x+3*y+4*c.z));
        z+=face?.087*sin(v*Math.PI)*ramp(c[hi]-c[lo],0,.35):0;
      }else if(kind==='fluid')col.lerp(fluid,fill);
      col.multiplyScalar(1+grain);
      color.setXYZ(i,col.r,col.g,col.b);
      const x=displaced(c,y);
      if(first||Math.fround(y)!==pos.array[3*i+1]||Math.fround(x)!==pos.array[3*i]||Math.fround(z)!==pos.array[3*i+2]){
        pos.setXYZ(i,x,y,z);dirty=true;
      }
    }
    if(kind==='fluid')material.opacity=.45+.29*fill;
    color.needsUpdate=true;
    if(dirty){pos.needsUpdate=true;normals()}
  };
  update(0);
  return scaphoid?()=>{}:update;
}

// Sample the same segments that define the exposed cut face. Vessels
// branch from the dorsal fold and advance with the pannus, not in fluid.
function synovialDetail(root:T.Group,row:Column[]):Pose{
  function site(j:number,f:number,upper:boolean,_t:number,p:T.Vector3){
    const a=row[Math.floor(j)],b=row[Math.ceil(j)],k=j-Math.floor(j);
    const lo=upper?'pannus':'floor',hi=upper?'roof':'lining';
    const y0=lerp(a[lo],b[lo],k),y1=lerp(a[hi],b[hi],k);
    const y=lerp(y0,y1,f),x=lerp(displaced(a,y),displaced(b,y),k);
    p.set(x,y,.076*sin(f*Math.PI)*ramp(y1-y0,0,.35)+.021);
    return y1-y0;
  }
  const plexus:Pose[]=[];
  for(const upper of [true,false]){
    const reach=(t:number)=>upper?51+56*growth(t):68;
    const trunk=(u:number)=>.47+.125*sin(11*u)+.073*cos(22*u);
    const vessel=cable(root,0x8a3636,(u,t,p)=>{
      site(21+u*(reach(t)-21),trunk(u),upper,t,p);
    },(u,t)=>(.037+.068*synovitis(t))*(1-.6*u),58,8,1,undefined,[0,0,1]);
    vessel.obj.name=upper?'Pannus vessels':'Synovial vessels';
    plexus.push(t=>{vessel.update(t);tint(vessel.obj,0xa45147,0x7e2226,synovitis(t))});
    for(let i=0;i<8;i++){
      const u=.13+i*.092;
      const twig=cable(root,0x99272b,(w,t,p)=>{
        const spread=w*synovitis(t),v=u+.092*spread;
        const f=lerp(trunk(u),i%2?.88:.13,spread)+.04*sin(spread*7);
        site(21+v*(reach(t)-21),f,upper,t,p);
      },(w,t)=>.052*synovitis(t)*(1-.65*w),12,7,1,undefined,[0,0,1]);
      twig.obj.name='Vascular branch';
      plexus.push(t=>{twig.obj.visible=t>.027;twig.update(t)});
    }
  }
  const stroma=cloud(root,144,0xe59480,11),nuclei=cloud(root,118,0x793d49,9);
  stroma.inst.name='Synovial folds';nuclei.inst.name='Inflammatory infiltrate';
  const p=new T.Vector3();
  return t=>{
    const active=synovitis(t),extension=growth(t);
    for(const pose of plexus)pose(t);
    for(let i=0;i<144;i++){
      const upper=i%2===0,k=Math.floor(i/2)/72;
      const j=24+k*(upper?35+49*extension:44);
      const f=upper?.166+.11*noise(i):.72+.12*noise(i);
      const width=site(j,f,upper,t,p);
      const r=Math.min(.091+.097*noise(i+2),.29*width)*(.49+.51*active);
      stroma.put(i,p.x,p.y,p.z-.054,r,r*(1.09+.56*sin(i*4)),r*.75,.42*sin(i));
      if(i<118){
        const v=site(24+noise(i+90)*(upper?33+51*extension:43),.15+.7*noise(i*7),upper,t,p);
        const h=Math.min(.051+.028*noise(i*46),.14*v)*active;
        nuclei.put(i,p.x,p.y,p.z+.031,h,h*.86,h*.63,i);
      }
    }
    stroma.end();nuclei.end();
  };
}

export const mechanism:Mechanism={
  atlas:true,kind:'change',
  title:['Romatoid artritte el bileği','The wrist in rheumatoid arthritis'],
  note:[
    'Sağ bilekte olası bir seyir. Radius ve skafoid kesitleri atlas verisinden alındı. Eklem aralığı genişletildi. Yumuşak dokular, iç kemik yapısı ve zaman temsilidir.',
    'One possible course in a right wrist. Radius and scaphoid sections come from the atlas. Joint spacing is enlarged. Soft tissues, internal bone detail and timing are illustrative.',
  ],
  sources:[
    ['StatPearls · Radiocarpal joint','https://www.ncbi.nlm.nih.gov/books/NBK539744/'],
    ['Rheumatoid arthritis on MRI and ultrasound','https://pmc.ncbi.nlm.nih.gov/articles/PMC5392548/'],
    ['Schett & Gravallese · Bone erosion','https://pmc.ncbi.nlm.nih.gov/articles/PMC4096779/'],
    ['MSD Manual','https://www.msdmanuals.com/professional/musculoskeletal-and-connective-tissue-disorders/joint-disorders/rheumatoid-arthritis-ra'],
  ],
  eye:[-.17,.105,1],center:[15.8,-2.06,-1.67],size:[24.9,21.9],
  steps:[
    {at:0,point:[16.2,.32,0],title:['Eklem yüzeyleri','Articular surfaces'],
      text:['Üstte radius, altta skafoid var. Mavimsi kıkırdak yüzeyler kemiği örter. İnce sinovyum kapsülün iç yüzünü döşer.',
        'The radius is above the scaphoid. Blue-grey cartilage covers the articulating bone surfaces. A thin synovium lines the capsule.']},
    {at:.25,point:[8.867,-3.642,.086],title:['Sinovit','Synovitis'],
      text:['Bağışıklık hücreleri sinovyumda birikir. Solda, bileğin sırt tarafında bu doku kalınlaşır ve damarlanması artar.',
        'Immune cells accumulate in the synovium. On the left, at the back of the wrist, this tissue thickens and becomes more vascular.']},
    {at:.5,point:[9.86,-4.31,0],title:['Eklemde sıvı artışı','Joint effusion'],
      text:['İltihaba eşlik eden fazla sıvı eklem boşluğunda birikir. Kapsül dışa doğru gerilir.',
        'Excess fluid accompanying inflammation collects in the joint cavity and distends the capsule.']},
    {at:.75,point:[12.655,-2.645,.144],title:['Damarlı pannus','Vascular pannus'],
      text:['Çoğalan iltihaplı sinovyal dokuya pannus denir. İnce damarlar içeren bu doku eklem kenarından kıkırdağın üzerine uzanır.',
        'Proliferating inflamed synovial tissue forms a pannus. This vascular tissue extends from the joint margin over the cartilage.']},
    {at:1,point:[10.631,.843,0],title:['Marjinal erozyon','Marginal erosion'],
      text:['Sinovyumun doğrudan temas ettiği kemik kenarında osteoklastlar kemik dokusunu yıkabilir. Komşu kıkırdak da hasar görüp incelir.',
        'Osteoclasts can resorb bone at the exposed margin in contact with synovium. Adjacent cartilage also becomes damaged and thinner.']},
  ],
  build(root,parts){
    const radial=parts.get('FJ3349'),carpal=parts.get('FJ3383');
    if(!radial||!carpal)throw Error('Right radius and scaphoid required');
    const grid=Array.from({length:sections+1},(_,i)=>{
      const plane=-258+depth*i/sections;
      return profile(i,slice(radial,plane,0),slice(carpal,plane,-1.15));
    });
    const columns=grid.flat();
    for(const c of columns)c.update(0,0,0,0);
    const bands:Band[]=[
      {name:'Distal radius',kind:'bone',lo:'bone',hi:'upper',start:0,end:220,rows:69,color:0xe7c694},
      {name:'Scaphoid',kind:'bone',lo:'lower',hi:'carpal',start:72,end:176,rows:71,color:0xe2c198},
      {name:'Radial cartilage',kind:'cartilage',lo:'roof',hi:'bone',start:66,end:204,rows:6,color:0x94c6c7},
      {name:'Scaphoid cartilage',kind:'cartilage',lo:'carpal',hi:'cartilage',start:72,end:176,rows:6,color:0x90b9c1},
      {name:'Reflected synovium and pannus',kind:'pannus',lo:'pannus',hi:'roof',start:16,end:128,rows:18,color:0xe39a86},
      {name:'Synovial fluid',kind:'fluid',lo:'lining',hi:'pannus',start:16,end:204,rows:6,color:0xf5dc98},
    ];
    for(const [start,end] of [[16,72],[176,204]]){
      bands.push({name:'Fibrous capsule',kind:'capsule',lo:'capsule',hi:'floor',start,end,rows:5,color:0xce997b},
        {name:'Synovial lining',kind:'lining',lo:'floor',hi:'lining',start,end,rows:14,color:0xd98c7c});
    }
    const poses=bands.map(b=>slab(root,grid,b));
    poses.push(synovialDetail(root,grid[0]));
    const pose=(t:number)=>{
      const a=synovitis(t),f=effusion(t),g=growth(t),d=damage(t);
      for(let i=0;i<columns.length;i++)columns[i].update(a,f,g,d);
      for(const update of poses)update(t);
    };
    pose(0);return pose;
  },
};
