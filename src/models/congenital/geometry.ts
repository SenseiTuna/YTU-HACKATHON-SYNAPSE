import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Vector3 } from 'three'

export type Point = [number, number, number]
export const curve = (points: Point[]) => new CatmullRomCurve3(points.map(p => new Vector3(...p)))
const tau = Math.PI * 2
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
const smooth = (v: number) => v * v * (3 - 2 * v)

function surface(cols: number, rows: number, sample: (u: number,v: number) => Point, color: string, grain = .07) {
  const p: number[] = [], c: number[] = [], idx: number[] = []
  const tint = new Color(color)
  for (let j=0;j<=rows;j++) for (let i=0;i<=cols;i++) {
    const xyz = sample(i/cols,j/rows)
    p.push(...xyz)
    const [x,y,z] = xyz
    const fiber = Math.sin(64*y+22*x+11*z+2*Math.sin(7*y-5*z))
    const intensity = 1 + grain*(fiber + .53*Math.sin(y*17-x*13+z*8))
    c.push(tint.r*intensity,tint.g*intensity,tint.b*intensity)
    if (i<cols && j<rows) {
      const a=j*(cols+1)+i, b=a+cols+1
      idx.push(a,a+1,b, a+1,b+1,b)
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(p,3))
  g.setAttribute('color',new Float32BufferAttribute(c,3))
  g.setIndex(idx); g.computeVertexNormals()
  return g
}

const base = .32, tip = -1.62, roof = 1.13
function envelope(y: number) {
  if (y>base) return Math.sqrt(Math.max(.001,1-((y-base)/(roof-base))**2))
  const t=clamp((y-tip)/(base-tip),0,1)
  return Math.max(.008, Math.sin(t*Math.PI*.57)**.69)
}
function axis(y: number) {
  return .36*(1-clamp((y-tip)/(base-tip),0,1))**2-.07
}
function wall(y: number,q: number,side: number): Point {
  const k=envelope(y), z=k*(-.59+1.02*q)
  // Oblique muscular partition, with its anterior cut edge retained on both sides.
  return [axis(y)-.72*z+side*(y>base?.052:.099)*k, y,z]
}
function bowl(t: number,y: number,side: number,layer: number): Point {
  const k=envelope(y), a=t*1.90
  const rear=wall(y,0,side)
  const girth=side>0? 1.09:1.2
  const boundary=axis(y)+side*girth*k
  const thickness=side>0?.167:.088
  const x=rear[0]+(boundary-rear[0])*Math.sin(a) + layer*side*thickness*k*Math.sin(a)
  const z=rear[2]+k*.73*(1-Math.cos(a))-layer*.09*k*Math.cos(a)
  return [x,y,z]
}
export type Part = {name:string, geom:BufferGeometry}
function chamber(side:number,atrial:boolean):Part[] {
  const low=atrial?base:tip, high=atrial?roof:base
  const y=(v:number)=>low+(high-low)*v
  const inn=side>0?'#2c6667':'#424e78', out=side>0?'#507c79':'#575d87'
  const rim=side>0?'#a3bdb0':'#a3a0b6'
  const name=(atrial?'atrium-':'ventriculus-')+(side>0?(atrial?'sinistrum':'sinister'):(atrial?'dextrum':'dexter'))
  const at=(u:number,v:number,l:number)=>bowl(u,y(v),side,l)
  return [
    {name,geom:surface(52,70,(u,v)=>at(u,v,0),inn,.095)},
    {name:name+'-epicardium',geom:surface(50,55,(u,v)=>at(u,v,1),out)},
    {name:name+'-sectio',geom:surface(5,85,(u,v)=>at(1,v,u),rim,.11)},
    {name:name+'-basis',geom:surface(44,4,(u,v)=>at(u,1,v),rim)},
  ]
}
const holeQ=.61, holeY=-.53, rq=.218, ry=.18
function septum(diseased:boolean):Part[] {
  const result:Part[]=[]
  // Rectangular domain, paved around an elliptical opening. The opposing surfaces
  // share the tunnel's two perimeter loops exactly; no masking plane is used.
  for (const side of [-1,1]) {
    const inner=(a:number,w:number):Point=>{
      const dx=Math.cos(a),dy=Math.sin(a)
      const limit=Math.min(Math.abs(dx)<1e-9?Infinity:(dx>0?1-holeQ:-holeQ)/dx,Math.abs(dy)<1e-9?Infinity:(dy>0?base-holeY:tip-holeY)/dy)
      return wall(holeY+dy*(ry+(limit-ry)*w),holeQ+dx*(rq+(limit-rq)*w),side)
    }
    const tint=side>0?'#79a496':'#85859d'
    // Include all four corner rays exactly so the boundary meets the chamber shells.
    const corners=[0,tau,...[0,1].flatMap(q=>[tip,base].map(y=>(Math.atan2(y-holeY,q-holeQ)+tau)%tau))].sort((a,b)=>a-b)
    for(let i=1;i<corners.length;i++) result.push({name:'septum-interventriculare',geom:surface(20,35,(u,v)=>inner(corners[i-1]+(corners[i]-corners[i-1])*u,v),tint)})
    if(!diseased) result.push({name:'septum-musculare',geom:surface(80,8,(u,v)=>wall(holeY+ry*v*Math.sin(tau*u),holeQ+rq*v*Math.cos(tau*u),side),tint)})
    result.push({name:'septum-interatriale',geom:surface(28,30,(u,v)=>wall(base+.00001+(roof-base-.00001)*v,u,side),tint)})
  }
  result.push({name:'septum-sectio',geom:surface(8,100,(u,v)=>wall(tip+(roof-tip)*v,1,u*2-1),'#b9c7b5')})
  if(diseased) result.push({name:'ostium-musculare',geom:surface(96,14,(u,v)=>{
    const radius=1-.07*Math.sin(Math.PI*v)
    return wall(holeY+ry*radius*Math.sin(tau*u),holeQ+rq*radius*Math.cos(tau*u),v*2-1)
  },'#9a817d',.12)})
  return result
}

export const aortic:Point[]=[[.40,.29,.19],[.29,.64,.21],[.18,1.22,.18],[.13,1.59,.11],[.29,1.8,-.05],[.57,1.80,-.26],[.81,1.59,-.39],[.86,1.12,-.49]]
export const pulmonary:Point[]=[[-.55,.21,.23],[-.47,.65,.39],[-.36,1.09,.45],[-.13,1.36,.57],[.22,1.48,.57]]
function pipe(name:string,points:Point[],r:number,tint:string,open=false):Part[]{
  const spine=curve(points), frames=spine.computeFrenetFrames(48,false)
  const sample=(u:number,v:number,l:number):Point=>{
    const f=clamp(v*48,0,47.99999),j=Math.floor(f)
    const t=spine.getTangentAt(v)
    // A parallel-transport reference avoids a twist where the arch reverses.
    const b=frames.binormals[j].clone().lerp(frames.binormals[j+1],f-j).normalize()
    const n=new Vector3().crossVectors(b,t).normalize()
    let a=u*tau
    if(open){
      const front=new Vector3(0,0,1)
      const cut=Math.atan2(front.dot(b),front.dot(n))
      const aperture=.94*(1-smooth(clamp((v-.61)/.31,0,1)))
      a=cut+aperture+u*(tau-2*aperture)
    }
    const pt=spine.getPointAt(v).addScaledVector(n,Math.cos(a)*r*l).addScaledVector(b,Math.sin(a)*r*l)
    return pt.toArray() as Point
  }
  const parts=[{name,geom:surface(38,48,(u,v)=>sample(u,v,1),tint)},
    {name:name+'-lumen',geom:surface(38,48,(u,v)=>sample(u,v,.82),new Color(tint).multiplyScalar(.57).getStyle())},
    {name:name+'-rim',geom:surface(38,3,(u,v)=>sample(u,1,.82+.18*v),tint)}]
  if(open) for(const edge of [0,1]) parts.push({name:name+'-cut',geom:surface(3,48,(u,v)=>sample(edge,v,.82+.18*u),tint)})
  return parts
}
export function anatomy(diseased:boolean):Part[]{
  const parts=[...septum(diseased),...pipe('aorta-ascendens',aortic,.148,'#8aaca0',true),...pipe('truncus-pulmonalis',pulmonary,.144,'#7892b9',true),
    ...pipe('arteria-pulmonalis-dextra',[[-.16,1.405,.48],[-.48,1.46,.24],[-.87,1.41,-.07]],.09,'#859abf'),
    ...pipe('vena-cava-superior',[[-.89,.60,-.16],[-.94,1.05,-.15],[-.91,1.52,-.16]],.126,'#65799e'),
    ...pipe('vena-pulmonalis',[[.88,.63,-.25],[1.08,.83,-.27],[1.28,.91,-.29]],.09,'#738f99')]
  for(const side of [-1,1]) {
    parts.push(...chamber(side,false),...chamber(side,true))
    for(let i=0;i<7;i++){
      const pts:Point[]=[]
      for(let j=0;j<=7;j++){
        const v=j/7,y=-1.29+i*.071+v*(.47+.09*Math.sin(i))
        const u=.23+.081*i + .12*v+ .06*Math.sin(v*3+i)
        const p=bowl(u,y,side,0); p[0]-=side*.009;p[2]+=.012
        pts.push(p)
      }
      const g=curve(pts),frames=g.computeFrenetFrames(24,false)
      parts.push({name:'trabecula-carnea',geom:surface(8,24,(u,v)=>{
        const j=Math.min(24,Math.round(v*24)), r=.022*(Math.sin(v*Math.PI)**.6)
        return g.getPointAt(v).addScaledVector(frames.normals[j],r*Math.sin(tau*u)).addScaledVector(frames.binormals[j],r*Math.cos(tau*u)).toArray() as Point
      },side>0?'#4b7975':'#5b6584')})
    }
  }
  for (let i=0;i<3;i++){
    const x=.18+i*.135,z=.029-i*.1,y=1.76+.05*Math.sin(i)
    parts.push(...pipe('ramus-arcus-aortae',[[x,y,z],[x-.01,y+.15,z-.025],[x-.06+i*.042,y+.29-i*.035,z-.06]],.049-i*.003,'#99b3a6'))
  }
  return parts
}
export const anchors:Record<'septum'|'leftVentricle'|'rightVentricle'|'pulmonaryTrunk',Point>={
  septum:wall(holeY-ry,holeQ,1),leftVentricle:[.60,-.49,.07],rightVentricle:[-.62,-.43,.13],pulmonaryTrunk:[-.34,1.11,.46]
}
