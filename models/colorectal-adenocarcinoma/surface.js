import * as T from 'three';

export const {sin,cos,PI,exp}=Math, TAU=2*PI;
export const V=T.Vector3;

export function patch(n,m,point){
  const vertices=[],triangles=[];
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const k=j*(n+1)+i;
    vertices.push(...point(i/n,j/m));
    if(i<n&&j<m)triangles.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return geometry;
}

export function tube(points,r,segments=32,sides=7){
  const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
  return new T.TubeGeometry(path,segments,r,sides,false);
}

// The same sampled grain sticks to the specimen as the camera turns.
let grain;
function noiseMap(){
  if(grain)return grain;
  const size=128,bytes=new Uint8Array(size*size*4);
  let value=9040;
  for(let i=0;i<bytes.length;i++){
    value=(Math.imul(value,1664525)+1013904223)>>>0;
    bytes[i]=value>>>24;
  }
  grain=new T.DataTexture(bytes,size,size);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  grain.magFilter=T.LinearFilter;
  grain.minFilter=T.LinearMipmapLinearFilter;
  grain.generateMipmaps=true;
  grain.needsUpdate=true;
  return grain;
}

const vertexShader=`
  varying vec3 p, n;
  void main(){
    p=position;
    n=normalMatrix*normal;
    #ifdef USE_INSTANCING
      n=normalMatrix*mat3(instanceMatrix)*normal;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    #else
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    #endif
  }`;
const fragmentShader=`
  varying vec3 p,n;
  uniform sampler2D grain;
  uniform vec3 tint;
  uniform float rough, shine, alpha, glass, shell, mono, light, mottled;
  void main(){
    vec2 uv=p.xy+p.z*vec2(.52,.37);
    vec3 broad=texture2D(grain,uv*.045).rgb-.5;
    vec3 fine=texture2D(grain,uv*.52).rgb-.5;
    vec3 normal=normalize(n);
    if(normal.z<0.) normal=-normal;
    normal=normalize(normal+rough*(.22*broad+.15*fine));
    float diffuse=max(0.,dot(normal,normalize(vec3(-.52,.7,.68))));
    float spec=pow(max(dot(normal,normalize(vec3(-.32,.39,.91))),0.),24.);
    float rim=pow(1.-abs(normal.z),2.);
    float glint=pow(max(dot(normal,normalize(vec3(.88,.26,.23))),0.),4.);
    float detail=rough*(.31*broad.g+.27*fine.r+.16*broad.r);
    if(mottled>.5){
      vec2 q=uv*vec2(14.,16.)+broad.rg*.21;
      q.x+=.5*mod(floor(q.y),2.);
      detail+=.11*smoothstep(.17,.53,length(fract(q)-.5))-.07;
    }
    vec3 rgb=tint*(.40+.87*diffuse+detail+light);
    rgb+=vec3(.94,.90,.87)*spec*shine*(.63+.41*fine.g);
    rgb+=vec3(.34,.76,.87)*(.25*glint+.21*rim);
    float opacity=alpha;
    if(shell>.5) {
      rgb=tint*(.54+rim+.7*spec)+vec3(.14,.28,.31)*glint;
      opacity=glass*(.151+.55*rim+.24*spec);
    }
    rgb=mix(rgb,vec3(dot(rgb,vec3(.2126,.7152,.0722))),mono);
    gl_FragColor=vec4(rgb,opacity);
    #include <colorspace_fragment>
  }`;

export function toolkit(){
  const common={mono:{value:0},glass:{value:0},grain:{value:noiseMap()}};
  const materials=new Map();
  const sphere=new T.SphereGeometry(1,28,18);
  const particle=new T.SphereGeometry(1,14,10);
  function material(color,{alpha=1,shell=false,shine=.36,rough=.55,light=0,mottled=false}={}){
    const key=[color,alpha,shell,shine,rough,light,mottled].join('/');
    if(materials.has(key))return materials.get(key);
    const transparent=alpha<1||shell;
    const mat=new T.ShaderMaterial({vertexShader,fragmentShader,transparent,depthWrite:!transparent,
      side:T.DoubleSide,forceSinglePass:true,
      uniforms:{...common,tint:{value:new T.Color(color)},alpha:{value:alpha},rough:{value:rough},
        shine:{value:shine},light:{value:light},mottled:{value:+mottled},shell:{value:+shell}}});
    materials.set(key,mat);
    return mat;
  }
  function put(parent,name,geo,col,target,opts={}){
    const mesh=new T.Mesh(geo,material(col,opts));
    mesh.name=name;
    mesh.userData.target=target;
    mesh.renderOrder=opts.order??0;
    parent.add(mesh);
    return mesh;
  }
  function oval(parent,name,p,r,col,target,opts){
    const obj=put(parent,name,Math.max(...r)<.2?particle:sphere,col,target,opts);
    obj.position.set(...p);
    obj.scale.set(...r);
    return obj;
  }
  function scatter(parent,name,geo,samples,col,target,opts){
    const obj=new T.InstancedMesh(geo,material(col,opts),samples.length);
    obj.name=name;
    obj.userData.target=target;
    const node=new T.Object3D();
    samples.forEach(([p,scale,rotation],i)=>{
      node.position.set(...p);
      node.scale.set(...scale);
      node.rotation.set(...rotation);
      node.updateMatrix();
      obj.setMatrixAt(i,node.matrix);
    });
    parent.add(obj);
    return obj;
  }
  function update(view){
    common.mono.value=+view.mono;
    common.glass.value=view.glass;
  }
  return {put,oval,scatter,update};
}
