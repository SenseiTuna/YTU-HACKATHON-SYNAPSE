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

export function sweep(curve,front=false,steps=90) {
  return grid(steps,64,(u,v)=>{
    const [x,r]=curve(u);
    const a=v*Math.PI;
    return [x,r*Math.cos(a),r*Math.sin(a)*(front?1:-1)];
  });
}
export const strip=(inner,outer,sign,z=0)=>grid(118,4,(u,v)=>{
  const [x,y]=inner(u),[a,b]=outer(u);
  return [x+(a-x)*v,sign*(y+(b-y)*v),z+.042*Math.sin(Math.PI*v)];
});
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

const vertexShader=`
  varying vec3 p,N;
  varying vec2 st;
  void main(){
    p=position;
    N=normalMatrix*normal;
    st=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;
// All pigments are mixed in display space, including highlights in monochrome mode.
const fragmentShader=`
  varying vec3 p,N;
  varying vec2 st;
  uniform vec3 col;
  uniform sampler2D grain;
  uniform float mono, opacity, cloud, glass;
  void main(){
    vec3 norm=normalize(N);
    if(norm.z<0.)norm=-norm;
    vec3 c=col;
    float alpha=opacity;
    vec4 g=texture2D(grain,.109*p.xy+.049*p.zz);
    vec4 h=texture2D(grain,.288*p.xy+.129*p.zz+.086*g.r);
    float f=dot(g-.5,vec4(.18,.14,.19,.10))+.09*(h.b-.5);
    float rim=pow(max(0.,1.-norm.z),1.36);
    vec3 l=normalize(vec3(-.43,.68,.73));
    float spec=pow(max(0.,dot(norm,normalize(l+vec3(0.,0.,1.)))),27.);
    #ifdef CUP
      float d=length(vec2(p.x-1.09,p.y))/11.;
      c=mix(vec3(.054,.062,.134),c,smoothstep(.20,1.12,d));
      c*=.59+.42*smoothstep(-11.,0.,p.x);
      c*=.9+.1*cos(6.*g.r);
    #endif
    #ifdef IRIS
      float lines=sin(st.y*163.+g.g*2.)+cos(st.y*257.+h.r*1.4);
      c*=.50+.14*lines+.32*g.g;
      c*=.53+.54*smoothstep(.02,.45,st.x);
      c+=vec3(.46,.20,.04)*smoothstep(.37,.74,h.g)*exp(-10.*abs(st.x-.32));
    #endif
    #ifdef VITREOUS
      c+=vec3(.07,.36,.48)*rim;
      alpha*=.071+glass*(.25+rim*.83+.15*spec);
      f*=.15;
    #endif
    #ifdef CLEAR
      alpha*=.23+.81*rim+.23*spec;
      c+=vec3(.31,.39,.4)*rim;
      f*=.27;
    #endif
    #ifdef LENS
      float edge=abs(2.*st.y-1.);
      float layer=length(vec2((st.y-.5)*2.,2.*st.x-1.));
      c*=.86+.036*cos(41.*layer+g.b)+.09*g.g;
      alpha*=.36+.40*edge+.21*layer;
      f*=.32;
    #endif
    #ifdef NUCLEUS
      vec2 local=st*2.-1.;
      float r=length(local);
      float packedDensity=dot(g,vec4(.21,.13,.15,.11))+dot(h,vec4(.28,.22,.32,.27));
      float edge=1.-smoothstep(.42+.20*cloud,.96,r+.068*(g.r-.5));
      float density=clamp((.60+.65*packedDensity)*cloud,0.,1.);
      c=mix(vec3(.89,.82,.64),vec3(1.,.71,.31),cloud*.86);
      c*=.77+.32*packedDensity+.035*cos(r*59.+g.g);
      alpha=edge*density;
      f*=.48;
    #endif
    c*=.76+.23*max(-.53,dot(norm,l))+f;
    c+=vec3(.21,.36,.43)*rim+.21*spec;
    gl_FragColor=vec4(mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),mono),alpha);
  }`;

export function palette() {
  const mono={value:0},cloud={value:0},glass={value:0},grain={value:noiseMap()};
  function paint(hex,style,opacity=1){
    const mat=new T.ShaderMaterial({
      uniforms:{col:{value:new T.Color(hex).convertLinearToSRGB()},opacity:{value:opacity},grain,mono,cloud,glass},
      defines:style?{[style]:1}:{},vertexShader,fragmentShader,
      side:T.DoubleSide,transparent:opacity<1,depthWrite:opacity===1,
    });
    mat.forceSinglePass=true;
    return mat;
  }
  return {paint,mono,cloud,glass};
}
