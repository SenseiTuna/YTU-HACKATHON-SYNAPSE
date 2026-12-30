import type { Mechanism } from './types.ts';
import * as T from 'three';
import { bell, cable, cloud, cos, lerp, mesh, noise, PI, ramp, sheet, sin } from './shared/g06.ts';

type Parts=ReadonlyMap<string,T.Mesh>;
type Pose=(t:number)=>void;
const inflammation=(t:number)=>ramp(t,.335,.878);
const filling=(t:number)=>ramp(t,.588,1);

// Right parasagittal HRA section viewed from lateral. In the section
// x = anterior, y = superior, z = lateral. Atlas lengths here are mm.
function outline(parts:Parts,ids:number[],plane:number){
  const edges:number[][]=[];
  let low=Infinity,high=-Infinity;
  for(const id of ids){
    const g=parts.get('HRAF0'+id)!.geometry,p=g.attributes.position,idx=g.index!.array;
    for(let i=0;i<idx.length;i+=3){
      const segment:number[]=[];
      for(let j=0;j<3;j++){
        const a=idx[i+j],b=idx[i+(j+1)%3],x=p.getX(a)*1000,X=p.getX(b)*1000;
        if((x<plane)===(X<plane))continue;
        const w=(plane-x)/(X-x);
        const y=1000*lerp(p.getY(a),p.getY(b),w),z=1000*lerp(p.getZ(a),p.getZ(b),w);
        segment.push(y,z);low=Math.min(low,y);high=Math.max(high,y);
      }
      if(segment.length===4)edges.push(segment);
    }
  }
  function span(y:number){
    let a=Infinity,b=-Infinity;
    for(const [h,x,k,z] of edges){
      if(y<Math.min(h,k)-1e-6||y>Math.max(h,k)+1e-6)continue;
      const q=lerp(x,z,(y-h)/(k-h||1));
      a=Math.min(a,q);b=Math.max(b,q);
    }
    if(!Number.isFinite(a))throw Error('Missing patellofemoral section at '+y);
    return [a,b];
  }
  return {low,high,span};
}

const slices=10;
const femur=Array.from({length:16},(_,i)=>911+i);
function profile(parts:Parts,d:number){
  const plane=-149.25+5.1*d/slices;
  const fem=outline(parts,femur,plane),pat=outline(parts,[929],plane),quad=outline(parts,[397],plane);
  const stops=[fem.low,pat.low,421,444,quad.low,pat.high,467,490,496];
  const ticks=[0,12,24,90,112,140,155,215,230];
  const apex=pat.span(pat.high)[0];
  return Array.from({length:231},(_,i)=>{
    let k=0;while(i>ticks[k+1])k++;
    const u=(i-ticks[k])/(ticks[k+1]-ticks[k]),y=lerp(stops[k],stops[k+1],u);
    const [back,front]=fem.span(y);
    const [post,pre]=i>=12&&i<=140?pat.span(y):[apex,apex];
    const [deep,surface]=i>=112?quad.span(y):[pre,pre];
    const tendon=Math.max(deep,pre),outer=Math.max(surface,tendon);
    const trochlea=Math.min(.45*(front-back),(2.09+3.3*bell((y-416)/5.3))*(1-ramp(y,441,449)));
    const condyle=Math.min(.43*(front-back),2.22*(1-ramp(y,438,447)));
    // HRA partitions provide the femoral contour. The patellar cap is
    // fitted separately in the measured interval, never through the trochlea.
    const width=Math.max(0,post-front);
    const cartilage=Math.min(3.13,width*.63)*ramp(y,422,429)*(1-ramp(y,455,460.2));
    const joint=post-cartilage;
    const pad=i<140?joint:tendon;
    const neck=ramp(y,450,461.8);
    const fold=ramp(y,462,469);
    const roof=Math.sqrt(Math.max(0,1-ramp(y,479.6,490)**1.25));
    const distension=bell((y-475.5)/9.84)*(.95+.05*sin(y*.77+d*.31));
    const foldLine=.37*sin(y*.54+d*.36)+.29*cos(y*1.61-d*.41);
    const opened=ramp(y,421,429);
    const w=1+.21*sin(y*1.47+d*.29)+.16*cos(y*.79+d*.51);
    const out={
      y:y-455,z:-5.1*d/slices,back,front,boneBack:back+condyle,boneFront:front-trochlea,
      post,pre,joint,tendon,outer,pad,wall:front,left:front,right:front,sack:front,
      update(s:number,effusion:number){
        const room=Math.max(0,(i<=140?joint:pad)-front);
        // The suprapatellar recess unfolds between two compressible
        // extrasynovial fat pads. Neither bone moves during the flare.
        const distend=(1.07*s+(4.82+12.4*distension)*effusion)*(.94+.06*cos(d*.42));
        const middle=lerp(front,joint,.5)+fold*((tendon-joint)*.39-2.04+foldLine);
        const space=lerp(Math.max(0,joint-front),2.53+.47*foldLine+distend,neck);
        const reachable=Math.min(2*(middle-front),2*(pad-middle));
        const gap=Math.max(0,Math.min(space,reachable)) * roof*opened;
        const lining=(.83+1.58*s)*w*(1-ramp(y,487.75,490));
        const limit=front+room;
        out.left=Math.max(front,middle-gap*.5);
        out.right=Math.min(limit,middle+gap*.5);
        out.wall=Math.max(front,out.left-lining*neck);
        out.sack=Math.min(limit,out.right+lining*(neck+1-opened));
      },
    };
    out.update(0,0);return out;
  });
}
type Row=ReturnType<typeof profile>[number];
type Bound='back'|'boneBack'|'boneFront'|'front'|'post'|'pre'|'joint'|'tendon'|'outer'|'pad'|'wall'|'left'|'right'|'sack';
type Tissue='bone'|'cartilage'|'lining'|'fat'|'fluid'|'tendon';

// The cut face exposes cancellous detail inside a dense cortical rim.
function marrow(x:number,y:number){
  const u=x*.465+.17*sin(1.13*y),v=y*.516+.16*sin(.88*x);
  let a=20,b=20;
  for(let i=Math.floor(u)-1;i<=Math.floor(u)+1;i++)for(let j=Math.floor(v)-1;j<=Math.floor(v)+1;j++){
    const n=71*i+239*j;
    const r=(i+.13+.73*noise(n)-u)**2+(j+.15+.7*noise(n+53)-v)**2;
    if(r<a){b=a;a=r}else if(r<b)b=r;
  }
  return ramp(Math.sqrt(b)-Math.sqrt(a),.012,.32);
}

function knee(root:T.Group,parts:Parts):Pose {
  const block=new T.Group();root.add(block);block.scale.setScalar(.83);block.position.set(8,0,0);
  const grid=Array.from({length:slices+1},(_,d)=>profile(parts,d));
  const moving:Pose[]=[];
  // Joined surfaces use common column endpoints on all four walls.
  function strip(name:string,kind:Tissue,lo:Bound,hi:Bound,start:number,end:number,rows:number,color:number){
    const coords:number[]=[],rgb:number[]=[],idx:number[]=[];
    const samples:{row:Row,v:number}[]=[];
    const movingSides:{start:number,step:number,height:number,sign:number}[]=[];
    const base=new T.Color(color),tint=new T.Color(),pore=new T.Color(0xab6845);
    const mobile=kind==='fat'||kind==='fluid'||kind==='lining';
    function panel(n:number,m:number,flip:boolean,loc:(a:number,b:number)=>[number,number,number],face=false){
      const offset=samples.length;
      for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
        const [h,d,v]=loc(i,j),row=grid[d][h];
        const {y,z}=row,x=lerp(row[lo],row[hi],v);
        let relief=0;
        tint.copy(base);
        if(kind==='bone'&&face){
          const rim=ramp(Math.min(v,1-v)*(row[hi]-row[lo]),.76,1.79);
          const f=marrow(x,y);
          relief=.18*(.5-f)*rim;tint.lerp(pore,rim*f*(.79+.13*cos(y)));
        }
        if(kind==='cartilage')tint.multiplyScalar(.77+.25*sin(PI*v));
        if(kind==='tendon')tint.multiplyScalar(.87+.124*sin(33*v+.41*sin(y)));
        if(kind==='fat')tint.multiplyScalar(.964+.12*cos(1.4*x+sin(y*.55))*sin(1.05*y+.6*cos(x*.61))+.07*sin(.8*x-y*.71));
        tint.multiplyScalar(.961+.075*noise(i*3+j*137));
        samples.push({row,v});coords.push(x,y,z+relief);rgb.push(tint.r,tint.g,tint.b);
        if(i===n||j===m)continue;
        const a=offset+j*(n+1)+i,b=a+n+1;
        if(flip)idx.push(a,b,a+1,a+1,b,b+1);else idx.push(a,a+1,b,a+1,b+1,b);
      }
    }
    const h=end-start;
    panel(rows,h,false,(i,j)=>[j+start,0,i/rows],true);
    panel(3,h,true,(i,j)=>[j+start,slices,i/3]);
    for(const side of [0,1]){
      movingSides.push({start:samples.length,step:slices+1,height:h,sign:side?1:-1});
      panel(slices,h,!side,(i,j)=>[j+start,i,side]);
      panel(4,slices,!!side,(i,j)=>[side?end:start,j,i/4]);
    }
    const g=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(coords,3);
    g.setAttribute('position',pos);g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(idx);g.computeVertexNormals();
    const obj=mesh(block,g,0xffffff);obj.name=name;obj.material.vertexColors=true;
    obj.material.roughness=kind==='bone'?.74:kind==='fluid'?.24:.47;
    if(!mobile)return;
    obj.frustumCulled=false;pos.setUsage(T.DynamicDrawUsage);
    const inflamed=new T.Color(kind==='lining'?0xcc594e:kind==='fluid'?0xffca72:0xf8d6ba);
    const white=new T.Color(0xffffff);
    // The front and back cuts remain planar. Only the lateral walls
    // change slope. Use their two local derivatives for shading.
    const normal=g.attributes.normal as T.BufferAttribute;
    const a=pos.array;
    const locations=new Map<Row,number>();
    const edges:Row[]=[];
    const columns=samples.map(({row})=>{
      const prior=locations.get(row);
      if(prior!==undefined)return prior;
      const key=edges.push(row)-1;locations.set(row,key);return key;
    });
    const low=new Float64Array(edges.length),span=low.slice();
    moving.push(t=>{
      for(let i=0;i<edges.length;i++){
        low[i]=edges[i][lo];span[i]=edges[i][hi]-low[i];
      }
      for(let i=0;i<samples.length;i++){
        const k=columns[i];a[3*i]=low[k]+span[k]*samples[i].v;
      }
      for(const face of movingSides){
        const {start,step,height,sign}=face;
        for(let j=0;j<=height;j++)for(let i=0;i<step;i++){
          const v=start+j*step+i;
          const l=3*(i?v-1:v),r=3*(i+1===step?v:v+1);
          const d=3*(j?v-step:v),u=3*(j===height?v:v+step);
          const y=-(a[u]-a[d])/(a[u+1]-a[d+1]||1);
          const z=-(a[r]-a[l]+y*(a[r+1]-a[l+1]))/(a[r+2]-a[l+2]||1);
          const length=sign/Math.sqrt(1+y*y+z*z);
          normal.setXYZ(v,length,length*y,length*z);
        }
      }
      pos.needsUpdate=true;normal.needsUpdate=true;
      obj.material.color.copy(white).lerp(inflamed,kind==='fluid'?filling(t):inflammation(t));
    });
  }
  strip('Distal femur','bone','boneBack','boneFront',0,230,94,0xe6c699);
  strip('Posterior condylar cartilage','cartilage','back','boneBack',0,98,5,0xaac9c5);
  strip('Trochlear cartilage','cartilage','boneFront','front',0,105,6,0xa0c9ce);
  strip('Patella','bone','post','pre',12,140,44,0xe9cca0);
  strip('Patellar cartilage','cartilage','joint','post',24,140,6,0xa4cdd1);
  strip('Quadriceps tendon','tendon','tendon','outer',112,230,14,0xeddbc0);
  strip('Prefemoral fat','fat','front','wall',24,230,14,0xe3ac64);
  strip('Quadriceps insertion','tendon','pre','tendon',112,140,15,0xe6ceb0);
  strip('Synovial reflection','lining','wall','left',24,215,5,0xd18b72);
  strip('Patellofemoral fluid','fluid','left','right',24,215,9,0xfbe2a4);
  strip('Synovial lining','lining','right','sack',24,215,5,0xe69376);
  strip('Marginal fat pads','fat','sack','joint',24,140,8,0xe7ae66);
  strip('Suprapatellar fat','fat','sack','pad',140,230,18,0xe4b26f);
  // Vascular branches follow the reflected synovium on the cut.
  for(const side of [0,1]){
    const vessel=cable(block,0xa23b36,(u,t,p)=>{
      const a=135+u*73,i=Math.floor(a),k=a-i;
      const x=(r:Row)=>side?lerp(r.right,r.sack,.59+.18*sin(u*31+inflammation(t))):lerp(r.wall,r.left,.48+.2*cos(24*u));
      p.set(lerp(x(grid[0][i]),x(grid[0][i+1]),k),lerp(grid[0][i].y,grid[0][i+1].y,k),.022);
    },(u,t)=>(.092+.218*inflammation(t))*ramp(u,0,.055)*(1-ramp(u,.95,1)),78,7,1,undefined,[1,0,0]);
    vessel.obj.name='Synovial vessel';moving.push(vessel.update);
  }
  let last=-1;
  return t=>{
    const k=inflammation(t)===0?0:t;
    if(k===last)return;last=k;
    const s=inflammation(k),e=filling(k);
    for(const layer of grid)for(const r of layer)r.update(s,e);
    for(const update of moving)update(k);
  };
}


// Separate microscopic field. One local unit is approximately 1 µm.
// This is the fluid–synovium interface, not a mass in the knee.
const uptake=(t:number)=>ramp(t,.245,.548);
const diameter=76;
function lining(x:number,t:number){
  const w=Math.sqrt(Math.max(0,1-(2*x/diameter)**2));
  return -4.6+w*(-2.2+1.1*cos(x*.21)+.68*sin(x*.42)+inflammation(t)*(2.6+.94*sin(x*.51)));
}
const venule=(x:number)=>-20.3+.89*sin(x*.16)+.36*cos(.29*x)+3.85*ramp(Math.abs(x),19,28);
const vesselDepth=(x:number)=>-1.1-5.7*ramp(Math.abs(x),22.8,27.35);
const vesselRadius=(x:number,t:number)=>(5.32+.7*inflammation(t))*(1-.48*ramp(Math.abs(x),22.8,27.35));
const migration=(i:number,t:number)=>i===0?ramp(t,.469,.951):.362*ramp(t,.652,1);
const gate=(k:number,t:number)=>Math.max(0,sin(PI*ramp(migration(k,t),.02,.45)));
const cellsX=[10,-18];
function field(root:T.Group):Pose {
  const poses:Pose[]=[];
  // The side of the specimen closes smoothly at both ends. Fluid and
  // synovium meet along the same undulating border, including at the back.
  const width=128,steps=38;
  // Both layers use the same inflammation factor. Cache their two
  // endpoints, including normals, instead of remeshing the fluid at seek.
  const interpolate=(obj:T.Mesh,update:Pose):Pose=>{
    const g=obj.geometry,p=g.attributes.position as T.BufferAttribute,n=g.attributes.normal as T.BufferAttribute;
    const pos0=p.array.slice(),norm0=n.array.slice();
    update(1);
    const pos1=p.array.slice(),norm1=n.array.slice();
    return t=>{
      const k=inflammation(t);
      for(let i=0;i<p.array.length;i++){
        p.array[i]=lerp(pos0[i],pos1[i],k);n.array[i]=lerp(norm0[i],norm1[i],k);
      }
      p.needsUpdate=true;n.needsUpdate=true;
    };
  };
  for(const fluid of [true,false]){
    const {obj,update}=sheet(root,0xffffff,width,steps,(u,v,t,p)=>{
      const x=-38*cos(PI*u),w=sin(PI*u);
      const rim=-4.6+w*(fluid?39.2+.64*sin(3*PI*u):-31+.7*cos(7*PI*u));
      const y=lerp(lining(x,t),rim,v);
      const z=fluid?-12.2-2.6*w*v:-3.3+.17*sin(.6*x+.4*y);
      p.set(x,y,z);
    });
    obj.name=fluid?'Synovial fluid under magnification':'Subsynovial tissue';
    const color=new T.BufferAttribute(new Float32Array(3*(width+1)*(steps+1)),3);
    const dark=new T.Color(fluid?0xa97039:0xb45b4a),light=new T.Color(fluid?0xffe3a3:0xf4b49a),shade=new T.Color();
    for(let j=0,k=0;j<=steps;j++)for(let i=0;i<=width;i++,k++){
      const v=j/steps,x=i/width;
      shade.copy(dark).lerp(light,fluid?.31+.38*sin(PI*x)+.13*cos(v*4+x*5):.45+.11*sin(i*.41+j*1.3));
      // Fine stromal strands belong to the tissue surface; coplanar
      // threads would flicker along the lip of the vessel.
      const strand=fluid?0:.069*sin(.81*i+2.6*j+2*cos(.47*i))+.038*cos(2.13*j-.17*i);
      shade.multiplyScalar(.96+strand+.08*noise(k));color.setXYZ(k,shade.r,shade.g,shade.b);
    }
    obj.geometry.setAttribute('color',color);obj.material.vertexColors=true;obj.material.roughness=fluid?.37:.78;
    const tint=new T.Color(fluid?0xffd890:0xef7261),base=new T.Color(0xffffff);
    const morph=interpolate(obj,update);
    poses.push(t=>{
      morph(t);obj.material.color.copy(base).lerp(tint,inflammation(t)*.64);
    });
    const wall=sheet(root,fluid?0xb38649:0xad5d4d,width,6,(u,v,_t,p)=>{
      const x=-38*cos(PI*u),w=sin(PI*u);
      const rim=-4.6+w*(fluid?39.2+.64*sin(3*PI*u):-31+.7*cos(7*PI*u));
      const z=fluid?-12.2-2.6*w:-3.3+.17*sin(.6*x+.4*rim);
      p.set(x,rim,lerp(z,-16,v));
    });
    wall.obj.name='Section edge';
    const back=sheet(root,fluid?0xd6a560:0xc97463,width,1,(u,v,t,p)=>{
      const x=-38*cos(PI*u),w=sin(PI*u);
      const rim=-4.6+w*(fluid?39.2+.64*sin(3*PI*u):-31+.7*cos(7*PI*u));
      p.set(x,lerp(lining(x,t),rim,v),-16);
    });
    back.obj.name='Specimen reverse';poses.push(interpolate(back.obj,back.update));
  }
  const ledge=sheet(root,0xd98971,width,5,(u,v,t,p)=>{
    const x=-38*cos(PI*u),y=lining(x,t);
    p.set(x,y,lerp(-12.2,-3.3+.17*sin(.6*x+.4*y),v));
  });
  ledge.obj.name='Synovial intima';poses.push(interpolate(ledge.obj,ledge.update));
  // A faint optically clear front encloses the high-power sample. Its
  // upper meniscus turns back into the same boundary as the fluid bed.
  const film=sheet(root,0xffecd0,width,14,(u,v,t,p)=>{
    const x=-38*cos(PI*u),w=sin(PI*u);
    const rim=-4.6+w*(39.2+.64*sin(3*PI*u));
    const y=lining(x,t);
    const h=Math.min(1,Math.max(0,(v*14-1)/12));
    const face=11.7*w;
    const z=v===0?-3.3+.17*sin(.6*x+.4*y):v===1?-12.2-2.6*w:face;
    p.set(x,lerp(y,rim,h),z);
  },.07);
  film.obj.name='Synovial fluid meniscus';film.obj.material.roughness=.4;
  poses.push(interpolate(film.obj,film.update));
  const tissue=cloud(root,28,0xffffff,13),cores=cloud(root,28,0x8c4751,9);
  tissue.inst.name='Synoviocytes';cores.inst.name='Synoviocyte nuclei';
  for(let i=0;i<28;i++)tissue.shade(i,[0xe9997b,0xe78c74,0xd78370,0xd98b7c][i%4]);
  poses.push(t=>{
    const s=inflammation(t);
    for(let i=0;i<28;i++){
      const x=(i-13.5)*2.58,y=lining(x,t)-.22;
      const angle=Math.atan((lining(x+1,t)-lining(x-1,t))*.5);
      const open=1-.78*Math.max(...cellsX.map((x0,k)=>bell((x-x0)/3.12)*bell((migration(k,t)-.49)/.136)));
      const r=(1.34+.4*noise(i+23)+.35*s)*open;
      tissue.put(i,x,y,-3.3,2*open,r,1.65,angle);
      cores.put(i,x,y,-1.88,1.02*open,r*.53,.53,angle);
    }
    tissue.end();cores.end();
  });
  return t=>{for(const update of poses)update(t)};
}

// An opened postcapillary venule. Endothelial margins draw apart
// locally as the two granulocytes traverse the wall at different times.
function vessel(root:T.Group):Pose {
  const lumen=sheet(root,0x7e3334,109,19,(u,v,t,p)=>{
    const x=55*(u-.5),r=vesselRadius(x,t);
    const a=PI*v;
    p.set(x,venule(x)+r*cos(a),vesselDepth(x)-r*.32*sin(a));
  });
  lumen.obj.name='Venular lumen';
  const walls:Pose[]=[lumen.update];
  for(const [start,end] of [[-27.5,-18],[-18,10],[10,27.5],[-27.5,27.5]]){
    const lower=end-start>54;
    const wall=cable(root,lower?0xae4d44:0xc25a50,(u,t,p)=>{
      const at=(x:number,side:number)=>x+side*3.15*(x===10?gate(0,t):x===-18?gate(1,t):0);
      const x=lerp(at(start,1),at(end,-1),u);
      p.set(x,venule(x)+(lower?-1:1)*vesselRadius(x,t),vesselDepth(x));
    },u=>.79+.11*sin(u*21),40,9,1,1.05,[0,1,0]);
    wall.obj.name='Venular endothelium';walls.push(wall.update);
  }
  // Biconcave red cells remain intravascular.
  const disc=new T.SphereGeometry(1,16,11),p=disc.attributes.position;
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i);
    p.setZ(i,z*(1-.67*z*z));
  }
  disc.computeVertexNormals();
  const erythrocytes=cloud(root,3,0xc34138,12,disc);erythrocytes.inst.name='Red cells';
  return t=>{
    for(const update of walls)update(t);
    for(let i=0;i<3;i++){
      const x=[-9.2,-2.35,18.8][i]+.24*sin(i+5*t)+.14*inflammation(t);
      erythrocytes.put(i,x,venule(x)+1.54*cos(2*i+4*t),-.35,3.12,2.77,1.45,i,.4*sin(9*t+i),.31);
    }
    erythrocytes.end();
  };
}

function neutrophil(root:T.Group,i:number):Pose {
  const cell=new T.Group();root.add(cell);cell.name='Migrating neutrophil '+i;
  const shell=mesh(cell,new T.SphereGeometry(1,25,17),0xf0dbd2,.28);
  shell.material.side=T.FrontSide;
  const cytoplasm=mesh(cell,shell.geometry,0xe0c5bd);
  cytoplasm.name='Neutrophil cytoplasm';cytoplasm.material.side=T.BackSide;
  shell.name='Neutrophil membrane';shell.material.roughness=.42;
  const core=cloud(cell,3,0x663558,16);
  core.inst.name='Segmented neutrophil nucleus '+i;
  const bridges=cloud(cell,2,0x70405e,9);bridges.inst.name='Nuclear filaments';
  const granules=cloud(cell,55,0xffffff,6);granules.inst.name='Cytoplasmic granules';
  for(let j=0;j<3;j++)core.put(j,(j-1)*.405,j===1?.273:-.107,.08,.289,.356,.27,(1-j)*.37);
  for(let j=0;j<2;j++)bridges.put(j,j===0?-.214:.214,.084,.09,.108,.235,.1,j===0?-.85:.85);
  core.end();bridges.end();
  for(let j=0;j<55;j++){
    const theta=j*2.4,z=1.65*noise(j+300)-.8,r=Math.sqrt(.82-z*z);
    granules.put(j,r*cos(theta),r*sin(theta),z,.023+.033*noise(j));
    granules.shade(j,[0xc68a99,0xdbc1a7,0xe6c2bf][j%3]);
  }
  granules.end();
  return t=>{
    const k=migration(i,t);
    const squeeze=bell((k-.214)/.105)+.77*bell((k-.49)/.127);
    const x=cellsX[i]+(i===0?2.6:3.4)*ramp(k,.54,1),y=venule(cellsX[i])+k*28.5;
    cell.position.set(x,y,.86+1.94*k);
    cell.scale.set(4.65-2.44*squeeze,4.4+2.57*squeeze,4.4-.48*squeeze);
    cell.rotation.set(.19*sin(4*k),.18*cos(i+k*6),.6*i+.69*k);
  };
}


// Thin monoclinic blades with unequal bevels, kept entirely within the
// enlarged field. The first free crystal is tracked through uptake.
function crystals(root:T.Group):Pose {
  const g=new T.BufferGeometry();
  const points:number[]=[],faces:number[]=[];
  for(const [x,r] of [[-.5,.02],[-.36,1],[.407,.87],[.5,.019]]){
    for(const [y,z] of [[-.5,-.24],[.29,-.24],[.5,.24],[-.29,.24]])points.push(x,y*r,z*r);
  }
  for(let q=0;q<3;q++)for(let i=0;i<4;i++){
    const a=q*4+i,b=q*4+(i+1)%4;
    faces.push(a,b,a+4,b,b+4,a+4);
  }
  faces.push(0,2,1,0,3,2,12,13,14,12,14,15);
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(faces);
  g.computeVertexNormals();
  const sites=[
    [2,12,5,10.35,-.38],[-21,16,1,13,1.03],[17,20,-1,14,.51],[24,4,-1,12,1.25],
    [-8,23,-2,13,-.27],[7,25,0,10,1.8],[27,11,-4,7,-.54],[-26,6,-3,8,.27],
    [16,16,2,8,1.36],[6,15,-3,8,-1.17],[-16,21,1,6,.89],
  ];
  const msu=cloud(root,sites.length,0xffffff,8,g);
  msu.inst.name='Monosodium urate';msu.inst.material.roughness=.24;
  for(let i=0;i<sites.length;i++)msu.shade(i,i%3===2?0xbee1df:0xecfdff);
  return t=>{
    const grab=uptake(t);
    msu.inst.visible=t>.016;
    for(let i=0;i<sites.length;i++){
      const [x,y,z,h,angle]=sites[i];
      const u=ramp(t,.016+i*.008,.208+.006*i);
      const drift=sin(4*t+i)*.75;
      const w=(i===0?1.19:.78+.21*noise(i))*u;
      msu.put(i,i?x+drift:lerp(x,-7.1,grab),i?y+.87*cos(3*t+i):lerp(y,5.08,grab),
        i?z:lerp(z,4.08,grab),h*u,w,w,i?angle+.11*drift:lerp(angle,-.77,grab),.17*sin(7*i),.08*cos(i));
    }
    msu.end();
  };
}

function macrophage(root:T.Group):Pose {
  const body=new T.Group();root.add(body);
  body.position.set(-11,1.8,.56);
  const geometry=new T.SphereGeometry(1,44,30),p=geometry.attributes.position as T.BufferAttribute;
  const rest=new Float32Array(p.array.length),reach=rest.slice();
  const colour=new T.BufferAttribute(new Float32Array(p.array.length),3);
  const hue=new T.Color(0xc4bda2);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const r=1+.053*cos(9*x+3*z)*sin(8*y+6*z)+.025*sin(21*y+15*z+3*x);
    const a=bell((x-.76)/.46)*bell((y-.58)/.53);
    rest[3*i]=x*10.58*r;rest[3*i+1]=y*8.96*r;rest[3*i+2]=z*8.63*r;
    reach[3*i]=a*4.88;reach[3*i+1]=a*4.6;reach[3*i+2]=a*1.66;
    hue.setHex(0xc0dad3).multiplyScalar(.85+.23*noise(i));colour.setXYZ(i,hue.r,hue.g,hue.b);
  }
  geometry.setAttribute('color',colour);
  const shell=mesh(body,geometry,0xffffff,.27);
  shell.material.side=T.FrontSide;
  // The far side supplies a cytoplasmic background for the nucleus
  // and swallowed crystal, visible through the near membrane.
  const rear=mesh(body,geometry,0x98b6b2);
  rear.frustumCulled=false;rear.name='Macrophage cytoplasm';rear.material.side=T.BackSide;
  shell.name='Macrophage membrane';shell.material.vertexColors=true;shell.frustumCulled=false;
  const nucleus=mesh(body,new T.SphereGeometry(1,28,17),0x764361);
  nucleus.name='Macrophage nucleus';
  const nv=nucleus.geometry.attributes.position;
  for(let k=0;k<nv.count;k++){
    const x=nv.getX(k),y=nv.getY(k);
    nv.setX(k,x-.63*bell(y/.48)*ramp(x,-.53,.47));
  }
  nucleus.geometry.computeVertexNormals();
  nucleus.position.set(-3.26,-.16,1);nucleus.scale.set(4.2,5.18,3.23);nucleus.rotation.z=-.41;
  const organelles=cloud(body,95,0xffffff,7);
  organelles.inst.name='Macrophage granules';
  for(let j=0;j<95;j++){
    const z=1.72*noise(j)-.88,a=j*2.4,r=Math.sqrt(.85-z*z);
    organelles.put(j,9.7*r*cos(a),8.86*r*sin(a),7.26*z,.12+.31*noise(j+222));
    organelles.shade(j,[0xd3ab76,0x966a66,0xb69b8d,0xedd2a2][j%4]);
  }
  organelles.end();
  const envelope=mesh(body,new T.SphereGeometry(1,32,18),0xa5ece2,.32);
  envelope.name='Phagosome';envelope.position.set(3.9,3.28,3.52);envelope.rotation.z=-.77;
  const arms:Pose[]=[];
  for(const side of [-1,1]){
    const cup=cable(body,0xd6c9ad,(u,t,p)=>{
      const k=uptake(t),bend=sin(PI*k);
      const theta=side*(.63-.54*u*k);
      const r=7.2+u*(2.36+4.62*bend)+1.3*sin(PI*u);
      p.set(r*cos(.76+theta),r*sin(.76+theta),2.62+2.46*u+1.42*sin(PI*u));
    },(u,t)=>(1.44+.49*sin(PI*u))*(1-.94*u*u)*sin(PI*uptake(t)),28,10);
    cup.obj.name='Phagocytic cup';
    arms.push(t=>{cup.obj.visible=t>.245&&t<.548;cup.update(t)});
  }
  return t=>{
    const take=uptake(t),extension=sin(PI*take)+.28*take;
    body.position.x=-14.6+3.6*take;
    for(let k=0;k<p.array.length;k++)p.array[k]=rest[k]+extension*reach[k];
    p.needsUpdate=true;geometry.computeVertexNormals();
    envelope.visible=take>.6;
    const wrap=ramp(take,.6,1);envelope.scale.set(5.66,1.52,1.25);
    envelope.material.opacity=.37*wrap;
    for(const move of arms)move(t);
  };
}


export const mechanism:Mechanism={
  atlas:true,kind:'change',
  title:['Dizde akut gut atağı','Acute gout flare in the knee'],
  note:[
    'Solda sağ diz kesiti, sağda büyütülmüş sinovyal sıvı ve zar görülüyor. Kristaller yaklaşık 1–20 µm uzunluğundadır. Renkler ve süre temsilîdir. Tofüs ve kemik erozyonu her hastada gelişmez.',
    'The right knee is shown on the left, with a magnified view of synovial fluid and lining on the right. Crystals are about 1–20 µm long. Colours and timing are illustrative. Tophi and bone erosions are not inevitable.',
  ],
  sources:[
    ['Educational Case: Gout','https://pmc.ncbi.nlm.nih.gov/articles/PMC10031377/'],
    ['Mechanistic Aspects of Inflammation in Acute Gouty Arthritis','https://pmc.ncbi.nlm.nih.gov/articles/PMC3551244/'],
    ['Gouty Arthropathy: Clinical Manifestations and Imaging','https://pmc.ncbi.nlm.nih.gov/articles/PMC8745871/'],
  ],
  eye:[.108,.082,1],center:[0,.7,-2],size:[167,82],
  steps:[
    {at:0,point:[-26,-12,0],title:['Eklem aralığı','Joint space'],
      text:['Patellanın arka yüzü ile femurun ön yüzünü eklem kıkırdağı örter. Sinovyal sıvı bu yüzlerin birbiri üzerinde kaymasını kolaylaştırır.',
        'Articular cartilage covers the back of the patella and the front of the femur. Synovial fluid helps these surfaces glide over each other.']},
    {at:.25,point:[44.052,12.0717,5.2635],title:['Ürat kristalleri','Urate crystals'],
      text:['Ürat düzeyi yüksek kaldığında iğne biçimli monosodyum ürat kristalleri birikebilir. Kristaller atak dışında da bulunabilir.',
        'Persistently high urate levels can allow needle-shaped monosodium urate crystals to accumulate. Crystals can also be present between attacks.']},
    {at:.5,point:[35.4123,5.4948,4.4193],title:['Fagositoz','Phagocytosis'],
      text:['Makrofaj bir kristali içine alır. Bu işlem, IL-1β gibi iltihap sinyallerinin salınmasını tetikleyebilir.',
        'A macrophage engulfs a crystal. This can trigger the release of inflammatory signals such as IL-1β.']},
    {at:.75,point:[51.7383,-2.8685,2.8345],title:['Nötrofil göçü','Neutrophil recruitment'],
      text:['İltihap sinyalleri nötrofilleri bölgeye çeker. Çok loblu çekirdekleri olan bu hücreler küçük damarlardan çıkarak eklem boşluğuna ilerler.',
        'Inflammatory signals recruit neutrophils. These cells with segmented nuclei leave small vessels and move towards the joint cavity.']},
    {at:1,point:[-22,16,0],title:['Sinovit ve efüzyon','Synovitis and effusion'],
      text:['İltihaplanan sinovyal zar şişer. Artan eklem sıvısı patellanın üstündeki cebi genişletir. Diz hızla şişip ağrıyabilir.',
        'The inflamed synovial lining swells. Excess joint fluid distends the recess above the patella. The knee can quickly become swollen and painful.']},
  ],
  build(root,parts){
    const detail=new T.Group();detail.position.x=42;root.add(detail);
    const actions=[knee(root,parts),field(detail),vessel(detail),macrophage(detail),
      crystals(detail),neutrophil(detail,0),neutrophil(detail,1)];
    const pose=(t:number)=>{for(const move of actions)move(t)};
    pose(0);return pose;
  },
};
