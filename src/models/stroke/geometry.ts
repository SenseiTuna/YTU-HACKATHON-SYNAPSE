import * as T from 'three'
import { dissect, lateral, depthOf, tone } from '../epilepsy/atlas'
import left from '../epilepsy/left.json'

export type Point=[number,number,number]
type Pair=[number,number]
const lerp=T.MathUtils.lerp
const select=dissect(left,lateral(.023))
export const shell=tone(select(()=>true), id=>
  id===118?'#a29994':id===129||id>=181&&id<=188?'#967f85':'#c5b1a5',
  (p,id)=>.56+.38*T.MathUtils.smoothstep(p.z,.12,1.13)+.044*Math.sin(id*13))
const depth=depthOf(shell)
const surface=(x:number,y:number,lift=.04):Point=>[x,y,depth(x,y)+lift]
const route=(pts:Point[])=>new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
// Follow the pia using multiple samples per control interval. Branch origins
// are kept exactly at their parent point, including in the Sylvian fissure.
function onBanks(origin:T.Vector3,via:Pair[],lift=.038){
  const flat=route([origin.toArray(),...via.map(([x,y]):Point=>[x,y,0])])
  const pts=flat.getPoints(6*via.length).map(({x,y},i)=>{
    const point=surface(x,y,lift)
    point[2]=lerp(origin.z,point[2],T.MathUtils.smoothstep(i,0,6))
    return point
  })
  return route(pts)
}
// Carotid siphon, supraclinoid ICA, lateral M1 and insular bifurcation.
// Only the MCA continuation of the terminal carotid is shown in this view.
export const inlet=route([[-.65,-1.96,-.15],[-.64,-1.51,-.16],[-.6,-1.12,-.17],
  [-.42,-.91,-.20],[-.37,-.74,-.23],[-.61,-.63,-.23],[-.69,-.47,-.21],
  [-.55,-.355,-.19],[-.496,-.308,.015],[-.47,-.263,.295],[-.43,-.226,.55]])
const fork=inlet.getPoint(1)
export const target=route([fork.toArray(),[-.395,-.155,.643],[-.341,-.088,.735],
  surface(-.319,.018),surface(-.375,.129),surface(-.342,.238),
  surface(-.296,.366),surface(-.32,.53),surface(-.29,.64),surface(-.214,.736),
  surface(-.27,.866),surface(-.215,.986)])
export const seatFraction=target.getLengths(660)[150]/target.getLength()
export const open=onBanks(fork,[[-.293,-.222],[-.191,-.148],[-.074,-.11],[.09,-.082],
  [.2,-.04],[.345,-.012],[.506,.069],[.696,.10],[.77,.194],[.946,.243],[1.05,.383],[1.206,.402]])
function twig(parent:T.CatmullRomCurve3,fraction:number,via:Pair[],affected:boolean,fine=false){
  return {path:onBanks(parent.getPoint(fraction),via,fine?.018:.029),affected,fine}
}
// The precentral and central branches arise past the embolus. The temporal
// and angular branches remain in communication with the patent division.
const frontal=twig(target,4/11,[[-.526,.161],[-.656,.258],[-.725,.393],[-.85,.434],[-.965,.611],[-1.12,.719]],true)
const central=twig(target,5/11,[[-.183,.231],[-.076,.342],[-.112,.453],[-.074,.58],[.036,.677],[.018,.811],[.101,.951],[.092,1.101]],true)
const parietal=twig(target,5/11,[[-.139,.149],[.043,.19],[.157,.257],[.174,.412],[.33,.548],[.356,.714],[.43,.84]],true)
const temporal=twig(open,4/12,[[.169,-.206],[.285,-.318],[.483,-.349],[.627,-.5],[.754,-.551],[.873,-.681]],false)
const angular=twig(open,8/12,[[.73,.034],[.867,-.084],[1.036,-.095],[1.148,-.191],[1.299,-.217],[1.421,-.16]],false)
export const branches=[
  frontal,central,parietal,temporal,angular,
  twig(open,2/12,[[-.169,-.266],[-.287,-.364],[-.31,-.479],[-.462,-.56],[-.563,-.756]],false),
  twig(open,6/12,[[.408,-.119],[.617,-.211],[.836,-.21],[.95,-.314],[1.111,-.37]],false),
  twig(open,9/12,[[.712,.334],[.752,.46],[.664,.60],[.735,.773]],false),
  twig(frontal.path,.5,[[-.886,.326],[-1.078,.28],[-1.17,.151],[-1.3,.145]],true,true),
  twig(frontal.path,2/6,[[-.62,.39],[-.54,.493],[-.618,.63],[-.611,.77]],true,true),
  twig(central.path,5/8,[[.119,.723],[.181,.819],[.243,.915]],true,true),
  twig(parietal.path,4/7,[[.296,.4],[.447,.46],[.51,.605]],true,true),
  twig(target,8/11,[[-.415,.677],[-.478,.796],[-.526,.886]],true,true),
  twig(temporal.path,.5,[[.404,-.481],[.442,-.57],[.396,-.709]],false,true),
  twig(angular.path,4/6,[[1.24,-.318],[1.306,-.473],[1.415,-.54]],false,true),
]
export const anchors:Record<'carotid'|'mca'|'cortex',Point>={
  carotid:inlet.getPoint(.11).toArray(),mca:inlet.getPoint(.87).toArray(),cortex:surface(.04,.57,0)
}

// A local perfusion gradient follows the downstream arterial tree rather
// than a fixed ellipse. Adjacent patent branches limit its outer boundary.
const seeds=branches.flatMap(b=>b.path.getPoints(10).slice(2).map(p=>({p,affected:b.affected})))
export function territory(x:number,y:number,z:number){
  if(y<-.1||z<.20||x>1||x< -1.55)return 0
  let lost=2,patent=2
  for(const {p,affected} of seeds){
    const d=(x-p.x)**2+(y-p.y)**2+.44*(z-p.z)**2
    if(affected)lost=Math.min(lost,d)
    else patent=Math.min(patent,d)
  }
  return Math.exp(-lost/.107)*T.MathUtils.smoothstep(patent-lost,-.04,.14)
}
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
