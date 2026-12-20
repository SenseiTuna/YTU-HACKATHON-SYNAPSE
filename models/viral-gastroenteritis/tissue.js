import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function grid(cols,rows,point) {
  const g=new T.BufferGeometry(),v=[],uv=[],idx=[];
  for(let i=0;i<=cols;i++) for(let j=0;j<=rows;j++) {
    const u=i/cols,w=j/rows;
    v.push(...point(u,w));
    uv.push(u,w);
    const k=i*(rows+1)+j;
    if(i<cols && j<rows)idx.push(k,k+1,k+rows+1,k+1,k+rows+2,k+rows+1);
  }
  g.setIndex(idx);
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}

export const tube=(path,r,n=28)=>new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p))),n,r,8,false);
export const combine=list=>mergeGeometries(list);

export function put(parent,geom,material,id,order=0) {
  const obj=new T.Mesh(geom,material);
  obj.userData.structure=id;
  obj.renderOrder=order;
  parent.add(obj);
  return obj;
}

function noiseMap() {
  let s=236;
  const size=256, pixels=new Uint8Array(size*size*4);
  for(const [band,n] of [7,23,83,256].entries()) {
    const noise=Float32Array.from({length:n*n},()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296));
    const at=(i,j)=>noise[i%n+(j%n)*n];
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const a=x*n/size,b=y*n/size,i=a|0,j=b|0;
      const u=(a-i)**2*(3-2*(a-i)),v=(b-j)**2*(3-2*(b-j));
      pixels[4*(x+y*size)+band]=255*((1-v)*(at(i,j)*(1-u)+at(i+1,j)*u)
        +v*(at(i,j+1)*(1-u)+at(i+1,j+1)*u));
    }
  }
  const tex=new T.DataTexture(pixels,size,size);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;
  tex.needsUpdate=true;
  return tex;
}

export function instances(parent,geometry,count,material,key,order=0) {
  const mesh=new T.InstancedMesh(geometry,material,count);
  mesh.frustumCulled=false;
  mesh.userData.structure=key;
  mesh.renderOrder=order;
  parent.add(mesh);
  const pose=new T.Object3D();
  let i=0;
  const set=(x,y,z,w,h,d,angle=0)=>{
    pose.position.set(x,y,z);
    pose.scale.set(w,h,d);
    pose.rotation.set(0,0,angle);
    pose.updateMatrix();
    mesh.setMatrixAt(i++,pose.matrix);
  };
  const finish=()=>{
    mesh.count=i;
    mesh.instanceMatrix.needsUpdate=true;
    mesh.boundingSphere=null;
    i=0;
  };
  return {mesh,set,finish};
}

export const tau=Math.PI*2;
export const orb=new T.SphereGeometry(1,12,9);
export const fract=x=>x-Math.floor(x);

const vertexShader=`
  varying vec3 p,N;
  varying vec2 st;
  uniform float time;
  #ifdef VILLUS_FORM
    uniform float injury, lengthScale;
  #endif
  void main(){
    vec4 a=vec4(position,1.);
    vec3 n=normal;
    #ifdef USE_INSTANCING
      a=instanceMatrix*a;
      mat3 m=mat3(instanceMatrix);
      n=m*(n/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
    #endif
    #ifdef VILLUS_FORM
      // Common strain map for epithelium, lamina propria, lacteal and blood.
      // Keep the crypt mouths and vessels at the base in register.
      float zeta=clamp(a.y/(.76*lengthScale),0.,1.);
      float loss=injury*smoothstep(0.,1.,zeta);
      float slope=injury*6.*zeta*(1.-zeta)/(.76*lengthScale);
      float sx=1.+.67*loss;
      float sy=1.-loss-a.y*slope;
      n.x/=sx;
      n.y=(n.y-.67*a.x*slope*n.x)/sy;
      a.xy*=vec2(sx,1.-loss);
    #endif
    #ifdef BOWEL
      // One gentle travelling contraction during the segment view only.
      float centre=-3.1+6.2*smoothstep(0.,.21,time);
      float wave=exp(-4.*(a.x-centre)*(a.x-centre))*(1.-smoothstep(.148,.208,time));
      a.yz*=1.-.056*wave;
    #endif
    p=a.xyz;st=uv;
    N=normalMatrix*n;
    gl_Position=projectionMatrix*modelViewMatrix*a;
  }
`;

const fragmentShader=`
  varying vec3 p,N;
  varying vec2 st;
  uniform vec3 pigment;
  uniform sampler2D grain;
  uniform float mono,opacity,glass,time,level,speed;
  void main() {
    vec3 normal=normalize(N);
    if(normal.z<0.)normal=-normal;
    float rim=pow(max(0.,1.-normal.z),1.85);
    vec3 light=normalize(vec3(-.43,.72,.68));
    vec3 c=pigment;
    float alpha=opacity;
    vec2 v=vec2(p.x+.4*p.z,p.y+.36*p.z);
    vec4 g=texture2D(grain,v*.89);
    vec4 b=texture2D(grain,v*vec2(.86,2.36)+g.r*.09);
    float textureDetail=dot(g-.5,vec4(.115,.091,.122,.132))+.103*(b.g-.5);
    float spec=pow(max(0.,dot(normal,normalize(light+vec3(0.,0.,1.)))),29.);
    #ifdef FIBRE
      c*=.92+.08*cos(69.*v.y+5.*g.r+1.7*g.g)+.079*g.a;
    #endif
    #ifdef MUCOSA
      float peak=.5+.5*cos(284.*st.y+4.*g.g);
      c*=.86+.16*peak+.12*b.r;
      c*=.72+.30*smoothstep(-1.15,-.03,p.z);
    #endif
    #ifdef VILLUS
      c*=.71+.29*smoothstep(.0,.53,st.x);
      c*=1.-.16*smoothstep(.25,.51,abs(st.y-.5));
    #endif
    #ifdef EPITHELIUM
      vec2 unit=vec2(st.x*26.+.5*g.r,st.y*32.+.61*g.g);
      unit.y+=.44*mod(floor(unit.x),2.);
      float d=length(fract(unit)-.5);
      c*=1.-.115*smoothstep(.32,.59,d);
      c=mix(c,vec3(.34,.19,.36),.43*(1.-smoothstep(.11,.32,d)));
      c*=.67+.32*smoothstep(.065,.73,st.x);
      c+=vec3(.156,.11,.06)*rim;
    #endif
    #ifdef SHELL
      alpha*=.08+.92*glass;
      c+=vec3(.18,.40,.44)*rim;
    #endif
    #ifdef WATER
      vec4 eddy=texture2D(grain,vec2(v.x*.19-speed,v.y*2.+.16*g.r));
      c+=vec3(.018,.20,.25)*(eddy.r+.4*eddy.b-.5)+.22*rim;
      textureDetail*=.37;
    #endif
    #ifdef WASH
      alpha*=(.18+2.18*glass)*(.1+.90*smoothstep(-.8,1.17,p.y));
    #endif
    #ifdef RESERVE
      float edge=level+.018*sin(8.*p.x+time*23.)+.009*cos(16.*p.x-time*14.);
      c=mix(vec3(.105,.21,.29),c,1.-smoothstep(edge-.012,edge,p.y));
      c+=vec3(.62,.79,.86)*(1.-smoothstep(.004,.022,abs(edge-p.y)));
      c+=.41*rim;
    #endif
    #ifndef SYMBOL
      c*=.744+.265*dot(normal,light)+textureDetail;
      c+=vec3(.18,.33,.37)*rim+.155*spec;
    #endif
    #ifdef SHINE
      c+=.48*spec;
    #endif
    gl_FragColor=vec4(mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),mono),alpha);
  }
`;

export function palette() {
  const shared={mono:{value:0},glass:{value:1},time:{value:0},level:{value:0},
    grain:{value:noiseMap()},speed:{value:0}};
  const stock=new Map();
  function paint(hex,style='',opacity=1){
    const key=hex+style+opacity;
    if(stock.has(key))return stock.get(key);
    const defines={};
    for(const variant of style.split(' ')) if(variant)defines[variant]=1;
    const mat=new T.ShaderMaterial({
      uniforms:{...shared,pigment:{value:new T.Color(hex).convertLinearToSRGB()},opacity:{value:opacity}},
      defines,vertexShader,fragmentShader,side:T.DoubleSide,transparent:opacity<1,depthWrite:opacity===1,
    });
    mat.forceSinglePass=true;
    stock.set(key,mat);
    return mat;
  }
  function update(view,state) {
    shared.mono.value=Number(view.mono);
    shared.glass.value=view.glass;
    shared.time.value=view.t;
    shared.level.value=.292-.566*state.depletion;
    shared.speed.value=state.flow;
  }
  return {paint,update};
}
