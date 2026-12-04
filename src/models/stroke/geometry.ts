import * as T from 'three'

export type Point = [number, number, number]
type Pair = [number, number]
const v = (p: Point) => new T.Vector3(...p)
const lerp = T.MathUtils.lerp

// Traced sulcal courses on the lateral aspect. Their depressions displace
// the same shell that receives the perfusion field, including in oblique view.
const sulci: Pair[][] = [
  [[-1.75,-.46],[-1.32,-.44],[-.89,-.32],[-.58,-.17],[-.1,-.13],[.4,-.02],[.9,.15],[1.34,.32]],
  [[-.28,1.26],[-.32,1.01],[-.22,.83],[-.37,.67],[-.29,.48],[-.52,.29],[-.49,.08]],
  [[.06,1.26],[.15,1.03],[.04,.85],[.18,.69],[.04,.47],[-.04,.32]],
  [[-.78,1.18],[-.7,.93],[-.85,.78],[-.79,.55],[-.95,.36],[-.86,.16]],
  [[-1.89,.13],[-1.6,.18],[-1.44,.33],[-1.19,.30],[-1.01,.41]],
  [[-1.62,.66],[-1.35,.6],[-1.14,.72],[-.99,.69]],
  [[-1.58,-.10],[-1.35,-.03],[-1.18,-.11],[-.94,.01],[-.69,.04]],
  [[.38,1.08],[.50,.91],[.45,.76],[.65,.61],[.57,.43],[.74,.32]],
  [[.77,.88],[1.03,.81],[1.14,.60],[1.42,.58],[1.54,.38]],
  [[1.60,.34],[1.65,.14],[1.81,.05],[1.88,-.13]],
  [[-1.33,-.69],[-1.04,-.59],[-.8,-.64],[-.51,-.48],[-.21,-.53],[.10,-.38],[.51,-.35],[.84,-.16],[1.16,-.21],[1.43,.00]],
  [[-1.11,-.90],[-.76,-.82],[-.41,-.88],[-.03,-.71],[.28,-.78],[.62,-.63],[.93,-.69],[1.12,-.48],[1.49,-.37]],
  [[-.64,-1.08],[-.35,-1.05],[-.04,-1.11],[.36,-.95],[.61,-1.01]],
]
const segments = sulci.flatMap(line => {
  const pts = new T.CatmullRomCurve3(line.map(([x,y])=>new T.Vector3(x,y,0))).getPoints(line.length*4)
  return pts.slice(1).map((b,i)=>({a:pts[i],dx:b.x-pts[i].x,dy:b.y-pts[i].y}))
})
function fold(x:number,y:number){
  let d=1
  for(const {a,dx,dy} of segments){
    const t=T.MathUtils.clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy),0,1)
    d=Math.min(d,(x-a.x-dx*t)**2+(y-a.y-dy*t)**2)
  }
  return Math.exp(-d/.0037)
}
function outline(x:number){return .11*Math.cos(x*1.7)+.058*x}
function height(x:number,y:number){
  return .91*Math.sqrt(Math.max(0,1-(x/2.12)**2-((y-outline(x))/1.27)**2))
}
function onCortex(x:number,y:number,offset=.12):Point {return [x,y,height(x,y)+offset]}
export function territory(x:number,y:number){
  // Soft, irregular field surrounding only the affected cortical arbor.
  return Math.exp(-(((x-.62)/.55)**2+((y-.74-.08*Math.sin(x*8))/.34)**2)*1.05)
}
function cortex(){
  const g=new T.SphereGeometry(1,196,128), p=g.attributes.position, colors=[]
  const dark=new T.Color('#435466'), light=new T.Color('#b9bcd0')
  for(let i=0;i<p.count;i++){
    const x=2.12*p.getX(i),y=1.27*p.getY(i)+outline(x), z=p.getZ(i)
    const depth=z>0?fold(x,y)*Math.min(1,z*3):0
    p.setXYZ(i,x,y,z*(z>0?.91:.38)-depth*.13)
    const col=dark.clone().lerp(light,.53+.30*z-.50*depth+.035*Math.sin(x*9+y*11))
    colors.push(col.r,col.g,col.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
  return g
}
export const shell=cortex()
const route = (pts:Point[])=>new T.CatmullRomCurve3(pts.map(v))
export const inlet=route([[-.87,-1.94,-.02],[-.88,-1.53,.08],[-.76,-1.13,.23],[-.75,-.83,.35],[-.9,-.73,.38],[-.94,-.55,.45],[-.84,-.40,.52],[-.67,-.38,.65],onCortex(-.47,-.30),onCortex(-.18,-.14),onCortex(.20,.03)])
const make=(pts:Pair[])=>route(pts.map(([x,y])=>onCortex(x,y)))
export const target=make([[.2,.03],[.32,.15],[.41,.31],[.39,.47],[.49,.64],[.65,.82],[.70,1.03]])
export const open=make([[.2,.03],[.44,.015],[.65,-.07],[.93,-.11],[1.18,-.22],[1.48,-.19],[1.74,-.31]])
export const seatFraction=target.getLengths(600)[200]/target.getLength()
export const branches=[
  {path:make([[.39,.47],[.25,.60],[.18,.77],[.10,.91]]),affected:true},
  {path:make([[.49,.64],[.71,.68],[.89,.81],[1.01,.80]]),affected:true},
  {path:make([[.65,.82],[.81,.94],[.91,1.02]]),affected:true},
  {path:make([[.93,-.11],[1.16,.04],[1.38,.09],[1.54,.20]]),affected:false},
  {path:make([[1.18,-.22],[1.20,-.40],[1.42,-.53],[1.48,-.62]]),affected:false},
]
export const anchors:Record<'carotid'|'mca'|'cortex',Point>={carotid:[-.87,-1.52,.08],mca:onCortex(-.13,-.13),cortex:onCortex(.64,.75)}
export function vessel(path:T.CatmullRomCurve3,a:number,b:number){
 const n=72,m=18,frames=path.computeFrenetFrames(n,false),pos=[],idx=[]
 for(let i=0;i<=n;i++){
   const t=i/n,c=path.getPointAt(t),r=lerp(a,b,t)
   for(let j=0;j<=m;j++){
    const k=j/m*Math.PI*2
    const pt=c.clone().addScaledVector(frames.normals[i],r*Math.cos(k)).addScaledVector(frames.binormals[i],r*Math.sin(k))
    pos.push(...pt.toArray())
    if(i<n&&j<m){const s=i*(m+1)+j;idx.push(s,s+1,s+m+1,s+1,s+m+2,s+m+1)}
   }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g
}
