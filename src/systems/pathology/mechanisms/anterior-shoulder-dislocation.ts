import type { Mechanism } from './types.ts';
import * as T from 'three';
import {native, sheet, ramp, TAU, sin, cos} from './shared/g06.ts';

// Millimetres in the male BodyParts3D frame. Positive Z is anterior.
// Orient the socket in its own scapular plane, not the body coronal plane.
const V=T.Vector3;
const head=new V(-161.34,1393,-23.1),socket=new V(-140,1389,-33.1);
const lateral=new V(-.903,.172,.394).normalize();
const anterior=new V().crossVectors(new V(0,1,0),lateral).normalize();
const superior=new V().crossVectors(lateral,anterior);
const shaft=new V(-.20,-.978,-.04).normalize(),backward=new V(0,0,-1);

function excursion(arm:T.Group){
  const twist=new T.Quaternion(),offset=new V();
  return (t:number)=>{
    // The right arm turns out about its proximal-to-distal axis before
    // transforming to the elevated frame. Bones always move rigidly.
    const rise=ramp(t,0,.435),turn=ramp(t,.058,.488),settle=ramp(t,.62,.99);
    const leave=.20*ramp(t,.36,.53)+.80*ramp(t,.475,.888);
    twist.setFromAxisAngle(shaft,1.08*turn-.36*settle);
    arm.quaternion.setFromAxisAngle(backward,1.03*rise-.69*settle).multiply(twist);
    const lift=1.84-.16*rise+3.24*ramp(leave,.03,.37)-15.5*ramp(t,.74,.973);
    arm.position.copy(head).addScaledVector(lateral,lift)
      .addScaledVector(anterior,34*leave).addScaledVector(superior,-27*leave-.88*ramp(t,.24,.33)*(1-ramp(t,.362,.43)))
      .sub(offset.copy(head).applyQuaternion(arm.quaternion));
  };
}

// Clip distant portions of the girdle along a medial plane. Applying the
// inverse rotation after the cut preserves every retained atlas landmark.
type Parts=ReadonlyMap<string,T.Mesh>;
function girdle(root:T.Group,parts:Parts,id:string,colour:number,limit:number){
  const geometry=parts.get(id)!.geometry;
  geometry.rotateZ(Math.PI/2);
  const bone=native(root,parts,id,colour,1,[-200,limit],true);
  geometry.rotateZ(-Math.PI/2);
  geometry.setAttribute('restPosition',geometry.getAttribute('position'));
  if(id==='FJ3384')native(root,parts,id,colour,1,[1352,1450],true);
  return bone;
}

// Retain the original humeral outline and interpolate across coarse atlas
// triangles using their normals. The articular cap follows this same mesh.
function headSurface(mesh:T.Mesh){
  const g=mesh.geometry,{position,normal,shade}=g.attributes;
  const p=Array.from({length:position.count},(_,i)=>new V().fromBufferAttribute(position,i).multiplyScalar(1000));
  const n=p.map((_,i)=>new V().fromBufferAttribute(normal,i).normalize());
  const grain=p.map((_,i)=>shade.getX(i));
  // FJ3368 has duplicated vertices with different shading normals at the
  // tuberosity. Use one anatomical vertex per coincident location so
  // interpolating the surface cannot open a false fracture line.
  const locations=new Map<string,number>();
  const weld=p.map((q,i)=>{
    if(q.y<1337)return i;
    const tag=q.x+','+q.y+','+q.z,k=locations.get(tag);
    if(k===undefined){locations.set(tag,i);return i}
    n[k].add(n[i]);return k;
  });
  for(const i of locations.values())n[i].normalize();
  let index=Array.from(g.index!.array,i=>weld[i]);
  for(let pass=0;pass<2;pass++){
    const mid=new Map<number,number>(),next:number[]=[];
    function split(i:number,j:number){
      const key=100000*Math.min(i,j)+Math.max(i,j),saved=mid.get(key);
      if(saved!==undefined)return saved;
      const d=p[j].clone().sub(p[i]);
      const m=p[i].clone().lerp(p[j],.5);
      if(n[i].dot(n[j])>.48&&m.y>1339){
        m.addScaledVector(n[i],-.11*d.dot(n[i])).addScaledVector(n[j],.11*d.dot(n[j]));
      }
      const k=p.push(m)-1;
      n.push(n[i].clone().add(n[j]).normalize());
      grain.push((grain[i]+grain[j])*.5);mid.set(key,k);return k;
    }
    for(let k=0;k<index.length;k+=3){
      const a=index[k],b=index[k+1],c=index[k+2],d=split(a,b),e=split(b,c),f=split(c,a);
      next.push(a,d,f,d,b,e,f,e,c,d,e,f);
    }
    index=next;
  }
  const bone=new T.Color(0xe0c7a1),cap=new T.Color(0xaad2d2),tint=new T.Color();
  // At the shaft section interpolate the medullary cavity inside the
  // measured cortical contour, keeping the true periosteal silhouette.
  const plane=new T.Box3();
  p.forEach(q=>{if(q.y<1336.01)plane.expandByPoint(q)});
  const centre=plane.getCenter(new V()),size=plane.getSize(new V()).multiplyScalar(.5);
  const inner=new T.Color(0x936144),outer=new T.Color(0xe9cca2);
  const xyz:number[]=[],nn:number[]=[],rgb:number[]=[],direction=new V();
  const pole=new V(.72,.55,-.42).normalize();
  p.forEach((q,i)=>{
    const axis=direction.subVectors(q,head).normalize().dot(pole);
    const w=ramp(axis+.012*sin(q.z*.72),.32,.42)*ramp(q.y,1372,1379);
    tint.copy(bone).lerp(cap,w).multiplyScalar(.98+.022*sin(q.x*1.8+q.y));
    if(q.y<1336.01&&n[i].y<-.95){
      const radius=Math.hypot((q.x-centre.x)/size.x,(q.z-centre.z)/size.z);
      tint.copy(inner).lerp(outer,ramp(radius,.48,.76)).multiplyScalar(.92+.09*sin(3.2*q.x+q.z));
    }
    rgb.push(tint.r,tint.g,tint.b);
    xyz.push(q.x/1000,q.y/1000,q.z/1000);nn.push(n[i].x,n[i].y,n[i].z);
  });
  const attr=(a:number[])=>new T.Float32BufferAttribute(a,3);
  g.setIndex(index);g.setAttribute('position',attr(xyz));g.setAttribute('restPosition',g.attributes.position);
  g.setAttribute('normal',attr(nn));g.setAttribute('shade',new T.Float32BufferAttribute(grain,1));g.setAttribute('color',attr(rgb));
  const mat=mesh.material as T.MeshStandardMaterial;
  mat.vertexColors=true;mat.roughness=.51;mat.needsUpdate=true;
}

// Measured A/S coordinates around the asymmetric FJ3384 glenoid rim.
// Ray projection restores the depth of the actual bony surface at each
// sample and prevents a flat disc spanning the concavity.
function glenoid(root:T.Group,scapula:T.Mesh){
  const outline=new T.CatmullRomCurve3([
    [9.1,.1],[8.5,6.6],[7.6,12],[6,15.1],[2,16],[-2.5,14.8],[-7.7,11],[-11.2,6],
    [-13,1],[-14,-5],[-13.1,-10],[-9,-14.1],[-4,-16.1],[.9,-16.3],[5.3,-13.8],[8.5,-8.6],
  ].map(([a,b])=>new V(a,b,0)),true);
  const g=scapula.geometry,index=g.index!.array,xyz=g.attributes.position;
  const points=Array.from({length:xyz.count},(_,i)=>new V().fromBufferAttribute(xyz,i).multiplyScalar(1000));
  const faces:T.Vector3[][]=[];
  for(let i=0;i<index.length;i+=3){
    const a=points[index[i]],b=points[index[i+1]],c=points[index[i+2]];
    if(Math.min(a.distanceToSquared(socket),b.distanceToSquared(socket),c.distanceToSquared(socket))<25*25)faces.push([a,b,c]);
  }
  const ray=new T.Ray(new V(),lateral.clone().negate()),hit=new V();
  function project(ax:number,up:number,p:T.Vector3){
    ray.origin.copy(socket).addScaledVector(anterior,ax).addScaledVector(superior,up).addScaledVector(lateral,13);
    let nearest=Infinity;
    for(const [a,b,c] of faces){
      if(!ray.intersectTriangle(a,b,c,false,hit))continue;
      const d=ray.origin.distanceToSquared(hit);
      if(d<nearest){nearest=d;p.copy(hit)}
    }
    if(!Number.isFinite(nearest))throw Error('Missing right glenoid surface');
    return p;
  }
  const count=144;
  const rim=Array.from({length:count},(_,i)=>{
    const u=i/count,{x,y}=outline.getPoint(u);
    const base=project(x,y,new V());
    const radial=anterior.clone().multiplyScalar(x+1.85).addScaledVector(superior,y+.45).normalize();
    const lesion=ramp(u,.73,.837)*(1-ramp(u,.912,.995));
    return {x,y,base,radial,lesion,depth:1+.1*sin(u*25)+.046*cos(u*49)};
  });
  const ring=(u:number)=>rim[Math.round(u*count)%count];
  const lining=sheet(root,0x83b5bc,count,20,(u,v,_t,p)=>{
    const {x,y}=ring(u);
    project(v*x,v*y,p).addScaledVector(lateral,.69+.38*v*v);
  },1,true).obj;
  lining.name='Glenoid articular surface';lining.material.roughness=.37;

  // Fibrocartilaginous lip with a broad insertion, free crest and
  // circumferential fibre bundles. Only the anteroinferior arc peels off.
  const rows=36;
  // Bake the fibre profile and two local displacement fields once.
  const profile=Array.from({length:count*(rows+1)},(_,i)=>{
    const u=(i%count)/count,v=Math.floor(i/count)/rows;
    const {base,radial,depth,lesion}=ring(u),a=v*TAU;
    const texture=.068*sin(a*12+.71*sin(25*u))+.047*sin(a*7+32*u);
    const side=cos(a)*(1-.35*sin(a));
    const width=1.76*side+.26+.33*sin(a)+texture;
    const height=(1.02+1.36*sin(a)+texture)*depth;
    const rest=base.clone().addScaledVector(radial,width).addScaledVector(lateral,height);
    if(lesion===0)return {rest};
    const load=radial.clone().multiplyScalar(.39).addScaledVector(lateral,-.26*height);
    const lift=radial.clone().multiplyScalar(4.39+.22*side).addScaledVector(lateral,.49)
      .addScaledVector(anterior,1.14).addScaledVector(superior,-.92);
    return {rest,load,lift};
  });
  const loading=new Float32Array(count),tearing=new Float32Array(count);
  const lip=sheet(root,0xffffff,count,rows,(u,v,_t,p)=>{
    const i=Math.round(u*count);
    const q=profile[i+Math.round(v*rows)*count];
    p.copy(q.rest);
    if(q.load&&q.lift)p.addScaledVector(q.load,loading[i]).addScaledVector(q.lift,tearing[i]);
  },1,true);
  lip.obj.name='Glenoid labrum';lip.obj.material.vertexColors=true;lip.obj.material.roughness=.53;
  const color=new T.BufferAttribute(new Float32Array(3*count*(rows+1)),3);
  lip.obj.geometry.setAttribute('color',color);
  const edge=new T.Color(0xb56948),crest=new T.Color(0xf5cf9d),raw=new T.Color(0xa0382e),mix=new T.Color();
  const bands=Array.from({length:rows+1},(_,i)=>{
    const a=TAU*i/rows;
    return edge.clone().lerp(crest,.43+.30*sin(a)+.14*cos(12*a)+.05*sin(7*a));
  });
  // Torn surface immediately beneath the detached lip. Taper it to zero
  // at both attached ends. Free fibrils stop short of the opposite side.
  const bed=sheet(root,0xa43a31,72,10,(u,v,_t,p)=>{
    const at=.757+u*.229,{x,y}=outline.getPoint(at);
    const width=sin(Math.PI*u);
    const strip=.989+width*(.123*(v-.5)+.013*sin(87*u+v));
    const relief=width*(.19+.17*sin(5*v)+.088*sin(72*u));
    project(x*strip,y*strip,p).addScaledVector(lateral,1.02+relief);
  },1).obj;
  bed.name='Exposed labral attachment';
  const material=bed.material;
  material.transparent=true;material.depthWrite=false;material.forceSinglePass=true;
  const ends=Array.from({length:26},(_,i)=>{
    const {base,radial,lesion}=ring(.781+.181*i/25);
    const length=(.55+.48*cos(i*27)**2)*lesion;
    return {base,radial,length};
  });
  const fray=sheet(root,0xbf694e,8,ends.length*6-1,(u,v,t,p)=>{
    const j=Math.round(v*(ends.length*6-1)),i=Math.floor(j/6),f=(j%6)/5;
    const {base,radial,length}=ends[i];
    const r=(1-f)*.163,free=f*length*ramp(t,.55,.93);
    p.copy(base).addScaledVector(lateral,.85+.4*free+r*cos(TAU*u))
      .addScaledVector(radial,.1+1.43*free)
      .addScaledVector(superior,r*sin(TAU*u)+.23*free*sin(8*i));
  },1,true);
  // Keep each projecting tuft independent of its neighbour.
  const indices=fray.obj.geometry.index!.array;
  fray.obj.geometry.setIndex(Array.from(indices).filter((_,i)=>Math.floor(i/48)%6!==5));
  fray.obj.name='Torn labral fibres';
  return (t:number)=>{
    const peel=ramp(t,.53,.91),strain=ramp(t,.21,.495);
    for(let i=0;i<count;i++){
      loading[i]=strain*rim[i].lesion;
      tearing[i]=ramp(t,.495+.036*sin(TAU*i/count),.91)*rim[i].lesion;
    }
    fray.obj.visible=t>.55;
    fray.update(t);
    lip.update(t);
    for(let j=0,k=0;j<=rows;j++){
      const weight=peel*(.65+.28*sin(j*.18));
      for(let i=0;i<count;i++,k++){
        mix.copy(bands[j]).lerp(raw,weight*rim[i].lesion);
        color.setXYZ(k,mix.r,mix.g,mix.b);
      }
    }
    color.needsUpdate=true;
    bed.visible=peel>0;material.opacity=peel*.95;
  };
}

export const mechanism:Mechanism={
  atlas:true,kind:'change',
  title:['Sağ omuzda ön-alt çıkık','Anteroinferior dislocation of the right shoulder'],
  note:[
    'Travmatik çıkığın bir örneği. Omuz kuşağı sabit tutuldu. Kaslar ve kapsül gösterilmiyor. Labrum, eklem aralığı, hareket ve süre temsilîdir. Bankart lezyonu her çıkıkta görülmez.',
    'One traumatic dislocation with a fixed shoulder girdle. Muscles and capsule are omitted. The labrum, joint spacing, motion and timing are illustrative. A Bankart lesion is not inevitable.',
  ],
  sources:[
    ['AAOS · Dislocated Shoulder','https://www.orthoinfo.org/bodypart/shoulder/dislocated-shoulder/'],
    ['Clinical evaluation of anterior shoulder instability','https://pmc.ncbi.nlm.nih.gov/articles/PMC5685956/'],
    ['Imaging of the Unstable Shoulder','https://pmc.ncbi.nlm.nih.gov/articles/PMC5646151/'],
  ],
  eye:[-1,-.28,-.56],center:[-145,1372.5,-35],size:[143,119],
  steps:[
    {at:0,point:[-160.3638,1395.8078,-44.5727],title:['Baş yuvada','Head in the socket'],
      text:['Humerus başı, skapulanın glenoid adı verilen sığ yuvasına oturur. Kenardaki labrum yuvayı derinleştirir.',
        'The humeral head sits in the glenoid, the shallow socket of the scapula. The labrum deepens the socket along its rim.']},
    {at:.25,point:[-194.4259,1370.0476,-37.0698],title:['Kolun yana kalkması','Arm abduction'],
      text:['Kol yana kalkarken humerus başı glenoid üzerinde döner. Eklem yüzleri hâlâ karşı karşıyadır.',
        'As the arm lifts away from the body, the humeral head rotates on the glenoid. The joint surfaces still face one another.']},
    {at:.5,point:[-159.8146,1388.2359,-42.3272],title:['Dış rotasyon ve yük','External rotation under load'],
      text:['Yana kalkmış kol zorla dışa döndürüldüğünde humerus başı glenoidin ön-alt kenarına yük bindirir. Öndeki kapsül ve bağlar gerilir.',
        'Forced external rotation of the abducted arm loads the anteroinferior rim. The anterior capsule and ligaments tighten.']},
    {at:.75,point:[-161.2263,1374.5041,-21.5234],title:['Ön-alt çıkık','Anteroinferior dislocation'],
      text:['Baş glenoid kenarını aşarak öne ve aşağıya kayar. Eklem yüzleri arasındaki normal temas kaybolur.',
        'The head passes over the glenoid rim and moves forwards and downwards. Normal contact between the joint surfaces is lost.']},
    {at:1,point:[-142.0689,1374.8495,-21.5924],title:['Olası Bankart lezyonu','Possible Bankart lesion'],
      text:['Bu örnekte labrumun ön-alt bölümü glenoid kenarından ayrılmıştır. Bu yaralanma omuzun yeniden çıkma riskini artırabilir.',
        'In this example the anteroinferior labrum has detached from the glenoid rim. This injury can increase the risk of another dislocation.']},
  ],
  build(root,parts){
    const scapula=girdle(root,parts,'FJ3384',0xe2cfad,-101);
    girdle(root,parts,'FJ3362',0xeadbc1,-101);
    const arm=new T.Group();arm.name='Right upper arm';root.add(arm);
    const humerus=native(arm,parts,'FJ3368',0xffffff,1,[1336,1430],true);
    headSurface(humerus);
    const move=excursion(arm),detach=glenoid(root,scapula);
    const pose=(t:number)=>{move(t);detach(t)};
    pose(0);return pose;
  },
};
