import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const tau=2*Math.PI;
const {sin,cos}=Math;
const unit=new T.SphereGeometry(1,16,12);
const vec=(...xyz)=>new T.Vector3(...xyz);
const outline=(angle,depth=0,z=0)=>vec((1.42+depth)*cos(angle),(.925+depth)*sin(angle),z);

// The flexor and extensor beds are schematic. Their deep fascia, both cortices
// and the interosseous membrane share one fixed frame at every disease stage.
export function makeSection(variant) {
  const group=new T.Group(), pigments=[], dynamic=[];
  const targets={capillary:vec(),fluid:vec(),fibrosis:vec()};
  function paint(rgb,grey,options={}) {
    const material=new T.MeshStandardMaterial({color:rgb,roughness:.56,...options});
    pigments.push({material,rgb,grey});
    return material;
  }
  function add(name,geometry,material) {
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;
    group.add(mesh);
    return mesh;
  }
  const matrix=new T.Matrix4(),spin=new T.Quaternion(),axis=vec(0,0,1),size=vec();
  function cluster(name,count,material,geometry=unit) {
    const mesh=new T.InstancedMesh(geometry,material,count);
    mesh.name=name;
    mesh.frustumCulled=false;
    group.add(mesh);
    return (i,p,x,y,z,angle=0)=>{
      mesh.setMatrixAt(i,matrix.compose(p,spin.setFromAxisAngle(axis,angle),size.set(x,y,z)));
      if(i===count-1)mesh.instanceMatrix.needsUpdate=true;
    };
  }
  // The mobile tissue is generated between two concentric ellipses. Move its
  // inner and outer margins separately so fluid only expands the superficial bed.
  function band(name,material,profile) {
    const points=[],end=[],indices=[],rows=profile.length,steps=112;
    for(let i=0;i<=steps;i++) {
      for(let j=0;j<rows;j++){
        const [depth,z,change=0]=profile[j];
        const a=tau*i/steps,idx=i*rows+j;
        points.push(...outline(a,depth,z).toArray());
        end.push(...outline(a,depth+change,z).toArray());
        if(i<steps&&j<rows-1)indices.push(idx,idx+1,idx+rows,idx+rows,idx+1,idx+rows+1);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    geo.morphAttributes.position=[new T.Float32BufferAttribute(end,3)];
    const mesh=add(name,geo,material);
    dynamic.push(mesh);
    return mesh;
  }
  const base=add('Deep fascia',new T.CylinderGeometry(1,1,.52,96).rotateX(Math.PI/2),paint(0x986879,0x626262));
  base.scale.set(1.42,.925,1);
  base.position.z=-.3;
  const fascia=paint(0xffd9c1,0xc2c2c2,{side:T.DoubleSide});
  band('Fascial margin',fascia,[[-.035,0],[0,.025],[.012,.015],[.012,-.56]]);
  const beds=[
    [-.11,.39,1.2,.418,.04],[-.94,.12,.389,.36,-.45],[.91,.33,.37,.313,-.52],
    [-.81,-.41,.435,.226,-.4],[-.28,-.495,.36,.292,.32],[.25,-.512,.34,.313,-.32],
    [.86,-.364,.425,.225,.405],[1.195,.004,.148,.318,-.22],[-.08,.1,.45,.174,.018],
  ];
  const thin=cluster('Muscle envelopes',beds.length,paint(0xf8b2a1,0x989898));
  const tissue=[paint(0xc55e68,0x666666),paint(0xa84860,0x505050),paint(0xae526d,0x606060)];
  const fascicles=cluster('Fascicles',beds.length*29,paint(0xe6817d,0x7e7e7e),new T.IcosahedronGeometry(1,0));
  beds.forEach(([x,y,w,h,a],i)=>{
    thin(i,vec(x,y,-.028),w+.017,h+.014,.117,a);
    const lobe=add('Muscle belly '+i,unit,tissue[i%3]);
    lobe.scale.set(w,h,.134);
    lobe.position.set(x,y,-.022);
    lobe.rotation.z=a;
    for(let j=0;j<29;j++){
      const radius=Math.sqrt((j+.4)/30)*.9,dx=w*radius*cos(j*2.4),dy=h*radius*sin(j*2.4);
      fascicles(i*29+j,vec(x+dx*cos(a)-dy*sin(a),y+dy*cos(a)+dx*sin(a),-.024+.134*Math.sqrt(1-radius*radius)),.025,.014,.01,j*.39);
    }
  });
  const membrane=add('Interosseous membrane',new T.BoxGeometry(1.33,.049,.065),fascia);
  membrane.position.set(.04,-.1,.11);
  membrane.rotation.z=.11;
  const cortical=paint(0xffecd3,0xf1f1f1),marrow=paint(0xa86349,0x676767);
  for(const [name,x,y,r,theta] of [['Radius',-.623,-.168,.221,.34],['Ulna',.706,-.031,.231,-.7]]){
    for(const [relative,mat] of [[1,cortical],[.57,marrow]]) {
      const shell=new T.CylinderGeometry(r*relative,r*relative,.74,48).rotateX(Math.PI/2);
      const pos=shell.attributes.position;
      for(let i=0;i<pos.count;i++){
        const X=pos.getX(i),Y=pos.getY(i);
        const factor=1+.095*sin(3*Math.atan2(Y,X)+theta);
        pos.setXY(i,X*factor,Y*factor*.91);
      }
      shell.computeVertexNormals();
      add(name+(relative===1?' cortex':' marrow'),shell,mat).position.set(x,y,relative===1?-.19:-.185);
    }
  }
  for(const [x,y,r,colour] of [[-.985,.275,.057,0xbd374e],[.614,.299,.062,0xbd374e],[.75,.321,.078,0x336fbd]]){
    add('Vascular wall',new T.TorusGeometry(r,.012,8,24),fascia).position.set(x,y,.145);
    add('Patent lumen',new T.CircleGeometry(r,24),paint(colour,0x343434)).position.set(x,y,.143);
  }

  const interstitium=paint(0x956447,0x606060,{side:T.DoubleSide});
  band('Interstitial space',interstitium,[[.005,-.021],[.295,-.021,.435],[.295,-.55,.435],[0,-.55]]);
  const skin=paint(0xba8790,0xbcbcbc,{side:T.DoubleSide,transparent:true});
  band('Dermis',skin,[[.266,.027,.435],[.322,.049,.435],[.361,.004,.435],[.361,-.53,.435],[.281,-.55,.435]]);
  const amber=paint(0xf9bc65,0xb0b0b0),ochre=paint(0xe99c5a,0x979797);
  const outer=cluster('Superficial fat lobules',43,amber),inner=cluster('Deep fat lobules',35,ochre);
  const web=[],vessels=[];
  const septa=cluster('Connective tissue septa',32,paint(0xf6d0a2,0xcecece,{transparent:true,opacity:.47}));
  function strand(list,points,r){
    list.push(new T.TubeGeometry(new T.CatmullRomCurve3(points),points.length*2,r,6,false));
  }
  // Late collagen tracks cross the interlobular spaces rather than the muscle.
  for(let i=0;i<37;i++){
    const a=i*tau/37;
    strand(web,Array.from({length:10},(_,j)=>outline(a+.045*sin(j*.8+i)+.017*j,.018+j*.077,.134+.019*sin(i+j))),.012+.005*(i%3));
  }
  for(let i=0;i<4;i++){
    strand(web,Array.from({length:145},(_,j)=>outline(j*tau/144,.125+i*.149+.072*sin(j*tau/12+i),.143+.014*sin(j))),.012);
  }
  const collagen=add('Late fibrous septa',mergeGeometries(web),paint(0xffedd2,0xfdfdfd,{transparent:true}));
  const capillary=paint(0x41ce94,0x434343);
  // A magnified in-plane segment of an initial lymphatic leading to a collector.
  const path=u=>outline(.64+1.62*u,.141,.194);
  strand(vessels,Array.from({length:28},(_,i)=>path(i/27)),.046);
  for(const u of [.27,.56,.85]){
    const a=.64+1.62*u;
    strand(vessels,[outline(a-.13,.029,.165),outline(a-.076,.065,.181),path(u)],.027);
  }
  add('Initial lymphatic',mergeGeometries(vessels),capillary);
  add('Blind tip',new T.SphereGeometry(.046,14,10),capillary).position.copy(path(0));
  targets.capillary.copy(path(.56));
  const dots=cluster('Drainage tracers',13,paint(0xf5ffff,0xffffff));
  let prior=-1,lastMono;
  function update({t=0,edema=0,fibrosis=0,mono=false,glass=.7}={}) {
    const e=edema*variant,late=fibrosis*variant;
    skin.opacity=.26+.74*glass;
    collagen.visible=late>0;
    collagen.material.opacity=late;
    if(lastMono!==mono){
      for(const p of pigments)p.material.color.setHex(mono?p.grey:p.rgb);
      lastMono=mono;
      prior=-1;
    }
    if(prior!==e){
      for(const part of dynamic)part.morphTargetInfluences[0]=e;
      interstitium.color.setHex(mono?0x606060:0x956447).lerp(new T.Color(mono?0x313131:0x1987ac),e);
      for(const [build,count,offset,move] of [[inner,35,.074,.077],[outer,43,.211,.373]]){
        for(let i=0;i<count;i++){
          const a=i*tau/count+.042;
          const w=tau/count*.52*Math.hypot((1.42+offset)*sin(a),(.925+offset)*cos(a));
          build(i,outline(a,offset+move*e+.011*sin(i*4)+e*.084*sin(i*7.5),.013),.068+.01*cos(i*1.81),w,.092,a);
        }
      }
      for(let i=0;i<32;i++){
        const a=tau*(i+.38)/32,slant=.056*cos(i*13);
        const edge=outline(a+slant,.274+.435*e,.029);
        const start=outline(a,.004,.029);
        septa(i,start.clone().lerp(edge,.5),edge.distanceTo(start)*.5,.01,.005,Math.atan2(edge.y-start.y,edge.x-start.x));
      }
      targets.fluid.copy(outline(-.69,.142+.217*e,.12));
      targets.fibrosis.copy(outline(2.78,.145+.237*e,.145));
      prior=e;
    }
    for(let i=0;i<13;i++){
      const u=(i/13+t*(variant ? .46 : 2.65))%1;
      const radius=.027*Math.min(1,32*u,32*(1-u));
      const p=path(u);
      p.z+=.045;
      p.y+=Math.max(0,1-18*u)*.095;
      dots(i,p,radius,radius,radius);
    }
  }
  update();
  return {group,targets,update};
}
