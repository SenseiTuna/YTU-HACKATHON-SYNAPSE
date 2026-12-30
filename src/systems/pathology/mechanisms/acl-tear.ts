import type { Mechanism } from './types.ts';
import * as T from 'three';
import {native,warp,sheet,noise,ramp,lerp,PI,TAU,sin,cos} from './shared/g06.ts';

type Parts=ReadonlyMap<string,T.Mesh>;
const V=T.Vector3;
type Vec=T.Vector3;
const key=(n:number)=>'HRAF0'+n;

// Atlas right knee, in millimetres. +Z is anterior, +X medial.
// Start slightly flexed. The small fixed opening is for viewing the notch.
const tilt=-.246;
function femoral(p:Vec){
  const y=p.y-436,z=p.z+84;
  return p.set(p.x,438.3+cos(tilt)*y-sin(tilt)*z,-88.4+sin(tilt)*y+cos(tilt)*z);
}
function tibial(matrix:T.Matrix4,t:number){
  const stop=ramp(t,0,.31),give=ramp(t,.43,.62),recoil=ramp(t,.62,.79),slip=ramp(t,.78,1);
  const angle=.067*stop+.021*give-.061*recoil+.052*slip;
  const translation=3.3*stop+1.35*give-2.81*recoil+6.12*slip;
  const c=cos(angle),s=sin(angle);
  matrix.makeRotationY(angle).setPosition(-134+134*c+83*s,-.27*stop,-83-134*s+83*c+translation);
}

// Assemble the femoral surface partitions and cut from the medial side.
// The oblique plane opens the notch but retains the lateral attachment.
function expose(root:T.Group,parts:Parts){
  const xyz:number[]=[],normals:number[]=[],colors:number[]=[],shades:number[]=[],tri:number[]=[];
  const boundary:[Vec,Vec][]=[];
  const normal=new V(1,-.76,.13).normalize();
  const signed=(p:Vec)=>p.x+139.6-.76*(p.y-415)+.13*(p.z+82);
  const add=(p:Vec,n:Vec,c:T.Color,s:number)=>{
    const id=xyz.length/3;
    xyz.push(p.x/1000,p.y/1000,p.z/1000);normals.push(n.x,n.y,n.z);
    colors.push(c.r,c.g,c.b);shades.push(s);return id;
  };
  for(let id=911;id<=926;id++){
    const g=parts.get(key(id))!.geometry,idx=g.index!.array;
    const {position,normal:nn,shade}=g.attributes;
    const cartilage=id===912||id>=914&&id<=920;
    const paint=new T.Color(cartilage?0x98bdc0:id===923?0xd6b287:0xe2ceb0);
    const vertices=Array.from({length:position.count},(_,i)=>{
      const p=new V().fromBufferAttribute(position,i).multiplyScalar(1000);
      return {p,n:new V().fromBufferAttribute(nn,i),s:shade.getX(i),d:signed(p),at:-1};
    });
    for(let i=0;i<idx.length;i+=3){
      const face:number[]=[],ends:Vec[]=[];
      for(let j=0;j<3;j++){
        const a=vertices[idx[i+j]],b=vertices[idx[i+(j+1)%3]];
        if(a.d<=0){
          if(a.at===-1)a.at=add(a.p,a.n,paint,a.s);
          face.push(a.at);
        }
        if((a.d<=0)!==(b.d<=0)){
          const u=a.d/(a.d-b.d),p=a.p.clone().lerp(b.p,u);
          ends.push(p);
          face.push(add(p,a.n.clone().lerp(b.n,u).normalize(),paint,lerp(a.s,b.s,u)));
        }
      }
      if(ends.length===2)boundary.push([ends[0],ends[1]]);
      for(let j=2;j<face.length;j++)tri.push(face[0],face[j-1],face[j]);
    }
  }
  // The atlas partitions are quantised independently. Join only coincident
  // edges, never a chord across the intercondylar space.
  const border:Vec[]=[],neighbours:Set<number>[]=[];
  function node(p:Vec){
    const i=border.findIndex(q=>q.distanceToSquared(p)<.0144);
    if(i>=0)return i;
    neighbours.push(new Set());return border.push(p)-1;
  }
  for(const [p,q] of boundary){
    const a=node(p),b=node(q);
    if(a!==b){neighbours[a].add(b);neighbours[b].add(a)}
  }
  // Cancellous relief on the exposed plane only. Subdivide in the plane,
  // retaining the measured outline instead of overlaying a second surface.
  const boneHue=new T.Color(0xe3c590),marrow=new T.Color(0xaa7351);
  const paint=new T.Color();
  const surfaceIDs=new Map<number,number>();
  function cutVertex(k:number){
    const index=surfaceIDs.get(k);if(index!==undefined)return index;
    const p=border[k];
    const x=p.z*.46+.14*sin(1.74*p.y),y=p.y*.54+.09*cos(2.11*p.z);
    let first=10,next=10;
    for(let i=Math.floor(x)-1;i<=Math.floor(x)+1;i++)for(let j=Math.floor(y)-1;j<=Math.floor(y)+1;j++){
      const id=31*i+83*j;
      const d=(x-i-.13-.74*noise(id))**2+(y-j-.15-.71*noise(id+5))**2;
      if(d<first){next=first;first=d}else if(d<next)next=d;
    }
    const pore=ramp(Math.sqrt(next)-Math.sqrt(first),.05,.28);
    paint.copy(boneHue).lerp(marrow,pore*(.69+.12*cos(p.z+p.y)));
    const at=add(p,normal,paint,.97);surfaceIDs.set(k,at);return at;
  }
  const midpoints=new Map<number,number>();
  function cutFace(a:number,b:number,c:number){
    const p=border[a],q=border[b],r=border[c];
    const ab=p.distanceToSquared(q),bc=q.distanceToSquared(r),ca=r.distanceToSquared(p);
    if(Math.max(ab,bc,ca)<1.1){tri.push(cutVertex(a),cutVertex(b),cutVertex(c));return}
    if(bc>ab&&bc>=ca){cutFace(b,c,a);return}
    if(ca>ab&&ca>bc){cutFace(c,a,b);return}
    const code=Math.max(a,b)*1000000+Math.min(a,b);
    let m=midpoints.get(code);
    if(m===undefined){m=border.push(p.clone().lerp(q,.5))-1;midpoints.set(code,m)}
    cutFace(a,m,c);cutFace(m,b,c);
  }
  const seen=new Set<number>();
  for(let i=0;i<neighbours.length;i++){
    if(seen.has(i))continue;
    const loop:number[]=[];let prev=-1,j=i;
    while(!seen.has(j)&&neighbours[j].size===2){
      seen.add(j);loop.push(j);
      const [u,v]=neighbours[j],next=u===prev?v:u;prev=j;j=next;
    }
    if(j!==i||loop.length<3)continue;
    const contour=loop.map(id=>new T.Vector2(border[id].y,border[id].z));
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(contour,[]))cutFace(loop[a],loop[b],loop[c]);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('restPosition',geo.attributes.position);
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('shade',new T.Float32BufferAttribute(shades,1));geo.setIndex(tri);
  const mat=parts.get(key(911))!.material as T.MeshStandardMaterial;
  mat.vertexColors=true;mat.needsUpdate=true;
  const cut=new T.Mesh(geo,mat);cut.name='Lateral condyle and intercondylar notch';
  native(root,new Map([['femur',cut]]),'femur',0xffffff,1,[401,449],true);
  cut.rotation.x=tilt;cut.position.copy(femoral(new V()));
}

// Project onto source triangles before any presentation transforms.
// This keeps the two ends seated on bone through every replay and pivot.
function contact(mesh:T.Mesh,from:Vec,direction:Vec){
  const {geometry:g}=mesh,p=g.attributes.position,index=g.index!.array;
  const ray=new T.Ray(from,direction),a=new V(),b=new V(),c=new V(),q=new V(),hit=new V();
  let best=Infinity;
  for(let i=0;i<index.length;i+=3){
    a.fromBufferAttribute(p,index[i]).multiplyScalar(1000);
    b.fromBufferAttribute(p,index[i+1]).multiplyScalar(1000);
    c.fromBufferAttribute(p,index[i+2]).multiplyScalar(1000);
    if(ray.intersectTriangle(a,b,c,false,q)&&from.distanceToSquared(q)<best){
      best=from.distanceToSquared(q);hit.copy(q);
    }
  }
  if(!Number.isFinite(best))throw Error('Missing ACL attachment surface');
  return hit;
}

// Individual fascicles share one indexed buffer. Matching paired halves
// follow one continuous path until their own rupture time. Cutting is at
// the midsubstance, never at the tibial or femoral footprint.
function ligament(root:T.Group,parts:Parts){
  const count=43,segments=20,sides=8,rings=segments+1;
  const vertices=count*2*rings*sides;
  const attribute=()=>new T.BufferAttribute(new Float32Array(3*vertices),3).setUsage(T.DynamicDrawUsage);
  const pos=attribute(),norm=attribute(),color=attribute(),indices:number[]=[];
  const unit=new V(-1,0,0),down=new V(0,-1,0);
  const fibres=Array.from({length:count},(_,i)=>{
    const a=i*2.4,r=Math.sqrt((i+.5)/count),f=r*cos(a),g=r*sin(a);
    const distal=contact(parts.get(key(927))!,new V(-132.15+2.38*g+.92*f,430,-66.6+3.88*f),down);
    const origin=contact(parts.get(key(923))!,new V(-130,429.35+3.5*f,-94.1+3.13*g-1.31*f),unit);
    const proximal=femoral(origin);
    const cut=.485+.032*f+.066*(noise(i+31)-.5);
    const first=.299+.136*(.5-.5*f)+.035*noise(i+3);
    const base=new T.Color([0xf1d699,0xe7bd80,0xffe0a6,0xdca86d,0xf6d1a0][i%5]);
    const radius=.414+.104*noise(i+33);
    for(let side=0;side<2;side++)for(let j=0;j<segments;j++)for(let k=0;k<sides;k++){
      const n=((2*i+side)*rings+j)*sides,l=n+k,m=n+(k+1)%sides;
      indices.push(l,m,l+sides,m,m+sides,l+sides);
    }
    return {distal,proximal,f,g,cut,first,base,radius,curl:noise(i+130)*TAU,variation:noise(i+23)};
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',pos);geo.setAttribute('normal',norm);geo.setAttribute('color',color);geo.setIndex(indices);
  const acl=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.58,side:T.DoubleSide}));
  acl.frustumCulled=false;acl.name='ACL fascicles';root.add(acl);
  const angles=Array.from({length:sides},(_,j)=>[cos(TAU*j/sides),sin(TAU*j/sides)]);
  const axis=Array.from({length:rings},()=>new V());
  const tangent=new V(),anchor=new V(),forward=new V(),h=new V(),w=new V(),hue=new T.Color(),bruise=new T.Color(0xa44531);
  return (t:number,displacement:T.Matrix4)=>{
    const taut=ramp(t,.01,.32);
    for(let i=0;i<count;i++){
      const {distal,proximal,f,g,cut,first,base,radius,curl,variation}=fibres[i];
      anchor.copy(distal).applyMatrix4(displacement);
      tangent.subVectors(proximal,anchor).normalize();
      const split=ramp(t,first,first+.106);
      const retract=ramp(t,first+.045,.776);
      const gap=.075*split+(.052+.052*variation)*retract;
      for(let side=0;side<2;side++){
        const end=cut+(side?gap:-gap);
        for(let j=0;j<=segments;j++){
          const q=j/segments,u=side?lerp(end,1,q):end*q;
          const fray=split*(side?1-q:q)**3;
          const bow=sin(PI*u);
          const crimp=(1-taut+.43*retract)*.142*bow*sin(43*u+curl);
          const p=axis[j].lerpVectors(anchor,proximal,u);
          p.x+=bow*(1.08+1.84*ramp(u,.22,.43)+g*.54)+crimp+fray*(.79*g+.29*sin(curl+17*q));
          p.y-=bow*(2.42-.47*taut-.49*f-1.64*(1-u))+crimp+fray*(side?-.6:-1.96);
          p.z-=bow*(2.28-.76*taut)+fray*(.6*f+.42*cos(curl+14*q));
        }
        for(let j=0;j<=segments;j++){
          const q=j/segments,tip=side?1-q:q;
          const p=axis[j];
          forward.subVectors(axis[Math.min(j+1,segments)],axis[Math.max(0,j-1)]).normalize();
          if(tip===1)forward.lerp(tangent,1-split).normalize();
          h.set(1,0,0).addScaledVector(forward,-forward.x).normalize();
          w.crossVectors(forward,h);
          const taper=split*ramp(tip,.72,1);
          const R=radius*(1-.084*taut+.17*retract)*(1-.63*taper)*(1+.31*(1-tip)**4);
          hue.copy(base).lerp(bruise,.82*taper);
          for(let k=0;k<sides;k++){
            const [a,b]=angles[k],n=((2*i+side)*rings+j)*sides+k;
            const x=h.x*a+w.x*b,y=h.y*a+w.y*b,z=h.z*a+w.z*b;
            pos.setXYZ(n,p.x+x*R,p.y+y*R,p.z+z*R);
            norm.setXYZ(n,x,y,z);color.setXYZ(n,hue.r,hue.g,hue.b);
          }
        }
      }
    }
    pos.needsUpdate=true;norm.needsUpdate=true;color.needsUpdate=true;
  };
}

// Shallow collection inside the anterior recess. Its colour tracks blood
// in fluid, not a flowing artery or an additional tear in the meniscus.
function collection(parent:T.Group,parts:Parts){
  // Sample the atlas once in the tibial frame. The fluid then spreads
  // over the meniscal horn and down into the intercondylar recess.
  const tris:Vec[][]=[];
  for(const id of [910,927]){
    const g=parts.get(key(id))!.geometry,idx=g.index!.array,p=g.attributes.position;
    const verts=Array.from({length:p.count},(_,i)=>new V().fromBufferAttribute(p,i).multiplyScalar(1000));
    for(let k=0;k<idx.length;k+=3){
      const a=verts[idx[k]],b=verts[idx[k+1]],c=verts[idx[k+2]];
      if(Math.max(a.x,b.x,c.x)<-138||Math.min(a.x,b.x,c.x)>-119||
         Math.min(a.z,b.z,c.z)>-58||Math.max(a.z,b.z,c.z)<-74||Math.max(a.y,b.y,c.y)<405)continue;
      tris.push([a,b,c]);
    }
  }
  const n=80,m=14,ray=new T.Ray(new V(),new V(0,-1,0)),hit=new V();
  const samples=Array.from({length:n*(m+1)},(_,i)=>{
    const a=TAU*(i%n)/n,phi=PI*.5*Math.floor(i/n)/m,r=sin(phi);
    const x=-128.45+7.73*cos(a)*r;
    const z=-66.41+(4.81+.57*sin(3*a))*sin(a)*r+1.36*sin(.56*(x+126.4));
    ray.origin.set(x,430,z);
    let y=-Infinity;
    for(const [p,q,w] of tris)if(ray.intersectTriangle(p,q,w,false,hit))y=Math.max(y,hit.y);
    if(!Number.isFinite(y))throw Error('Missing articular surface');
    const thickness=cos(phi)*(1.68+.31*sin(.8*z)+.12*cos(x))+.13;
    return {x,y,z,thickness,start:.54+.22*r+.08*(x+136.18)/15.46};
  });
  const pool=sheet(parent,0xffffff,n,2*m,(u,v,t,p)=>{
    const {x,y,z,thickness,start}=samples[Math.round(n*u)+n*Math.round(2*m*Math.min(v,1-v))];
    const volume=ramp(t,start,start+.16);
    // Sink the lower shell by 55 μm to avoid z-fighting at the wet edge.
    p.set(x,y-.055+(v<.5?volume*thickness:0),z);
  },.65,true);
  const tint=new T.BufferAttribute(new Float32Array(3*pool.obj.geometry.attributes.position.count),3);
  const core=new T.Color(0x822023),rim=new T.Color(0xc46048),shade=new T.Color();
  for(let i=0;i<tint.count;i++){
    const row=Math.floor(i/n),{x,z,thickness}=samples[Math.min(row,2*m-row)*n+i%n];
    shade.copy(rim).lerp(core,.16+.61*ramp(thickness,0,1.85)+.08*sin(x*1.8+z));
    tint.setXYZ(i,shade.r,shade.g,shade.b);
  }
  pool.obj.geometry.setAttribute('color',tint);pool.obj.material.vertexColors=true;
  pool.obj.name='Blood within anterior recess';
  pool.obj.material.side=T.DoubleSide;pool.obj.material.forceSinglePass=true;pool.obj.material.roughness=.23;
  return (t:number)=>{
    pool.obj.visible=t>.565;
    pool.update(t);
    pool.obj.material.opacity=.78*ramp(t,.56,.93);
  };
}

export const mechanism:Mechanism={
  atlas:true,kind:'change',
  title:['Sağ dizde ön çapraz bağ yırtığı','Right anterior cruciate ligament tear'],
  note:[
    'Temassız bir orta bölüm yırtığı örneği. Bağı göstermek için femurun iç tarafı kesildi ve eklem aralığı biraz açıldı. Lifler, hareket miktarı, kanama ve süre temsilidir.',
    'One example of a non-contact midsubstance tear. A medial femoral cutaway and a slightly opened joint expose the ACL. Fibres, motion, bleeding and timing are illustrative.',
  ],
  sources:[
    ['StatPearls · Anterior Cruciate Ligament Knee Injury','https://www.ncbi.nlm.nih.gov/books/NBK499848/'],
    ['Imaging of the anterior cruciate ligament','https://pmc.ncbi.nlm.nih.gov/articles/PMC3302044/'],
    ['Anatomy and biomechanics of the ACL','https://pmc.ncbi.nlm.nih.gov/articles/PMC4757662/'],
  ],
  eye:[1,.21,-.15],center:[-134,425,-78],size:[91,78],
  steps:[
    {at:0,point:[-130.5204,419.7366,-80.154],title:['Sağlam bağ','Intact ligament'],
      text:['Ön çapraz bağ, tibianın ön interkondiler alanı ile femurun dış kondilinin iç yüzü arasında uzanır. Tibianın öne kaymasını ve dönmesini sınırlar.',
        'The ACL spans the anterior intercondylar area of the tibia and the medial face of the lateral femoral condyle. It limits forward tibial translation and rotation.']},
    {at:.25,point:[-129.3875,416.7378,-72.0859],title:['Ani yön değişimi','Sudden pivot'],
      text:['Ayak yerdeyken ani yavaşlama ve yön değişimi, dışarıdan darbe olmadan tibiayı femura göre öne kaydırıp döndürebilir. Bağın lifleri gerilir.',
        'With the foot planted, sudden deceleration and a pivot can shift the tibia forward and rotate it relative to the femur without a direct blow. The fibres tighten.']},
    {at:.5,point:[-132.3973,419.9178,-78.1627],title:['Liflerin ayrılması','Fibres separate'],
      text:['Yük bağın dayanımını aşınca orta bölümdeki lifler ayrılmaya başlar. Kemiğe tutunan uçlar yerinde kalır.',
        'As load exceeds the ligament’s strength, fibres begin to separate in its middle. Both bone attachments remain in place.']},
    {at:.75,point:[-131.6405,424.4124,-86.5143],title:['Tam yırtık','Complete tear'],
      text:['Kopan uçlar geri çekilir ve bağın sürekliliği kaybolur. Bu örnekte arka çapraz bağ ve iki menisküs sağlamdır.',
        'The torn ends recoil and the ligament loses continuity. The posterior cruciate ligament and both menisci remain intact in this example.']},
    {at:1,point:[-122.7142,416.3001,-59.2531],title:['İnstabilite ve kanama','Instability and bleeding'],
      text:['Yeniden yük bindiğinde tibia öne daha fazla kayabilir. Dizde boşalma hissi olabilir. Eklem içine kanama hızlı şişmeye yol açabilir.',
        'With renewed loading the tibia can slide farther forwards. The knee may give way. Bleeding into the joint can cause rapid swelling.']},
  ],
  build(root,parts){
    const poseACL=ligament(root,parts);
    expose(root,parts);
    const lower=new T.Group();lower.name='Tibial segment';root.add(lower);
    native(lower,parts,key(927),0xe2ccae,1,[394,420],true);
    native(lower,parts,key(910),0xb07969);
    const pcl=native(root,parts,key(906),0xaba594);
    const movement=new T.Matrix4(),f=new V();
    const adjust=warp(pcl,p=>{
      const weight=ramp(p.y,406,434);
      f.copy(p).applyMatrix4(movement);femoral(p);p.lerp(f,1-weight);
    });
    const fill=collection(lower,parts);
    lower.matrixAutoUpdate=false;
    const pose=(t:number)=>{
      tibial(movement,t);
      lower.matrix.copy(movement);lower.matrixWorldNeedsUpdate=true;
      adjust(t);poseACL(t,movement);fill(t);
    };
    pose(0);return pose;
  },
};
