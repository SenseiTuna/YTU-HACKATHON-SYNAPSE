import * as T from 'three';

export const mix = (a,b,s) => a+(b-a)*s;
export const series = (n,fn) => Array.from({length:n+1},(_,i)=>fn(i/n,i));
export const curve = pts => new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
export const path = (pts,n) => curve(pts).getPoints(n).map(v=>v.toArray());
export function add(parent,material,key,geometry) {
  const mesh=new T.Mesh(geometry,material);
  mesh.name=key;
  mesh.userData.structure=key;
  parent.add(mesh);
  return mesh;
}

// Keep indices, UVs and position buffers allocated across timeline seeks.
export function patch(parent,mat,key,w,h,sample) {
  const g=new T.BufferGeometry(), n=(w+1)*(h+1);
  const xyz=new T.BufferAttribute(new Float32Array(3*n),3);
  const uv=new T.BufferAttribute(new Float32Array(2*n),2);
  const indices=[];
  for(let j=0;j<=h;j++) for(let i=0;i<=w;i++){
    const a=j*(w+1)+i,b=a+w+1;
    uv.setXY(a,i/w,j/h);
    if(i<w && j<h) indices.push(a,a+1,b,b,a+1,b+1);
  }
  g.setAttribute('position',xyz);
  g.setAttribute('uv',uv);
  g.setIndex(indices);
  add(parent,mat,key,g);
  function reshape(fn) {
    for(let j=0;j<=h;j++) for(let i=0;i<=w;i++)
      xyz.setXYZ(j*(w+1)+i,...fn(i/w,j/h,i,j));
    xyz.needsUpdate=true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
    g.boundingBox=null;
  }
  if(sample) reshape(sample);
  return reshape;
}

export function thread(parent,mat,key,pts,r,n=24){
  return add(parent,mat,key,new T.TubeGeometry(curve(pts),n,r,7,false));
}


// Variable-radius loft along a curved centreline.
export function loft(parent,mat,key,pts,radii,depth=1,steps=32) {
  const c=curve(pts);
  const radiiCurve=curve(radii.map((r,i)=>[i,r,0]));
  const frames=series(steps,t=>{
    const p=c.getPoint(t),dir=c.getTangent(t);
    const x=new T.Vector3(-dir.y,dir.x,0).normalize();
    const y=new T.Vector3().crossVectors(dir,x).normalize();
    return {p,x,y,r:radiiCurve.getPoint(t).y};
  });
  patch(parent,mat,key,steps,20,(t,v,i)=>{
    const {p,x,y,r}=frames[i];
    return p.clone().addScaledVector(x,r*Math.cos(2*Math.PI*v)).addScaledVector(y,r*depth*Math.sin(2*Math.PI*v)).toArray();
  });
}

export function bead(parent,mat,key,p,r){
  const mesh=add(parent,mat,key,new T.SphereGeometry(1,22,16));
  mesh.scale.set(...r);
  mesh.position.set(...p);
  return mesh;
}

// Follow a moving path with a rounded tube in the plane of section.
export function ribbon(parent,mat,key,n,radius) {
  const shape=patch(parent,mat,key,n,10);
  return pts=>{
    const frame=pts.map((p,i)=>{
      const a=pts[Math.max(0,i-1)],b=pts[Math.min(n,i+1)];
      const x=b[0]-a[0],y=b[1]-a[1],d=Math.hypot(x,y)||1;
      const r=typeof radius==='function'?radius(i/n):radius;
      return [-y*r/d,x*r/d,r];
    });
    shape((u,v,i)=>{
      const [x,y,z]=pts[i], [dx,dy,r]=frame[i], c=Math.cos(2*Math.PI*v);
      return [x+c*dx,y+c*dy,(z||0)+Math.sin(v*2*Math.PI)*r];
    });
  };
}


// A sagittal cut face with a rounded, recessed side wall.
export function slab(parent,mat,key,outline,z=0,bevel=.042,depth=.12) {
  const contour=curve(outline.map(([x,y])=>[x,y,0]));
  contour.closed=true;
  const shape=new T.Shape(contour.getPoints(outline.length*5).slice(0,-1).map(p=>new T.Vector2(p.x,p.y)));
  const g=new T.ExtrudeGeometry(shape,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:4});
  g.translate(0,0,z-depth);
  return add(parent,mat,key,g);
}
