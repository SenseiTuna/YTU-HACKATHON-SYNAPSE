import * as T from 'three';
import {ray,rayHeights,stray,globeX,retinaRadius} from './optics.js';
import {put,grid} from './surface.js';

export const scatterCount=26;

// Build strips in the section plane. The transverse coordinate supplies a
// soft core and a much fainter penumbra independent of screen line width.
function bundle(paths,halfWidth) {
  const pos=[],uv=[],indices=[];
  for(const path of paths){
    const base=pos.length/3;
    path.forEach(([x,y,z],i)=>{
      for(const side of [-1,1]){
        pos.push(x,y+side*halfWidth,z);
        uv.push((x+18)/30,side);
      }
      if(i){
        const n=base+i*2;
        indices.push(n-2,n-1,n,n,n-1,n+1);
      }
    });
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geom.setIndex(indices);
  return geom;
}
const vertexShader=`
  varying vec2 st;
  varying float X;
  void main(){
    st=uv;
    X=position.x;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;
const fragmentShader=`
  varying vec2 st;
  varying float X;
  uniform float mono,cloud,progress,flow;
  void main(){
    float dist=abs(st.y);
    float aa=clamp(fwidth(st.y),.04,.83);
    float gain=.86*exp(-dist*dist/(.034+.46*aa*aa))+.18*exp(-3.4*dist*dist);
    float front=.26+.74*(1.-smoothstep(progress-.06,progress+.06,st.x));
    float pulse=exp(-140.*pow(abs(fract(st.x*1.87-flow)-.5),2.));
    vec3 color=vec3(.95,.99,.70);
    float transmission=1.-.83*cloud*smoothstep(-7.9,-5.72,X);
    float a=gain*front*(.62+.49*pulse)*transmission;
    #ifdef STRAY
      color=vec3(1.,.7,.31);
      a=gain*front*(.25+.42*pulse)*cloud;
    #endif
    #ifdef SPOT
      float d=abs(st.x-.5)*2.;
      float direct=exp(-160.*d*d)*(1.-.67*cloud);
      a=(direct+.67*cloud*exp(-3.2*d*d))*smoothstep(.94,1.02,progress);
      color=mix(color,vec3(1.,.56,.14),cloud);
    #endif
    gl_FragColor=vec4(mix(color,vec3(dot(color,vec3(.2126,.7152,.0722))),mono),a);
  }
`;

export function light(root,palette) {
  const progress={value:0},flow={value:0};
  function beam(defines) {
    const mat=new T.ShaderMaterial({
      uniforms:{progress,flow,mono:palette.mono,cloud:palette.cloud},
      defines,vertexShader,fragmentShader,
      side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    });
    mat.forceSinglePass=true;
    return mat;
  }
  put(root,bundle(rayHeights.map(ray),.194),beam({}),null,7);
  const offAxis=Array.from({length:scatterCount},(_,i)=>stray(i,scatterCount));
  put(root,bundle(offAxis,.174),beam({STRAY:1}),null,8);
  const spot=grid(64,10,(u,v)=>{
    const a=(u-.5)*1.22,r=retinaRadius-.48+.59*v;
    return [globeX+r*Math.cos(a),r*Math.sin(a),.089];
  });
  put(root,spot,beam({SPOT:1}),null,10);
  return view=>{
    progress.value=view.travel*1.10;
    flow.value=view.t*8.1;
  };
}
