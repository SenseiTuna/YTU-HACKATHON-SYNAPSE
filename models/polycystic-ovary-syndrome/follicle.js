import * as T from 'three';
import {center, cumulusAngle, ease, oocyteAt, stigma, tau} from './cycle.js';
import {surface,tint,blend} from './tissue.js';

const fluid=tint(0x356680), deep=tint(0x103451), glint=tint(0x68a0ad);
const wall=tint(0xffddad), theca=tint(0xbd6c78), basal=tint(0x803859);
const clot=tint(0x642637), lutein=tint(0xffae35), pale=tint(0xffe88a);
const tauOffset=(u,gap)=>stigma+tau*u+gap*(1-2*u)**9;
const shades=[fluid,fluid,glint,fluid,deep,wall,wall,theca,wall,theca,basal];
const profile=[
  [.001,-.59],[.35,-.49],[.60,-.32],[.69,-.22],[.735,-.118],
  [.777,-.013],[.801,.070],[.863,.087],[.905,.065],[.951,.04],[1.012,-.003],
];

function smallShape(palette) {
  const group=new T.Group();
  const section=surface(group,palette.material(0,{vertexColors:true,fluid:true}),44,profile.length,'follicles');
  for(let i=0;i<=44;i++){
    const a=tau*i/44;
    const slight=.97+.04*Math.cos(2*a)+.029*Math.cos(3*a)-.018*Math.sin(5*a);
    profile.forEach(([r,z],j)=>section.set(i,j,r*Math.cos(a)*slight,r*Math.sin(a)*slight,z,shades[j]));
  }
  section.finish();
  const sphere=new T.SphereGeometry(1,14,10);
  for (const [x,z,r,c] of [[.634,-.081,.21,0xd5b3a0],[.48,.015,.125,0xffe9b1]]) {
    const mound=new T.Mesh(sphere,palette.material(c));
    mound.position.set(x,.016,z);
    mound.scale.setScalar(r);
    mound.userData.pick='follicles';
    group.add(mound);
  }
  // Mural granulosa, eccentric cumulus and corona share the antral wall.
  const layer=new T.InstancedMesh(new T.SphereGeometry(1,8,5),palette.material(0xf1c396),59);
  const node=new T.Object3D();
  for(let k=0;k<layer.count;k++){
    const a=k*2.4, rim=k<42;
    const width=rim?.045+.009*Math.sin(k):.037;
    const angle=rim?k*tau/42:a;
    const r=rim?.794+.016*Math.cos(k*2.5):.137+.022*Math.sin(k);
    node.position.set((rim?0:.49)+r*Math.cos(angle),r*Math.sin(angle),
      rim?.043+.015*Math.cos(k*1.7):.052+.034*Math.cos(a*3));
    node.scale.set(width,width*1.29,width*.74);
    node.rotation.z=angle;
    node.updateMatrix();
    layer.setMatrixAt(k,node.matrix);
  }
  layer.userData.pick='follicles';
  group.add(layer);
  return group;
}

export function cohort(group,palette,count) {
  const shape=smallShape(palette);
  const follicles=Array.from({length:count},(_,i)=>{
    const unit=shape.clone();
    unit.rotation.z=i*2.40+.73;
    group.add(unit);
    return unit;
  });
  return positions=>positions.forEach(([x,y,r],i)=>{
    follicles[i].position.set(x,y,0);
    // Different depths of interception by the same plane.
    follicles[i].scale.set(r,r*(.965+.034*Math.cos(i*2.4)),r*(.78+.25*Math.cos(i)));
  });
}

// The ovulatory cycle only needs the selected follicle and the adjacent capsule.
// The same continuous surface folds inwards as luteal cells replace the wall.
const layers=[
  // antral r,z,colour · luteal r,z,colour
  [.001,-.35,fluid,.001,-.148,clot],
  [.26,-.316,fluid,.081,-.11,clot],
  [.55,-.232,glint,.178,-.081,basal],
  [.74,-.17,fluid,.294,-.060,clot],
  [.829,-.12,deep,.324,-.028,theca],
  [.86,-.071,deep,.354,.024,lutein],
  [.878,-.013,wall,.403,.104,pale],
  [.898,.024,wall,.497,.140,lutein],
  [.923,.046,theca,.631,.168,lutein],
  [.943,.047,wall,.789,.155,pale],
  [.965,.033,theca,.895,.109,lutein],
  [.982,.02,wall,.940,.052,theca],
  [1.007,-.004,basal,1.007,-.004,basal],
];
const steps=192;
// Perfusion of the folding luteal wall appears only after rupture.
// Each inward branch follows actual vertices of a fold, never a straight
// chord through the remnant antrum.
function lutealVessels(group,palette,body){
  const paths=Array.from({length:13},()=>surface(group,palette.material(0xa44439),15,6,'luteum'));
  const sample=body.mesh.geometry.attributes.position;
  const p=new T.Vector3(),q=new T.Vector3();
  return phase=>{
    paths.forEach((path,k)=>{
      path.mesh.visible=phase>.12;
      if(!path.mesh.visible)return;
      const foot=Math.floor(k*steps/paths.length);
      for(let j=0;j<=15;j++){
        const t=j/15;
        const u=foot+Math.round((3+Math.cos(k)*2)*Math.sin(4*t+k)*t);
        const v=11-(3.7+.83*Math.cos(7*k))*t*phase;
        const row=((u+steps)%steps)*layers.length+Math.floor(v);
        p.fromBufferAttribute(sample,row).lerp(q.fromBufferAttribute(sample,row+1),v%1);
        const r=(.008-.005*t)*phase;
        for(let m=0;m<6;m++){
          const a=tau*m/5;
          path.set(j,m,p.x-r*Math.cos(a)*Math.sin(u*tau/steps),
            p.y+r*Math.cos(a)*Math.cos(u*tau/steps),p.z+r*Math.sin(a)+.003);
        }
      }
      path.finish();
    });
  };
}

export function selectedFollicle(group,palette) {
  const body=surface(group,palette.material(0,{vertexColors:true,fluid:true}),steps,layers.length,'dominant');
  // Cell profiles along the mural layer follow the actual cut and part
  // at the stigma. After rupture, they fold with the luteinising wall.
  const cells=new T.InstancedMesh(new T.SphereGeometry(1,8,5),palette.material(0xffcca0),steps);
  cells.frustumCulled=false;
  group.add(cells);
  const node=new T.Object3D();
  const vascularize=lutealVessels(group,palette,body);
  const coc=complex(group,palette);
  const root=mound(group,palette);
  const spray=droplets(group,palette);
  return lead=>{
    const {radius,gap,luteal,breakdown,growth}=lead;
    const fold=breakdown*.36+luteal*.64;
    body.mesh.userData.pick=luteal>.03?'luteum':'dominant';
    for(let i=0;i<=steps;i++){
      const a=tauOffset(i/steps,gap);
      const wave=a+.041*Math.sin(7*a)+.069*Math.cos(3*a)+.033*Math.sin(5*a);
      const lobe=.41*Math.sin(9*wave)+.20*Math.cos(14*wave)+.17*Math.sin(6*a)+.22*Math.cos(4*wave+1);
      const wrinkle=Math.tanh(lobe*2.05);
      const irregular=.014*Math.cos(5*a)+.016*Math.sin(3*a);
      layers.forEach(([r,z,c,lr,lz,lc],j)=>{
        // Make the crests project into the shrinking cavity, with a scalloped outer rim.
        const inward=.54*wrinkle*Math.min(lr,.425)*Math.min(1,(1.01-lr)*2)
          *(.53+.47*ease(.09,.32,lr));
        const weight=j===0?0:fold;
        const f=r*(1-luteal)+lr*luteal;
        const shift=-inward*weight+irregular*f*(1-growth*.88+fold*1.24);
        const dist=radius*(f+shift+.025*f*weight*Math.sin(7*a));
        const dz=(1-luteal)*z+lz*luteal+wrinkle*.126*weight*Math.sin(lr*Math.PI)*ease(.13,.33,lr);
        const t=tauOffset(i/steps,gap*ease(.742,.898,r))+(1-lr)*weight*.087*Math.cos(4*a);
        const gain=1+weight*(.155*wrinkle+.048*Math.cos(47*a));
        const offset=luteal*radius*(1-lr*lr);
        const px=center[0]+dist*Math.cos(t)-.157*offset;
        const py=center[1]+dist*Math.sin(t)*(1-.105*luteal)+.129*offset;
        body.set(i,j,px,py,radius*dz,blend(c,lc,luteal,gain));
        if(j===7 && i<steps){
          const s=radius*(.011+.004*Math.sin(i*13))*(1+.22*luteal);
          node.position.set(px,py,radius*dz+.004);
          node.scale.set(s*1.58,s,s);
          node.rotation.z=t;
          node.updateMatrix();
          cells.setMatrixAt(i,node.matrix);
        }
      });
    }
    body.finish();
    cells.instanceMatrix.needsUpdate=true;
    vascularize(luteal);
    const cell=oocyteAt(lead);
    root(lead,cell);
    coc(lead,cell);
    spray(lead,cell);
    return cell;
  };
}

// Granulosa mound underneath the cumulus, connected to the mural layer.
function mound(group,palette) {
  const foot=new T.Mesh(new T.SphereGeometry(1,32,18),palette.material(0xcd8b80));
  const granulosa=new T.InstancedMesh(new T.SphereGeometry(1,9,6),palette.material(0xf7c3a2),148);
  const node=new T.Object3D();
  for(let i=0;i<granulosa.count;i++) {
    const u=i/granulosa.count*2-1, v=Math.sqrt(1-u*u), a=i*2.4;
    node.position.set(u,v*Math.cos(a),v*Math.sin(a));
    node.scale.set(.063,.137,.14).multiplyScalar(1+.23*Math.sin(i));
    node.updateMatrix();
    granulosa.setMatrixAt(i,node.matrix);
  }
  granulosa.userData.pick='dominant';
  foot.add(granulosa);
  foot.userData.pick='dominant';
  group.add(foot);
  return ({release,radius,expansion},cell)=>{
    foot.visible=release<.47;
    const a=cumulusAngle(expansion);
    const length=.265+.082*expansion;
    const k=1-ease(.02,.53,release);
    foot.position.set(center[0]+Math.cos(a)*radius*(.945-length),
      center[1]+Math.sin(a)*radius*(.945-length),-.084*radius);
    foot.rotation.z=a;
    foot.scale.set(k*length*radius,k*cell.radius*1.49,k*radius*.147);
  };
}

function complex(group,palette) {
  const unit=new T.Group();
  group.add(unit);
  function sphere(r,hex,alpha=1) {
    const m=palette.material(hex,{gloss:true,transparent:alpha<1});
    m.uniforms.alpha.value=alpha;
    const cell=new T.Mesh(new T.SphereGeometry(r,36,24),m);
    cell.userData.pick='oocyte';
    cell.renderOrder=3;
    unit.add(cell);
    return cell;
  }
  sphere(1,0xffce64);
  sphere(1.106,0xfffbe6,.265);
  // A discontinuous corona keeps the central oocyte visible in section.
  const count=65;
  const corona=new T.InstancedMesh(new T.SphereGeometry(1,10,7),
    palette.material(0xffecd2),count);
  corona.userData.pick='oocyte';
  corona.frustumCulled=false;
  unit.add(corona);
  const transform=new T.Object3D();
  return ({expansion,release},cell)=>{
    unit.position.set(cell.x,cell.y,cell.z);
    unit.rotation.z=-.55*release;
    unit.scale.setScalar(cell.radius);
    for (let i=0;i<count;i++) {
      const a=i*2.4;
      const k=i%3;
      const r=1.16+.142*k+expansion*(.082+.115*k)+.098*Math.sin(4*a);
      transform.position.set(r*Math.cos(a),r*Math.sin(a),.50*Math.sin(a*1.22)-.105);
      transform.scale.setScalar(.205-.026*k+.026*Math.sin(i));
      transform.updateMatrix();
      corona.setMatrixAt(i,transform.matrix);
    }
    corona.instanceMatrix.needsUpdate=true;
    corona.boundingSphere=null;
  };
}

function droplets(group,palette) {
  const geometry=new T.SphereGeometry(1,10,8);
  const mat=palette.material(0x83e8ed,{gloss:true});
  const drops=Array.from({length:15},()=>{
    const mesh=new T.Mesh(geometry,mat);
    group.add(mesh);
    return mesh;
  });
  return ({release},cell)=>drops.forEach((drop,i)=>{
    const p=(release-(i%5)*.047)*1.25;
    drop.visible=p>0 && p<1;
    if (!drop.visible) return;
    const a=stigma+.27*Math.sin(i*1.61);
    const r=.83+p*(.90+.23*Math.sin(i*4));
    drop.position.set(center[0]+r*Math.cos(a),center[1]+r*Math.sin(a)-.16*p*p,cell.z-.08);
    drop.rotation.z=a;
    const w=(.014+.008*Math.sin(i))*Math.sin(Math.PI*p);
    drop.scale.set(2.1*w,w,w);
  });
}
