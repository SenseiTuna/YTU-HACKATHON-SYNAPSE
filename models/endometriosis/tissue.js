import * as T from 'three';

export const V=T.Vector3, tau=2*Math.PI;
export const spline=points=>new T.CatmullRomCurve3(points.map(p=>new V(...p)),false,'catmullrom',.48);
export const {sin,cos,exp,PI}=Math;

// A continuous rectangular chart. Keep the vertex buffer for moving attachments.
export function patch(n,m,map) {
  const geo=new T.BufferGeometry(), index=[];
  const attr=new T.BufferAttribute(new Float32Array(3*(n+1)*(m+1)),3);
  geo.setAttribute('position',attr);
  const uv=[];
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    uv.push(i/n,j/m);
    if(i<n && j<m){
      const k=j*(n+1)+i;
      index.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1);
    }
  }
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(index);
  geo.redraw=fn=>{
    for(let j=0,k=0;j<=m;j++)for(let i=0;i<=n;i++,k++){
      const p=fn(i/n,j/m);
      attr.setXYZ(k,p.x,p.y,p.z);
    }
    attr.needsUpdate=true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  };
  geo.redraw(map);
  return geo;
}

export function strand(curve,r,n=32,sides=8){
  const frames=curve.computeFrenetFrames(n,false);
  const radii=typeof r==='function'?r:()=>r;
  return patch(n,sides,(u,v)=>{
    const i=Math.round(u*n),a=v*tau,d=radii(u);
    return curve.getPointAt(u).addScaledVector(frames.normals[i],d*cos(a))
      .addScaledVector(frames.binormals[i],d*sin(a));
  });
}

// A tile of independent, repeatable noise bands for the smooth muscle grain,
// tiny specular variations and the finer folds on a cut mucosal surface.
let texture;
function grain(){
  if(texture)return texture;
  const N=256, pixels=new Uint8Array(N*N*4);
  let seed=248;
  for(let i=0;i<pixels.length;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    pixels[i]=seed>>>24;
  }
  texture=new T.DataTexture(pixels,N,N);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}

const vertexShader=`
  varying vec3 N, P;
  varying vec2 st;
  void main(){
    st=uv;
    N=normalMatrix*normal;
    P=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const fragmentShader=`
  varying vec3 N,P;
  varying vec2 st;
  uniform vec3 ink;
  uniform sampler2D noiseMap;
  uniform float glass, alpha, grain, silk, mono, shine, fire;
  void main(){
    vec3 n=normalize(N);
    if(n.z<0.) n=-n;
    vec2 p=P.xy+P.z*vec2(.53,.19);
    vec3 mottling=texture2D(noiseMap,p*.028).rgb-.5;
    vec3 fine=texture2D(noiseMap,p*.36).rgb-.5;
    float fibre=texture2D(noiseMap,vec2(st.x*.096,st.y*.353+mottling.r*.013)).x-.5;
    float relief=grain*(.21*mottling.g+.32*fibre+.21*fine.g);
    n=normalize(n+grain*(fine*.13+mottling*.08));
    vec3 light=normalize(vec3(-.48,.64,.77));
    float lambert=max(0.,dot(n,light));
    float edge=pow(max(0.,1.-abs(n.z)),2.);
    float highlight=pow(max(0.,dot(n,normalize(light+vec3(0.,0.,1.)))),28.);
    float back=pow(max(0.,dot(n,normalize(vec3(.94,.37,.12)))),3.);
    vec3 col=ink*(.52+.69*lambert+relief);
    col+=vec3(.32,.76,.81)*(edge*.14+.14*back);
    col+=vec3(1.,.89,.82)*shine*highlight*(.45+fine.g*.56);
    col+=silk*ink*(.43*edge+.45*fibre+.24*sin(st.y*84.+st.x*6.));
    col+=fire*vec3(.29,.016,.001)*(.68+fibre*.55+mottling.b*.48);
    float opacity=alpha;
    if(glass>=0.){
      col=ink*(.55+edge*.97+highlight*.47)+vec3(.14,.42,.52)*back;
      opacity=glass*(.046+.51*edge+.11*highlight);
    }
    col=mix(col,vec3(dot(col,vec3(.2126,.7152,.0722))),mono);
    gl_FragColor=vec4(col,clamp(opacity,0.,1.));
    #include <colorspace_fragment>
  }`;

export function surfaceKit(group){
  const uniforms={mono:{value:0},noiseMap:{value:grain()}};
  const materials=[], selectable=[];
  function put(name,geo,color,{target,alpha=1,glass=false,shine=.31,grain=.62,silk=0,parent=group,order=0}={}){
    const translucent=glass||alpha<1;
    const material=new T.ShaderMaterial({
      uniforms:{...uniforms,ink:{value:new T.Color(color)},alpha:{value:alpha},grain:{value:grain},
        glass:{value:glass?.7:-1},shine:{value:shine},silk:{value:silk},fire:{value:0}},
      vertexShader,fragmentShader,side:T.DoubleSide,transparent:translucent,depthWrite:!translucent,
      forceSinglePass:true,
    });
    const obj=new T.Mesh(geo,material);
    obj.name=name;
    obj.renderOrder=order;
    parent.add(obj);
    if(target){obj.userData.target=target;selectable.push(obj);}
    materials.push(material);
    return obj;
  }
  function update(view){
    uniforms.mono.value=+view.mono;
    for(const m of materials){
      if(m.uniforms.glass.value>=0)m.uniforms.glass.value=view.glass;
    }
  }
  return {put,update,selectable};
}
