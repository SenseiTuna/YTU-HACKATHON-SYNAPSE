import {
  BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh,
  Mesh, MeshStandardMaterial, Object3D, SphereGeometry, TubeGeometry, Vector3,
} from 'three';

export type P = [number, number, number];
export type Path = (u:number,t:number)=>P;
type Sheet = (u:number,v:number,t:number)=>P;
export const pi = Math.PI, tau = 2*pi;
export const { sin, cos, exp, sqrt } = Math;
export const mix = (a:number,b:number,t:number) => a+(b-a)*t;
export const lerp = (a:P,b:P,t:number):P => [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
export const ease = (t:number,a:number,b:number) => {
  const v=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return v*v*(3-2*v);
};
export const pulse = (t:number,a:number,b:number,c:number) => ease(t,a,b)*(1-ease(t,b,c));
export const hash = (i:number) => { const q=sin(19.23+i*53.17)*735.71; return q-Math.floor(q); };
export const curve = (points:P[]):Path => {
  const c=new CatmullRomCurve3(points.map(p=>new Vector3(...p)));
  return u=>c.getPoint(u).toArray() as P;
};
const material = (color:string) => new MeshStandardMaterial({color,side:DoubleSide,roughness:.59});

export function studio(root:Group) {
  const drivers:((t:number)=>void)[]=[];
  const drive=(f:(t:number)=>void)=>{drivers.push(f);};
  const ball=new SphereGeometry(1,20,14);
  const add=(name:string,g:BufferGeometry,color:string)=>{
    const mesh=new Mesh(g,material(color));
    mesh.name=name;
    root.add(mesh);
    return mesh;
  };
  function blob(name:string,color:string,p:P,r:P) {
    const m=add(name,ball,color);
    m.position.set(...p); m.scale.set(...r);
    return m;
  }
  // Shared indexed grid, with fine folds and fibre variation in material space.
  function sheet(name:string,color:string,n:number,k:number,form:Sheet,moving=true,grain=.052) {
    const g=new BufferGeometry(), indices:number[]=[], shades:number[]=[];
    const pos=new Float32BufferAttribute(new Float32Array((n+1)*(k+1)*3),3);
    g.setAttribute('position',pos);
    for(let j=0;j<=k;j++) for(let i=0;i<=n;i++) {
      const a=i+j*(n+1), b=a+n+1;
      if(i<n && j<k) indices.push(a,a+1,b,b,a+1,b+1);
      const f=1+grain*(sin(33*i/n+5*sin(5*j/k))+sin(59*j/k+3*sin(8*i/n))+hash(a)-.5);
      shades.push(f,f,f);
    }
    g.setIndex(indices);
    g.setAttribute('color',new Float32BufferAttribute(shades,3));
    const m=add(name,g,color);
    m.material.vertexColors=true;
    const update=(t:number)=>{
      for(let j=0,a=0;j<=k;j++) for(let i=0;i<=n;i++,a++) pos.setXYZ(a,...form(i/n,j/k,t));
      pos.needsUpdate=true;
      g.computeVertexNormals(); g.boundingSphere=null; g.boundingBox=null;
    };
    update(0);
    if(moving) drive(update);
    return m;
  }
  function tube(name:string,color:string,r:number,points:P[],n=32) {
    const c=new CatmullRomCurve3(points.map(p=>new Vector3(...p)));
    return add(name,new TubeGeometry(c,n,r,8,false),color);
  }
  // Moving fibres use a fixed reference direction transverse to the path.
  function sweep(name:string,color:string,r:number|((u:number,t:number)=>number),line:Path,n=24,ref:P=[0,0,1],sides=8) {
    const a=new Vector3(), b=new Vector3(), d=new Vector3(), h=new Vector3(...ref);
    const frames=Array.from({length:n+1},()=>({p:new Vector3(),x:new Vector3(),y:new Vector3()}));
    return sheet(name,color,n,sides,(u,v,t)=>{
      const {p,x,y}=frames[Math.round(u*n)];
      if(!v) {
        p.set(...line(u,t));
        d.subVectors(a.set(...line(Math.min(1,u+.002),t)),b.set(...line(Math.max(0,u-.002),t))).normalize();
        const size=typeof r==='number'?r:r(u,t);
        x.crossVectors(d,h).normalize().multiplyScalar(size);
        y.crossVectors(d,x);
      }
      return a.copy(p).addScaledVector(x,cos(tau*v)).addScaledVector(y,sin(tau*v)).toArray() as P;
    },true,.018);
  }
  function cells(name:string,color:string,count:number,place:(o:Object3D,i:number,t:number)=>void,disc=false,staticPose=false) {
    const g=new SphereGeometry(1,12,8);
    if(disc) {
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++) p.setY(i,p.getY(i)*(1.37-.97*p.getY(i)**2));
      g.computeVertexNormals();
    }
    const m=new InstancedMesh(g,material(color),count);
    m.name=name; root.add(m);
    const o=new Object3D();
    const update=(t:number)=>{
      for(let i=0;i<count;i++) {
        o.position.set(0,0,0); o.scale.setScalar(1); o.rotation.set(0,0,0);
        place(o,i,t);
        o.updateMatrix();
        m.setMatrixAt(i,o.matrix);
      }
      m.instanceMatrix.needsUpdate=true;
      m.boundingSphere=null;
    };
    update(0);
    if(!staticPose) drive(update);
    return m;
  }
  // Distance is cumulative. A decrease in supply changes density or speed, never sign.
  function stream(name:string,color:string,path:Path|P[],n:number,r:number,show:(t:number)=>number,
                  distance:(t:number)=>number=t=>t*2.3,spread=0) {
    const sample=Array.isArray(path)?curve(path):path;
    return cells(name,color,n,(o,i,t)=>{
      const u=(i/n+distance(t))%1, p=sample(u,t), q=sample(Math.min(1,u+.004),t);
      const a=show(t)*r*Math.min(1,16*u,16*(1-u));
      o.position.set(p[0]+spread*sin(i*13),p[1]+spread*cos(i*7),p[2]+spread*sin(i*31));
      o.scale.set(1.38*a,.58*a,a);
      o.rotation.set(.46*sin(i+t*14),0,Math.atan2(q[1]-p[1],q[0]-p[0]));
    },true);
  }
  function pose(t:number){for(const fn of drivers) fn(t);}
  return {root,drive,blob,sheet,sweep,tube,cells,stream,pose};
}
export type Studio = ReturnType<typeof studio>;
