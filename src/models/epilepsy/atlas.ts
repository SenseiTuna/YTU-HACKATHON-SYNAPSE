import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'
import { gunzipSync } from 'three/addons/libs/fflate.module.js'

// HRA v1.10 / HuBMAP. Each side retains its original HRAF region numbers.
// The local female layer has already corrected laterality. +X left, +Y superior,
// +Z anterior. The origin is [0,1580,-70] mm in the reference body.
type Archive = { credit:string; meta:number[][]; data:string }
export function dissect(source:Archive, map:(x:number,y:number,z:number)=>number[]){
  const bytes=gunzipSync(Uint8Array.from(atob(source.data),c=>c.charCodeAt(0)))
  const input=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  let cursor=0
  const spans=source.meta.map(([id,n,m])=>{
    const start=cursor
    cursor+=6*n+2*m
    return {id,n,m,start}
  })
  if(cursor!==input.byteLength)throw Error('Incomplete HRA selection')
  return (use:(id:number)=>boolean)=>{
    const vertices:number[]=[],triangles:number[]=[],regions:number[]=[]
    for(const {id,n,m,start} of spans){
      if(!use(id))continue
      const base=regions.length
      for(let i=0;i<n;i++){
        const j=start+6*i
        vertices.push(...map(input.getInt16(j,true)/100,input.getInt16(j+2,true)/100,input.getInt16(j+4,true)/100))
        regions.push(id)
      }
      let index=0
      for(let i=0;i<m;i++){
        index=(index+input.getUint16(start+6*n+2*i,true))&65535
        triangles.push(index+base)
      }
    }
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(vertices,3))
    g.setAttribute('region',new Float32BufferAttribute(regions,1))
    g.setIndex(triangles)
    g.computeVertexNormals()
    return g
  }
}

// Estimate local concavity from the one-ring neighbourhood. This leaves the
// real surface and the locations of the sulcal banks unchanged.
export function tone(g:BufferGeometry,base:(id:number)=>string,shade:(p:Vector3,id:number)=>number){
  const p=g.attributes.position,n=g.attributes.normal,tri=g.index!.array
  const sum=new Float32Array(p.count),count=new Uint16Array(p.count)
  const v=new Vector3(),normal=new Vector3(),delta=new Vector3()
  for(let j=0;j<tri.length;j+=3)for(let k=0;k<3;k++){
    const a=tri[j+k],b=tri[j+(k+1)%3]
    delta.fromBufferAttribute(p,b).sub(v.fromBufferAttribute(p,a)).normalize()
    sum[a]+=normal.fromBufferAttribute(n,a).dot(delta);count[a]++
  }
  const c=new Color(),rgb=[]
  for(let i=0;i<p.count;i++){
    const id=g.attributes.region.getX(i)
    const ao=Math.min(1.16,Math.max(.48,1-1.45*sum[i]/Math.max(1,count[i])))
    c.set(base(id)).multiplyScalar(ao*shade(v.fromBufferAttribute(p,i),id))
    rgb.push(c.r,c.g,c.b)
  }
  g.setAttribute('color',new Float32BufferAttribute(rgb,3))
  return g
}

// The left lateral plate is presented with the frontal pole on the left.
export function lateral(scale:number){
  return (x:number,y:number,z:number)=>[(-.98*z-.2*y)*scale,(-.2*z+.98*y-4)*scale,(x-18)*scale]
}

// A sampling grid for laying geometry on the outer banks of irregular folds.
// Only the projected depth is interpolated, never the displayed brain.
export function depthOf(g:BufferGeometry){
  const p=g.attributes.position,side=300,f=50
  const grid=new Float32Array(side*side).fill(-3)
  for(let i=0;i<p.count;i++){
    const x=Math.round((p.getX(i)+3)*f),y=Math.round((p.getY(i)+3)*f),z=p.getZ(i)
    for(let a=-5;a<=5;a++)for(let b=-5;b<=5;b++){
      const j=(y+b)*side+x+a
      grid[j]=Math.max(grid[j],z-.004*(a*a+b*b))
    }
  }
  return (x:number,y:number)=>{
    const u=(x+3)*f,v=(y+3)*f,i=Math.floor(u),j=Math.floor(v),t=u-i
    const row=(k:number)=>grid[k*side+i]*(1-t)+grid[k*side+i+1]*t
    return (1-v+j)*row(j)+(v-j)*row(j+1)
  }
}
