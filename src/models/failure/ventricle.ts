import {
  BufferGeometry, CanvasTexture, CatmullRomCurve3, Float32BufferAttribute, RepeatWrapping,
  SRGBColorSpace, TubeGeometry, Vector3,
} from 'three'

type Sample = (u: number, v: number, contraction: number) => Vector3
const pi = Math.PI
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** A longitudinal half shell. The apical outer landmark never moves.
 * At the base both orifices retain their annular diameter throughout the beat. */
function surface(t: number, angle: number, inner: boolean, amount = 0) {
  const apex = inner ? -1.64 + .56 * amount : -1.96
  const y = lerp(apex, .46, t)
  const fullness = Math.pow(Math.max(.00001, Math.sin(t * pi * .69)), .72) / Math.pow(Math.sin(pi * .69), .72)
  const shortening = inner ? 1 - .57 * amount * Math.pow(Math.sin((1-t)*pi/2), .81) : 1
  const radius = (inner ? .81 : 1.03) * fullness * shortening
  const x0 = .03 + .49 * Math.pow(1-t,1.45)
  return new Vector3(x0 + radius*Math.cos(angle), y, .12 - radius*.81*Math.sin(angle))
}

function surfaceGrid(sample: Sample, rows: number, cols: number, morph = false) {
  const indices: number[] = [], uv: number[] = []
  for (let r=0; r<=rows; r++) for(let c=0;c<=cols;c++) {
    uv.push(r/rows,c/cols)
    if (r<rows && c<cols) {
      const a=r*(cols+1)+c, b=a+cols+1
      indices.push(a,b,a+1,b,b+1,a+1)
    }
  }
  function build(amount: number) {
    const points: number[] = []
    for (let r=0;r<=rows;r++) for(let c=0;c<=cols;c++) points.push(...sample(r/rows,c/cols,amount).toArray())
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(points,3))
    g.setAttribute('uv',new Float32BufferAttribute(uv,2))
    g.setIndex(indices); g.computeVertexNormals()
    return g
  }
  const base=build(0)
  if (morph) {
    const end=build(1)
    base.morphAttributes.position=[end.getAttribute('position') as Float32BufferAttribute]
    base.morphAttributes.normal=[end.getAttribute('normal') as Float32BufferAttribute]
    end.dispose()
  }
  return base
}

export function vesselLine(points: Vector3[], radius: number, segments = 80) {
  return new TubeGeometry(new CatmullRomCurve3(points),segments,radius,6,false)
}

// The ventricular mesh interpolates between these two endocardial positions.
export function papillaryRoot(sign:number, amount:number) {
  const angle = sign < 0 ? 2.12 : 1.12
  return surface(.42,angle,true,0).lerp(surface(.42,angle,true,1),amount)
}

export function buildVentricle() {
  const cutFace = (theta: number) => surfaceGrid((u,v,a) => {
    const p=surface(u,theta,false).lerp(surface(u,theta,true,a),v)
    p.z += .014 * Math.sin(pi*v)
    return p
  },72,10,true)
  const outline = (theta: number,inner: boolean) =>
    vesselLine(Array.from({length:65},(_,j)=>surface(j/64,theta,inner).add(new Vector3(0,0,.027))),inner ? .009 : .012)
  // The anterior portion of the right ventricular free wall appears in this oblique plane.
  const crescent = (u: number,v: number,inner: boolean) => {
    const t=.12+u*.88
    const septum=surface(t,pi,false)
    const width=.57*Math.pow(Math.sin(pi*u*.88),.9)
    const fraction = inner ? .76 : 1
    return new Vector3(septum.x - width*fraction*(1+Math.cos(pi*v))/2,
      septum.y + .19*u, .055 - width*.77*Math.sin(pi*v))
  }
  const rvWall=surfaceGrid((u,v)=>crescent(u,0,false).lerp(crescent(u,0,true),v),60,4)
  const rvLumen=surfaceGrid((u,v)=>crescent(u,v,true),60,22)
  const rvShell=surfaceGrid((u,v)=>crescent(u,v,false),60,22)
  // Low, irregular ridges run over the posterior endocardium. Both ends follow the wall morph.
  const ridges = Array.from({length:11},(_,i)=>surfaceGrid((u,v,a)=>{
    const t=.105+.64*u + .022*Math.sin(i*3)
    const theta=.29+i*.245+.105*Math.sin(u*6+i)+.075*(v-.5)
    const p=surface(t,theta,true,a)
    p.z += .018 + .034*Math.sin(v*pi)*Math.pow(Math.sin(pi*u),.7)
    return p
  },28,4,true))
  return {
    shell:surfaceGrid((u,v)=>surface(u,pi*v,false),70,48),
    interior:surfaceGrid((u,v,a)=>surface(u,pi*v,true,a),70,48,true),
    // The section passes through a filled chamber. Show its continuous blood column
    // just below the cut plane, with a rounded edge against the moving endocardium.
    bloodSection:surfaceGrid((u,v,a)=>{
      const left=surface(u,pi,true,a), right=surface(u,0,true,a)
      const p=left.clone().lerp(right,v)
      const breadth=right.x-left.x
      p.z -= breadth*(.025+.052*Math.pow(Math.sin(Math.PI*v),.65))
      return p
    },70,36,true),
    left:cutFace(pi),right:cutFace(0), reference:[outline(pi,true),outline(0,true)],
    rim:[outline(pi,false),outline(0,false)], rvWall,rvLumen,rvShell,ridges,
  }
}

/** Fine local striations give the exposed muscle face an anatomical grain. */
export function muscleTexture() {
  const canvas=document.createElement('canvas')
  canvas.width=512; canvas.height=160
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#c9c9c9'; ctx.fillRect(0,0,512,160)
  let seed=17
  const sample=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
  for(let i=0;i<3300;i++){
    const x=sample()*545-22, y=sample()*170-5, length=2+sample()*14
    const tone=sample()>.47 ? 234 : 96
    ctx.strokeStyle='rgba('+tone+','+tone+','+tone+','+(.10+sample()*.31)+')'
    ctx.lineWidth=.45+sample()*1.1
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+length*.6,y+1.5,x+length,y+2+4*Math.sin(x/85+y/60));ctx.stroke()
  }
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace; texture.wrapS=RepeatWrapping
  return texture
}
