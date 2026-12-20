import * as T from 'three';
import {V,cord,ink,mesh,tissue,oval,glass,calcite,mineral} from './labyrinth.js';
import {arc,neck} from './motion.js';

// Cross-section in the ampullary tangent frame. The ridge at the base and
// the attachment at the roof stay fixed as the central gel bows downstream.
export function sensor(parent,detail=false) {
  const group=new T.Group();
  parent.add(group);
  const base=tissue(0xc97b56),nerve=tissue(0xf6bd6b);
  oval(group,V(0,-.275,0),[.157,.107,.197],base,'ampulla');
  oval(group,V(0,-.217,0),[.141,.045,.191],nerve,'ampulla');
  const bud=tissue(0xffe1a3),tip=ink(0xfdf4cd);
  const cells=[];
  for(let i=-6;i<=6;i++){
    const x=i*.019,y=-.213-.025*(i/6)**2,z=.059+.041*Math.cos(i);
    const hair=new T.Group();
    hair.position.set(x,y,z);
    group.add(hair);
    oval(hair,V(0,.018,0),[.009,.03,.012],bud);
    if(detail){
      for(let j=-1;j<=1;j++)
        cord(hair,[[j*.007,.043,0],[j*.006,.066,0],[j*.005,.099+j*.009,0]],.0025,tip,6);
      cord(group,[[x*.4,-.352,.018],[x*.72,-.271,z],[x,y,z]],.0046,bud,7);
    }
    cells.push(hair);
  }
  const liquid=tissue(0x8bcab8,{emissive:0x102923,transparent:true,opacity:.68,depthWrite:false});
  const sail=mesh(group,new T.SphereGeometry(1,48,52),liquid,'cupula');
  sail.renderOrder=6;
  const lines=[];
  for(let j=-4;j<=4;j++){
    const points=Array.from({length:33},(_,i)=>{
      const u=i/32;
      return [j*.012*(.18+Math.sin(Math.PI*u)),u*.547-.188,.047+.043*Math.sin(Math.PI*u)-j*j*.002];
    });
    const line=cord(group,points,j===-4||j===4?.0048:.0018,
      ink(Math.abs(j)===4?0xc2fff7:0x75ccbf),36,'cupula');
    lines.push(line);
  }
  const deform=[sail,...lines].map(obj=>{
    const a=obj.geometry.attributes.position;
    // Spread the cupula from the crista to both sidewalls and roof.
    // The basal indentation accommodates the sensory crest.
    if(obj===sail)for(let i=0;i<a.count;i++){
      const z=.364*a.getZ(i), y=.364*a.getY(i);
      const ridge=Math.sqrt(Math.max(0,1-(z/.238)**2));
      a.setXYZ(i,.061*a.getX(i),y<0?y*(1-.501*ridge):y,z);
    }
    const rest=a.array.slice();
    obj.frustumCulled=false;
    return bend=>{
      for(let i=0;i<a.count;i++){
        const y=rest[i*3+1],z=rest[i*3+2];
        const wall=Math.max(0,1-(y*y+z*z)/.364**2);
        const crest=T.MathUtils.smoothstep(y,-.184,.064);
        a.setX(i,rest[3*i]+bend*wall*crest);
      }
      a.needsUpdate=true;
      obj.geometry.computeVertexNormals();
    };
  });
  if(!detail){
    group.position.copy(arc(neck));
    group.rotation.z=neck;
  }
  return {group,update(response){
    const bow=.214*response;
    for(const f of deform)f(bow);
    for(const hair of cells)hair.rotation.z=-.74*response;
    return V(bow*.90,.084,.079);
  }};
}

function windowFrame(parent,key){
  const lens=new T.Group();
  parent.add(lens);
  const disc=mesh(lens,new T.CircleGeometry(.574,80),ink(0x0a2030),key);
  disc.position.z=-.39;
  const frame=mesh(lens,new T.RingGeometry(.568,.581,80),ink(0x8ac9ce),key);
  frame.position.z=.215;
  return lens;
}

// Profile of the utricular sensory epithelium, gelatinous layer and
// crystal bed. This window is tied to the macula, never to the duct.
export function maculaWindow(parent,affected,opacity) {
  const lens=windowFrame(parent,'utricle');
  const membrane=glass(0xc5fff5,opacity,1.45);
  const soma=tissue(0xd68962),support=tissue(0x8f5b70),hair=tissue(0xffe7a4);
  const nucleus=tissue(0x7f4352),mem=tissue(0xa1dfc6,{transparent:true,opacity:.65});
  oval(lens,V(0,-.241,0),[.488,.207,.122],support);
  oval(lens,V(0,.084,.018),[.534,.111,.165],membrane);
  const bed=x=>.117-.134*x*x;
  cord(lens,Array.from({length:25},(_,i)=>[(i-12)*.044,bed((i-12)*.044),.043]),.014,mem);
  for(let i=-5;i<=5;i++){
    const x=i*.083,y=-.146-.15*x*x;
    oval(lens,V(x,y,.124),[.038,.117-.07*x*x,.04],soma);
    oval(lens,V(x,y-.035,.156),[.019,.031,.016],nucleus);
    for(let j=-1;j<=1;j++){
      const a=x+j*.014;
      cord(lens,[[a,y+.086,.124],[a,.019-.11*x*x,.118],[a+.009,bed(x)-.019+j*.011,.117]],.005,hair,6);
    }
    const part=mesh(lens,mineral,calcite);
    part.scale.set(.049,.059,.049);
    part.position.set(x,.173-.13*x*x,.09);
    part.rotation.set(i*.714,.191,.234*Math.cos(i));
  }
  for(let i=0;i<13;i++){
    if(affected&&i>=6)continue;
    const k=i<8?i-3.5:i-10;
    const part=mesh(lens,mineral,calcite);
    part.scale.set(.054,.06,.049);
    part.position.set(.106*k,(i<8?.251:.339)-.003*k*k,.064);
    part.rotation.set(i*.492,-.134,.374*Math.cos(i*4.1));
  }
  return lens;
}

export function closeup(parent,opacity){
  const lens=windowFrame(parent,'cupula');
  const edge=tissue(0x78c9bf);
  const wall=glass(0x69ebda,opacity);
  const width=x=>.192+.173*Math.exp(-((x/.32)**2));
  for(const sign of [-1,1]){
    for(const r of [0,.032]){
      const pts=Array.from({length:51},(_,i)=>{
        const x=(i-25)*(r?.02071:.02136);
        return [x,sign*(width(x)+r),0];
      });
      cord(lens,pts,r?.016:.009,r?edge:ink(0xbcfff6),56,'ampulla');
    }
  }
  const points=[],tri=[];
  for(let i=0;i<=64;i++)for(let j=0;j<=32;j++){
    const a=Math.PI*j/32,x=(i/32-1)*Math.sqrt(.572**2-(.204*Math.cos(a))**2),r=width(x),k=i*33+j;
    points.push(x,r*Math.cos(a),-r*Math.sin(a));
    if(i&&j)tri.push(k-34,k-1,k,k-34,k,k-33);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setIndex(tri);
  g.computeVertexNormals();
  mesh(lens,g,wall,'ampulla');
  const panel=sensor(lens,true);
  const stream=ink(0xbbeef2);
  stream.transparent=true;
  const trails=[];
  for(let i=0;i<8;i++)trails.push(oval(lens,V(),[1,1,1],stream));
  return {lens,update(response,flow,travel){
    stream.opacity=Math.min(.94,Math.abs(flow)*1.5);
    for(const [i,o] of trails.entries()){
      const t=(travel*.76+i*.618)%1;
      const y=(i%4-1.3)*.071;
      const x=(i>3?.126:-.504)+t*.393;
      o.position.set(x+.215*response*(1-Math.abs(x/.52)),y,.16);
      o.scale.set(.056*Math.sin(t*Math.PI),.006,.006);
      o.visible=stream.opacity>.01;
    }
    return panel.update(response);
  }};
}
