import * as T from 'three';

export const {sin,cos,PI,exp}=Math;
export const tau=2*PI;
export const {lerp:mix,smoothstep:smooth}=T.MathUtils;
export const V=T.Vector3;
export const curve=points=>new T.CatmullRomCurve3(points.map(([x,y,z=0])=>new V(x,y,z)));
export function randomStream(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// Indexed surfaces, with rest coordinates retained for repeatable absolute seeks.
// Optional fourth component is local reflectance, fifth is axial tissue coordinate.
export function surface() {
  const points=[],colors=[],indices=[],levels=[];
  function grid(n,m,tint,sample) {
    const start=levels.length, c=new T.Color(tint);
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const [x,y,z,light=1,s=i/n]=sample(i/n,j/m);
      points.push(x,y,z);
      colors.push(c.r*light,c.g*light,c.b*light);
      levels.push(s);
      if(i&&j){
        const k=start+i*(m+1)+j;
        indices.push(k-m-2,k-1,k,k-m-2,k,k-m-1);
      }
    }
  }
  function strand(steps,radius,tint,path,sides=6) {
    const pts=Array.from({length:steps+1},(_,i)=>path(i/steps));
    grid(steps,sides,tint,(u,v)=>{
      const i=Math.round(u*steps),p=pts[i],q=pts[Math.min(i+1,steps)],a=pts[Math.max(0,i-1)];
      const angle=Math.atan2(q[1]-a[1],q[0]-a[0]);
      const r=typeof radius==='number'?radius:radius(u);
      return [p[0]-r*cos(tau*v)*sin(angle),p[1]+r*cos(tau*v)*cos(angle),
        p[2]+r*sin(tau*v),p[3]??1,p[4]??u];
    });
  }
  function mesh(name,material=velvet()) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const body=new T.Mesh(g,material);
    body.name=name;
    body.frustumCulled=false;
    body.userData.level=Float32Array.from(levels);
    return body;
  }
  return {grid,strand,mesh};
}

export const velvet=()=>new T.MeshPhongMaterial({
  vertexColors:true,side:T.DoubleSide,shininess:26,specular:0x222128,
});
export function membrane(){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{opacity:{value:1}},
    vertexShader:`
      varying vec3 N;
      void main(){
        N=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 N;
      uniform float opacity;
      void main(){
        vec3 n=normalize(N);
        float rim=pow(1.-abs(n.z),2.);
        float shine=pow(abs(dot(n,normalize(vec3(-.47,.52,.71)))),38.);
        vec3 c=vec3(.06,.48,.48)+.48*rim+.43*shine;
        gl_FragColor=vec4(c,opacity*(.085+.80*rim+.43*shine));
        #include <colorspace_fragment>
      }`,
  });
}

// Refit area-weighted normals in place for the moving cut. The anatomical
// sheets are indexed and keep the same topology for the whole sequence.
function refit(g) {
  const p=g.attributes.position.array,n=g.attributes.normal.array,idx=g.index.array;
  n.fill(0);
  for(let i=0;i<idx.length;i+=3){
    const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
    const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
    n[a]+=nx;n[b]+=nx;n[c]+=nx;
    n[a+1]+=ny;n[b+1]+=ny;n[c+1]+=ny;
    n[a+2]+=nz;n[b+2]+=nz;n[c+2]+=nz;
  }
  for(let i=0;i<n.length;i+=3) {
    const x=n[i],y=n[i+1],z=n[i+2];
    const scale=1/(Math.sqrt(x*x+y*y+z*z)||1);
    n[i]=x*scale;n[i+1]=y*scale;n[i+2]=z*scale;
  }
  g.attributes.normal.needsUpdate=true;
}

// Start each deformation from rest rather than accumulating displacement.
export function deformation(mesh,weights) {
  const g=mesh.geometry,attr=g.attributes.position;
  const base=attr.array.slice(),s=mesh.userData.level;
  const shifts=new Float32Array(base.length);
  for(let i=0;i<s.length;i++)shifts.set(weights(base[3*i],base[3*i+1],base[3*i+2],s[i]),i*3);
  return amplitude=>{
    for(let i=0;i<s.length;i++){
      const a=amplitude(s[i]);
      for(let j=i*3;j<i*3+3;j++)attr.array[j]=base[j]+a*shifts[j];
    }
    attr.needsUpdate=true;
    refit(g);
  };
}

export function lit(group) {
  const scene=new T.Scene();
  const key=new T.DirectionalLight(0xfff5ee,2.02),edge=new T.DirectionalLight(0xb0ddff,1.72);
  key.position.set(-4,5,8);
  edge.position.set(2,3,-3);
  scene.add(group,key,edge,new T.HemisphereLight(0xf1faff,0xbdb4d4,1.4));
  return scene;
}
