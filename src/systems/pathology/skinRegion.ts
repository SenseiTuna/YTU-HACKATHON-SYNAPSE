import { BufferGeometry, Float32BufferAttribute } from 'three';

// Both atlases store the entire skin as a single object. Keep only the
// requested area, using the same rest coordinates, shading and normals.
// Signed distances are affine in the atlas frame, measured in metres.
export function skinRegion(geometry:BufferGeometry, region:'arm'|'head'|'back') {
  const planes=region==='arm'
    ? [(x:number,y:number)=>.08*(y-1.15)-.169-x]
    : region==='head'
      ? [(_:number,y:number)=>y-1.41]
      : [(_:number,y:number)=>y-.78,(_:number,y:number)=>1.105-y];
  const index=geometry.getIndex()!;
  const pos=geometry.getAttribute('position');
  const channels=Object.entries(geometry.attributes);
  const vertices=channels.map(()=>[] as number[]);
  const lookup=new Map<number,number>();
  const faces:number[]=[];
  function vertex(i:number) {
    let id=lookup.get(i);
    if(id!==undefined)return id;
    id=vertices[0].length/3;
    lookup.set(i,id);
    channels.forEach(([,attr],k)=>{
      for(let j=0;j<attr.itemSize;j++)vertices[k].push(attr.getComponent(i,j));
    });
    return id;
  }
  function edge(a:number,b:number,t:number) {
    const id=vertices[0].length/3;
    channels.forEach(([,attr],k)=>{
      for(let j=0;j<attr.itemSize;j++){
        const from=attr.getComponent(a,j);
        vertices[k].push(from+(attr.getComponent(b,j)-from)*t);
      }
    });
    return id;
  }
  // The two lumbar planes are parallel and farther apart than any triangle.
  for(let i=0;i<index.count;i+=3){
    const tri=[index.getX(i),index.getX(i+1),index.getX(i+2)];
    // The torso is separated from the arms below the axilla. The space
    // between them widens towards the hands in this reference pose.
    if(region==='back'&&tri.every(n=>Math.abs(pos.getX(n))>.165+.23*(1.15-pos.getY(n))))continue;
    let polygon:number[]|undefined;
    for(const distance of planes){
      const d=tri.map(n=>distance(pos.getX(n),pos.getY(n)));
      if(d.every(v=>v<0)){polygon=[];break}
      if(d.every(v=>v>=0))continue;
      polygon=[];
      for(let a=0;a<3;a++){
        const b=(a+1)%3;
        if(d[a]>=0)polygon.push(vertex(tri[a]));
        if(d[a]*d[b]<0)polygon.push(edge(tri[a],tri[b],d[a]/(d[a]-d[b])));
      }
    }
    const ring=polygon??tri.map(vertex);
    for(let k=2;k<ring.length;k++)faces.push(ring[0],ring[k-1],ring[k]);
  }
  if(!faces.length)throw Error('Empty regional surface');
  geometry.setIndex(faces);
  channels.forEach(([name,attr],k)=>geometry.setAttribute(name,new Float32BufferAttribute(vertices[k],attr.itemSize)));
  geometry.computeBoundingSphere();
}
