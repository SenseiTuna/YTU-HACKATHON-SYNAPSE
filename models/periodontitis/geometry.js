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

// Triangulate the actual outline of a thin section, including concave regions.
export function section(parent,mat,key,points,z=0) {
  const p=points.map(([x,y])=>new T.Vector2(x,y));
  const triangles=T.ShapeUtils.triangulateShape(p,[]);
  const g=new T.BufferGeometry();
  g.setFromPoints(p.map(v=>new T.Vector3(v.x,v.y,z)));
  g.setIndex(triangles.flat());
  g.computeVertexNormals();
  return add(parent,mat,key,g);
}

export function thread(parent,mat,key,pts,r,n=24){
  return add(parent,mat,key,new T.TubeGeometry(curve(pts),n,r,7,false));
}

// Ribbon with a softly rounded cut edge. The centreline can move during playback.
export function border(parent,mat,key,n,r,z=.006) {
  const shape=patch(parent,mat,key,n,6);
  return pts=>shape((u,v,i)=>{
    const a=pts[Math.max(0,i-1)], b=pts[Math.min(n,i+1)];
    const radius=typeof r==='function'?r(u):r;
    const dx=b[0]-a[0],dy=b[1]-a[1], d=radius*Math.cos(v*Math.PI)/(Math.hypot(dx,dy)||1);
    return [pts[i][0]-dy*d,pts[i][1]+dx*d,z+radius*Math.sin(v*Math.PI)];
  });
}
