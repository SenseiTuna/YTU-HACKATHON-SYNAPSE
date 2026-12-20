import { useLayoutEffect, useMemo } from 'react';
import {
  CatmullRomCurve3, Color, MathUtils, MeshStandardMaterial, ShaderMaterial,
  SphereGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { corticalPoint, routes, sites } from './Brain';

type XY = [number, number];
type Population = 'focus' | 'neighbor' | 'distant' | 'background';

const palette = {
  resting: new Color('#245457'), awake: new Color('#afdfd2'),
  origin: new Color('#ff9f42'), recruited: new Color('#f4bc74'),
};
const ease = MathUtils.smoothstep;

// Lay each axon along the local cortical folds, including between control points.
function fiber(points: XY[], radius: number) {
  const path = new CatmullRomCurve3(points.map(([x,y]) => new Vector3(x,y,0)));
  const samples = path.getSpacedPoints(Math.max(20, Math.ceil(path.getLength()*180)));
  const onCortex = samples.map(v => new Vector3(...corticalPoint(v.x,v.y,.034)));
  return new TubeGeometry(new CatmullRomCurve3(onCortex), samples.length*2, radius, 7, false);
}

const centers: XY[] = [[0,0],[-.095,.076],[.065,.094],[.088,-.079]];
function population(site: Population, index:number) {
  const [x,y] = sites[site];
  const [dx,dy] = centers[index];
  const cx=x+dx, cy=y+dy;
  const arms:TubeGeometry[]=[];
  for(let j=0;j<4;j++){
    const angle=j*Math.PI*.5+index*.76+.22;
    const dir=new Vector2(Math.cos(angle),Math.sin(angle));
    const point=(length:number,side:number):XY=>[cx+length*dir.x-side*dir.y,cy+length*dir.y+side*dir.x];
    arms.push(fiber([[cx,cy],point(.035,.005),point(.074,-.008)],.0048));
    arms.push(fiber([point(.048,-.002),point(.064,-.022),point(.08,-.025)],.0025));
    arms.push(fiber([point(.032,.005),point(.045,.015),point(.063,.019)],.0035));
  }
  // Each population unit carries a curved activity trace, so synchrony can
  // also be read from the changing extent of a trace, independent of colour.
  const trace=fiber([[cx,cy],[cx+.028,cy+.015],[cx+.052,cy+.022],[cx+.075,cy+.046]],.007);
  return { pos:corticalPoint(cx,cy,.030), arms, trace };
}
const groups = (Object.keys(sites) as Population[]).map(site=>({
  site, cells: centers.slice(0,site==='background'?3:4).map((_,i)=>population(site,i)),
}));
function fascicle(curve:CatmullRomCurve3,radius:number) {
  const frames=curve.computeFrenetFrames(90,false)
  return [-2,-1,0,1,2].map(k=>{
    const pts=curve.getSpacedPoints(90).map((p,i)=>{
      const t=i/90
      const normal=frames.normals[i], binormal=frames.binormals[i]
      const a=k*1.256+Math.sin(t*5)*.38
      const extent=radius*(.18+.82*Math.sin(t*Math.PI)**.48)
      return p.addScaledVector(normal,extent*Math.cos(a)).addScaledVector(binormal,extent*Math.sin(a))
    })
    return new TubeGeometry(new CatmullRomCurve3(pts),100,radius*.38,8,false)
  })
}
const localFiber=fascicle(routes[0],.021)
const longFiber=fascicle(routes[1],.029)
const soma = new SphereGeometry(.020,14,9);

// An advancing differentiable colour front leaves a continuous trace. The
// recruited territory remains visible even when playback stops at the endpoint.
function Connection({geometry,progress}:{geometry:TubeGeometry;progress:number}) {
  const material=useMemo(()=>new ShaderMaterial({
    uniforms:{advance:{value:0},rest:{value:palette.resting},waveColor:{value:palette.origin}},
    vertexShader:`varying float distanceAlong; varying float vAcross;
    void main(){distanceAlong=uv.x;vAcross=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float distanceAlong; varying float vAcross;
    uniform float advance; uniform vec3 rest,waveColor;
    void main(){
      float t=smoothstep(distanceAlong-.035,distanceAlong+.035,advance*1.09-.045);
      float fibre=.78+.22*cos(vAcross*6.283);
      gl_FragColor=vec4(mix(rest,waveColor,t)*fibre,1.);
      #include <colorspace_fragment>
    }`,
  }),[]);
  useLayoutEffect(()=>{material.uniforms.advance.value=progress;},[material,progress]);
  return <mesh geometry={geometry} material={material}/>;
}

function Neuron({cell,phase,index,group,recruitment}:{cell:ReturnType<typeof population>;phase:number;index:number;group:number;recruitment:number}) {
  const material=useMemo(()=>new MeshStandardMaterial({roughness:.68}),[]);
  // Nonsynchronous slow baseline in both specimens. Local recruitment aligns
  // the trajectories gradually; no full-field or abrupt brightness changes.
  const independent=.5+.5*Math.sin(phase*14+index*1.76+group*2.11);
  const synchronous=.5+.5*Math.sin((phase-.32)*18);
  const activity=MathUtils.lerp(independent,synchronous,recruitment);
  useLayoutEffect(()=>{
    material.color.copy(palette.resting).lerp(palette.awake,.12+.55*independent)
      .lerp(group===0?palette.origin:palette.recruited,recruitment*(.77+.23*activity));
  },[material,group,independent,activity,recruitment]);
  const trace=useMemo(()=>cell.trace.clone(),[cell]);
  useLayoutEffect(()=>{
    // Whole axial rings preserve the shape of the growing curved trace.
    const ringCount=Math.floor(trace.index!.count/42);
    trace.setDrawRange(0,42*Math.round(ringCount*(.20+.8*activity)));
  },[trace,activity]);
  return <group>
    {cell.arms.map((g,i)=><mesh key={i} geometry={g} material={material}/>)}
    <mesh geometry={trace} material={material}/>
    <mesh geometry={soma} material={material} position={cell.pos} scale={.90+.68*activity+.58*recruitment}/>
  </group>;
}

export function Network({diseased,phase,spread}:{diseased:boolean;phase:number;spread:boolean}) {
  const stage=(a:number,b:number)=>diseased?ease(phase,a,b):0;
  const recruited=[stage(.30,.49),stage(.61,.69),spread?stage(.88,.96):0,0];
  return <group name="cortical-network">
    {localFiber.map((g,i)=><Connection key={i} geometry={g} progress={stage(.47,.64)}/>)}
    {longFiber.map((g,i)=><Connection key={i} geometry={g} progress={spread?stage(.69,.91):0}/>)}
    {groups.map(({site,cells},group)=><group key={site} name={'population-'+site}>
      {cells.map((cell,index)=><Neuron key={index} {...{cell,phase,index,group}} recruitment={recruited[group]}/>)}
    </group>)}
    <object3D name="focus" position={corticalPoint(...sites.focus,.04)}/>
    <object3D name="distant" position={corticalPoint(...sites.distant,.04)}/>
  </group>;
}
