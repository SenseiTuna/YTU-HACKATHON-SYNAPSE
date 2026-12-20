import * as T from 'three';
import {arc,radial,neck,width,grains,grainAt,ease} from './motion.js';

export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const {sin,cos,PI}=Math;
export const path=points=>new T.CatmullRomCurve3(points.map(p=>p.isVector3?p:V(...p)));
export const ink=color=>new T.MeshBasicMaterial({color});
export const tissue=(color,extra={})=>new T.MeshPhongMaterial({
  color,shininess:32,specular:0x344455,side:T.DoubleSide,...extra});
export function mesh(parent,geo,material,key) {
  const obj=new T.Mesh(geo,material);
  if(key)obj.userData.part=key;
  parent.add(obj);
  return obj;
}
const unit=new T.SphereGeometry(1,48,32);
export function oval(parent,position,scale,material,key) {
  const obj=mesh(parent,unit,material,key);
  obj.scale.fromArray(scale);
  obj.position.copy(position);
  return obj;
}
export function cord(parent,pts,r,material,n=32,key) {
  return mesh(parent,new T.TubeGeometry(path(pts),n,r,6,false),material,key);
}

// A thin optical membrane with two specular lobes and a translucent core.
// Anatomical surfaces retain a rim at the highest transparency setting.
export function glass(color,opacity,accent=1,join=0) {
  return new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false,
    uniforms:{tint:{value:new T.Color(color)},opacity,gain:{value:accent},join:{value:join}},
    vertexShader:`
      varying vec3 norm;
      varying vec2 st;
      void main(){
        norm=normalMatrix*normal; st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec3 tint;
      uniform float opacity,gain,join;
      varying vec3 norm;
      varying vec2 st;
      void main(){
        vec3 n=normalize(norm);
        float edge=pow(1.-abs(n.z),2.4);
        float spec=pow(abs(dot(n,normalize(vec3(-.28,.52,.83)))),69.);
        float sheen=pow(abs(dot(n,normalize(vec3(.55,.66,.51)))),21.);
        float grain=.045*sin(st.y*365.+sin(st.x*43.))+.038*cos(st.y*213.+cos(st.x*113.));
        vec3 c=tint*(.5+grain+.33*abs(n.y)+.81*edge)+vec3(.66*spec+.18*sheen+.34*edge);
        float a=gain*(.048+.45*edge+.3*spec+.09*sheen+opacity*(.38+.23*edge));
        float end=join>0.?smoothstep(0.,join,min(st.x,1.-st.x)):1.;
        gl_FragColor=vec4(c,clamp(a*end,0.,.98));
        #include <colorspace_fragment>
      }`
  });
}

// A local radial frame built from the exact plane normal keeps even the
// narrow ducts untwisted. The variable radius gives each duct one ampulla.
function duct(parent,at,radius,normal,material,key) {
  const n=162,m=32,verts=[],uv=[],tri=[];
  const wall=(s,phi,f=1)=>{
    const tangent=at(Math.min(1,s+.0001)).sub(at(Math.max(0,s-.0001))).normalize();
    const r=radius(s)*f;
    return at(s).addScaledVector(tangent.cross(normal),cos(phi)*r).addScaledVector(normal,sin(phi)*r);
  };
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const k=i*(m+1)+j;
    verts.push(...wall(i/n,j/m*2*PI).toArray());
    uv.push(i/n,j/m);
    if(i&&j)tri.push(k-m-2,k-1,k,k-m-2,k,k-m-1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(tri);
  g.computeVertexNormals();
  const shell=mesh(parent,g,material,key);
  shell.renderOrder=4;
  const fibre=new T.LineBasicMaterial({color:material.uniforms.tint.value,transparent:true,opacity:.24,depthWrite:false});
  for(let j=0;j<6;j++){
    const pts=Array.from({length:n+1},(_,i)=>wall(i/n,j*PI/3+.086*sin(i*.04+j),.96));
    const rim=new T.Line(new T.BufferGeometry().setFromPoints(pts),fibre);
    rim.renderOrder=5;
    parent.add(rim);
  }
  return shell;
}

export const junction=V(0,1.012,0);
const anterior=path([[0,.17,.45],[0,.43,.924],[0,.69,1.435],[0,1.24,1.826],
  [0,1.998,1.725],[0,2.49,1.197],[0,2.55,.492],[0,2.182,-.041],[0,1.48,-.145],junction]);
const lateral=path([[.056,0,.536],[.324,0,1.154],[.542,0,1.655],[.966,0,1.868],
  [1.437,0,1.648],[1.658,0,1.016],[1.483,0,.54],[1.061,0,.262],[.42,0,.145]]);
const arch=new T.CubicBezierCurve3(arc(2.88),V(1.152,1.71,0),V(.112,1.741,0),junction);
export function posterior(u){
  return u<=.77?arc(-1.165+u*4.045/.77):arch.getPoint((u-.77)/.23);
}
export const centrelines=[posterior,u=>anterior.getPoint(u),u=>lateral.getPoint(u)];

function crystalShape(){
  // Faceted calcite with a prismatic waist and a tapered end at each pole.
  const pts=[],indices=[];
  for(const [i,[x,r]] of [[-1,.14],[-.58,.72],[.53,.69],[1,.21]].entries()){
    for(let j=0;j<6;j++){
      const a=j*PI/3;
      pts.push(x,r*cos(a),r*sin(a));
      const p=i*6+j,q=i*6+(j+1)%6;
      if(i)indices.push(p-6,q-6,p,q-6,q,p);
    }
  }
  for(let i=1;i<5;i++)indices.push(0,i+1,i,18,18+i,19+i);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  g.setIndex(indices);
  const flat=g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}
export const mineral=crystalShape();
export const calcite=tissue(0xffda76,{specular:0xfffbdd,shininess:16,emissive:0x9d5108});
function utricle(root,opacity,affected) {
  const shell=glass(0x6fe7d9,opacity);
  const body=oval(root,V(.025,.04,.13),[.705,.482,.806],shell,'utricle');
  body.rotation.y=-.39;
  body.renderOrder=4;
  oval(root,V(-.18,-.433,.539),[.301,.296,.315],glass(0x95aadc,opacity,.8));
  const patch=new T.Group();
  root.add(patch);
  patch.position.set(.035,-.051,.225);
  patch.rotation.set(.188,-.338,-.154);
  oval(patch,V(0,-.144,0),[.488,.098,.457],tissue(0xae7951),'utricle');
  oval(patch,V(0,-.031,0),[.48,.059,.455],tissue(0xf1ca8b),'utricle');
  const cilia=new T.InstancedMesh(unit,tissue(0xf7c997),30);
  const crystals=new T.InstancedMesh(mineral,calcite,affected?57-grains.length:57);
  crystals.userData.part='utricle';
  patch.add(cilia,crystals);
  const obj=new T.Object3D();
  // Remove the same seven from the affected patch that are shown lying
  // free in the posterior duct. Neither population is emitted over time.
  const rows=Array.from({length:57},(_,i)=>{
    const a=i*2.39996,r=Math.sqrt((i+.5)/57);
    return {a,r,i};
  }).sort((a,b)=>a.r*cos(a.a)-b.r*cos(b.a));
  for(let index=0;index<crystals.count;index++){
    const {a,r,i}=rows[index];
    obj.position.set(.436*r*cos(a),.058-.046*r*r,.395*r*sin(a));
    obj.rotation.set(i*2,.9*sin(i*17),.46*cos(i*6.2));
    const k=.055+.01*sin(i*3.48);
    obj.scale.set(k,k*.87,k);
    obj.updateMatrix();
    crystals.setMatrixAt(index,obj.matrix);
  }
  for(let i=0;i<cilia.count;i++){
    const a=i*2*PI/cilia.count;
    obj.position.set(.404*cos(a),-.094,.381*sin(a));
    obj.rotation.set(0,0,.1*cos(a));
    obj.scale.set(.023,.086,.024);
    obj.updateMatrix();
    cilia.setMatrixAt(i,obj.matrix);
  }
  return patch;
}

export function buildLabyrinth(root,affected,opacity){
  const patch=utricle(root,opacity,affected);
  const mint=glass(0x4ef4db,opacity,1.19,.05);
  const sky=glass(0x61baff,opacity,.92,.059);
  const violet=glass(0xbb97ff,opacity,.93,.066);
  const bulge=(u,k)=>.155+.119*Math.exp(-(((u-k)/.060)**2));
  duct(root,posterior,u=>width(Math.min(2.88,-1.165+u*4.045/.77)),V(0,0,1),mint,'posterior');
  duct(root,centrelines[1],u=>bulge(u,.112),V(1,0,0),sky);
  duct(root,centrelines[2],u=>bulge(u,.103),V(0,1,0),violet);
  duct(root,u=>V(0,.318+u*.705,0),u=>.201+.036*cos(u*PI*2),V(0,0,1),glass(0x73d2e3,opacity,.93,.25));
  oval(root,junction,[.207,.268,.2],glass(0x74cce6,opacity,.87));
  for(const [j,u] of [[1,.112],[2,.103]]){
    const p=centrelines[j](u);
    const ridge=oval(root,p,[.192,.036,.212],tissue(0x6bc5b6,{transparent:true,opacity:.6}));
    const d=centrelines[j](u+.005).sub(p).normalize();
    ridge.quaternion.setFromUnitVectors(V(0,1,0),d);
    const crista=oval(root,p,[.145,.049,.088],tissue(0xf2b080));
    crista.quaternion.copy(ridge.quaternion);
    crista.position.add(V(0,0,-.169).applyQuaternion(ridge.quaternion));
  }
  // A small bundle of vestibular afferents approaches the crista from
  // outside. It never enters the fluid path.
  const nerve=tissue(0xd1976d);
  for(let i=0;i<9;i++){
    const k=(i-4)*.018;
    const base=arc(neck).addScaledVector(radial(neck),.334).add(V(k,0,k));
    cord(root,[base,[.15+k,-.998,-.18],[-.272+k,-.764,-.574],
      [-.59+k,-.728,-.776],[-.76,-.715+k,-.94]],.012,nerve);
    cord(root,[[.1+k,-.223,.132],[-.372,-.46+k,-.328],
      [-.628,-.674+k,-.85],[-.76,-.715+k,-.94]],.013,nerve);
  }
  const particles=grains.map(()=>mesh(root,mineral,calcite,'otoconia'));
  for(const grain of particles)grain.visible=affected;
  const streams=[];
  const traces=tissue(0xc4fff6,{emissive:0x448584,transparent:true,depthWrite:false});
  for(let i=0;i<19;i++){
    streams.push(oval(root,V(),[1,1,1],traces,'endolymph'));
  }
  return {
    patch,particles,
    move({theta},flow,travel){
      for(const [i,obj] of particles.entries()){
        obj.position.copy(grainAt(i,theta));
        obj.rotation.set(i*5.41+theta,cos(i*7)*.44,theta+i*.56);
        obj.scale.setScalar(grains[i][2]);
      }
      traces.opacity=Math.min(.97,1.8*Math.abs(flow));
      streams.forEach((dash,i)=>{
        const x=(travel*.233+i*.38197)%1;
        const a=-.478+3.23*x;
        dash.position.copy(arc(a)).addScaledVector(radial(a),-.044+.063*sin(i*4.4));
        dash.position.z=.06*cos(i*28);
        dash.rotation.z=a;
        dash.scale.set((.038+.077*Math.abs(flow))*ease(x,0,.06)*ease(1-x,0,.06),.011,.014);
        dash.visible=traces.opacity>.014;
      });
    }
  };
}
