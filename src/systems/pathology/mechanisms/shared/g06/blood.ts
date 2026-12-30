import * as T from 'three';

// Both faces of a biconcave disc. The central colour follows the thin portion
// of the profile. Only the comparative smear uses this transmitted-light cue.
export function erythrocytes(root:T.Object3D,count:number,pale=false) {
  const g=new T.SphereGeometry(1,40,24);
  const p=g.attributes.position,colors=new Float32Array(3*p.count);
  const rim=new T.Color(pale?0xb33e33:0xb43430),thin=new T.Color(0xffd7ad);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=x*x+y*y;
    const h=pale?.052+.48*r:.162+.55*r;
    p.setZ(i,z*h);
    const light=1/(1+Math.exp((r-(pale?.43:.116))*21));
    const c=rim.clone().lerp(thin,light*(pale?.94:.68));
    c.toArray(colors,i*3);
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3));g.computeVertexNormals();
  const cells=new T.InstancedMesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.55}),count);
  const node=new T.Object3D();cells.frustumCulled=false;
  root.add(cells);
  return (i:number,x:number,y:number,z:number,r:number,aspect=1,angle=0,tip=0,yaw=0)=>{
    node.position.set(x,y,z);node.rotation.set(tip,yaw,angle);
    node.scale.set(r*aspect,r,r);node.updateMatrix();cells.setMatrixAt(i,node.matrix);
    cells.instanceMatrix.needsUpdate=true;
  };
}
