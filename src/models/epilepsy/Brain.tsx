import { BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, Vector3 } from 'three'
import { dissect, depthOf, lateral, tone } from './atlas'
import left from './left.json'

type Point=[number,number,number]
const tissue=dissect(left,lateral(.019))
const cortex=tone(tissue(()=>true),id=>id===118?'#e5d7b7':id>=181&&id<=188?'#8a7879':'#b89f94',
  (p,id)=>.48+.42*Math.min(1,Math.max(0,p.z/.91))+.04*Math.sin(id*18))
const relief=depthOf(cortex)
export function corticalPoint(x:number,y:number,lift=0):Point{
  return [x,y,relief(x,y)+lift]
}
// Lateral temporal cortex, neighbouring superior temporal cortex and the
// ipsilateral inferior parietal lobule. In this view +z is lateral.
export const sites={
  focus:[-.49,-.488],neighbor:[-.128,-.126],distant:[.596,.434],background:[-.693,.376]
} as const
const at=(p:readonly [number,number])=>new Vector3(...corticalPoint(...p,.032))
// Both bundles dive from cortex and return to cortex. The local U arcs
// under the sulcus. The longer tract runs posteriorly before turning up.
export const routes=[
  new CatmullRomCurve3([at(sites.focus),new Vector3(-.426,-.438,.556),
    new Vector3(-.302,-.378,.456),new Vector3(-.165,-.284,.58),at(sites.neighbor)]),
  new CatmullRomCurve3([at(sites.neighbor),new Vector3(.004,-.173,.584),
    new Vector3(.24,-.152,.31),new Vector3(.449,-.06,.268),
    new Vector3(.558,.173,.333),new Vector3(.57,.365,.551),at(sites.distant)])
]
// The window is a shallow dissection along each tract. A continuous
// curved bed exposes the white matter beneath both groups of axons.
function section(path:CatmullRomCurve3,wide:number){
  const vertices=[],indices=[],colors=[],lines=[]
  const N=88,M=28
  for(let i=0;i<=N;i++){
    const t=i/N,p=path.getPointAt(t),d=path.getTangentAt(t)
    const transverse=new Vector3(-d.y,d.x,0).normalize()
    const r=wide*(.23+.77*Math.sin(Math.PI*t)**.44)
    lines.push({...p,r})
    for(let j=0;j<=M;j++){
      const u=2*j/M-1,v=p.clone().addScaledVector(transverse,r*u)
      const floor=p.z-.118+.024*Math.cos(u*3)+.007*Math.cos(29*u+5*t)
      const h=relief(v.x,v.y)
      v.z=floor+(h-floor)*Math.abs(u)**3.1
      const c=new Color(Math.abs(u)>.92?'#a17966':'#e6d3ad')
      c.multiplyScalar(.66+.15*u+.06*Math.cos(23*u+7*t))
      colors.push(c.r,c.g,c.b)
      vertices.push(...v.toArray())
      const a=i*(M+1)+j,b=a+M+1
      if(i<N&&j<M)indices.push(a,b,a+1,b,b+1,a+1)
    }
  }
  const g=new BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position',new Float32BufferAttribute(vertices,3))
  g.setAttribute('color',new Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  return {g,lines}
}
const beds=routes.map((route,i)=>section(route,i?.159:.123))
const samples=beds.flatMap(b=>b.lines)
const positions=cortex.attributes.position
const opening=new Float32Array(positions.count).fill(-1)
for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i)
  if(z<.08||x<-.68||x>.8||y<-.69||y>.62)continue
  for(const c of samples){
    const d=(x-c.x)**2+(y-c.y)**2
    opening[i]=Math.max(opening[i],Math.min(c.r-Math.sqrt(d),z-c.z+.16))
  }
}
cortex.setAttribute('opening',new Float32BufferAttribute(opening,1))
export function Brain({phase}:{phase:number}){
  return <group name="encephalon">
    <mesh geometry={cortex} name="hemispherium-sinistrum">
      <meshStandardMaterial vertexColors roughness={.79} side={DoubleSide} onBeforeCompile={shader=>{
        shader.vertexShader='attribute float opening; varying float cut;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncut=opening;')
        shader.fragmentShader='varying float cut;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(cut>0.) discard;')
      }}/>
    </mesh>
    {beds.map(({g},i)=><mesh key={i} geometry={g} name="substantia-alba">
      <meshStandardMaterial vertexColors side={DoubleSide} roughness={.76}/>
    </mesh>)}
    <object3D name="cortex" position={corticalPoint(-.85,.48,.025)}/>
    <object3D name="temporal" position={corticalPoint(-.5,-.51,.026)}/>
    <object3D name="connection" position={routes[0].getPointAt(.54* Math.min(1,phase/.36))}/>
  </group>
}
