import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { makeGrain, surface } from './tissues.ts';
import { readSpecimen } from './geometry.ts';
import { cardiacPack, coronaryEffect, displacement, landmarks, opening, structures,
  anteriorWallWeight, type Comparison } from './heartCycle.ts';

type Layer = ReturnType<typeof readSpecimen>[number];
type Span = Layer['batch']['spans'][number];
const V = T.Vector3;
const wall = new T.Color('#a4483d');
const injured = new T.Color('#492051');
const plug = new T.Color('#ffc55c');
const distal = new T.Color('#723334');
const artery = new T.Color('#e85641');

// A few source triangles span an entire cusp. Before bending, bisect their
// edges on the original planar surface. Adjacent faces share a midpoint.
function subdivide(points:Float32Array, shade:Uint8Array, faces:Uint32Array) {
  const positions=Array.from(points), tones=Array.from(shade);
  const indices=new Uint32Array(4*faces.length);
  const edges=new Map<number,number>();
  function midpoint(a:number,b:number) {
    const key=Math.min(a,b)*shade.length+Math.max(a,b);
    const previous=edges.get(key);
    if (previous!==undefined) return previous;
    const id=tones.length;
    for(let i=0;i<3;i++) positions.push((points[a*3+i]+points[b*3+i])*.5);
    tones.push(Math.round((shade[a]+shade[b])*.5));
    edges.set(key,id);
    return id;
  }
  for(let i=0;i<faces.length;i+=3) {
    const a=faces[i],b=faces[i+1],c=faces[i+2];
    const ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);
    indices.set([a,ab,ca,b,bc,ab,c,ca,bc,ab,bc,ca],4*i);
  }
  return {points:Float32Array.from(positions), shade:Uint8Array.from(tones),faces:indices};
}

function partMesh(layer:Layer, span:Span, affected:boolean, kind:Comparison, material:T.Material) {
  const {part,vertex,index}=span;
  const {positions,indices,shade}=layer.batch;
  let data={
    points:positions.slice(vertex*3,(vertex+part.vertexCount)*3),
    shade:shade.slice(vertex,vertex+part.vertexCount),
    faces:indices.slice(index,index+part.indexCount).map(i=>i-vertex),
  };
  const valve=kind!=='infarction' && part.system==='cardiac';
  if(valve) for(let pass=0;pass<(kind==='aortic'?2:1);pass++) {
    data=subdivide(data.points,data.shade,data.faces);
  }
  const base=data.points, count=base.length/3;
  const moving=base.slice();
  const offset=new Float32Array(base.length);
  const original=new Float32Array(base.length);
  const change=new Float32Array(base.length);
  const colors=new Float32Array(base.length);
  const geometry=new T.BufferGeometry();
  const pos=new T.BufferAttribute(moving,3);
  const rgb=new T.BufferAttribute(colors,3);
  geometry.setAttribute('position',pos);
  geometry.setAttribute('cavity',new T.BufferAttribute(data.shade,1,true));
  geometry.setAttribute('pigment',rgb);
  geometry.setAttribute('selected',new T.BufferAttribute(new Uint8Array(count),1));
  geometry.setIndex(new T.BufferAttribute(data.faces,1));

  const tone = valve ? new T.Color(kind==='aortic'?'#e7c49f':'#eaccaa') :
    part.system==='arterial' ? artery : wall;
  const colour=tone.clone();
  const point=new V();
  const goal=new T.Color();
  let dynamicColour=false;
  for (let i=0;i<base.length;i+=3) {
    point.fromArray(base,i);
    colour.copy(tone);
    if (valve) {
      const delta=displacement(part.id,point);
      delta.toArray(offset,i);
      const edge = Math.min(1,delta.length()/.008);
      colour.multiplyScalar(.89+edge*.16);
      if (affected && kind==='aortic') {
        // Warm highlights identify stiff regions. No clinical calcium score.
        const {x,y,z}=point;
        const marbling=.5+.24*Math.sin(x*1480+y*1380)+.22*Math.cos(z*1520-x*535);
        const mineral=T.MathUtils.smoothstep(marbling*edge,.14,.58);
        colour.multiplyScalar(.76).lerp(new T.Color('#fff3d6'),mineral);
      }
    } else if (affected && kind==='infarction') {
      const state=coronaryEffect(part.id,point,1);
      if (state==='wall') {
        // THREE.Color.sub clamps negative channels. Preserve the loss of red.
        goal.copy(wall).lerp(injured,anteriorWallWeight(point));
        change[i]=goal.r-wall.r;
        change[i+1]=goal.g-wall.g;
        change[i+2]=goal.b-wall.b;
        dynamicColour=true;
      } else if (state==='obstruction') colour.copy(plug);
      else if (state==='downstream') colour.copy(distal);
    }
    colour.toArray(original,i);
  }
  colors.set(original);
  geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,material);
  mesh.name=part.id;
  mesh.frustumCulled=false;
  let previous=NaN;
  function update(t:number) {
    const scalar=valve ? opening(kind,t,affected) : T.MathUtils.smoothstep(t,.32,.88);
    if (scalar===previous) return;
    previous=scalar;
    if (valve) {
      for (let i=0;i<base.length;i++) moving[i]=base[i]+offset[i]*scalar;
      pos.needsUpdate=true;
      geometry.computeVertexNormals();
    }
    if (dynamicColour) {
      for (let i=0;i<colors.length;i++) colors[i]=original[i]+change[i]*scalar;
      rgb.needsUpdate=true;
    }
  }
  return {mesh,update};
}

// One context and one orbit. Scissoring prevents either side crossing into
// the other when zoomed. No independent clocks or mismatched camera phases.
export function heartRenderer(canvas:HTMLCanvasElement, bytes:ArrayBuffer, kind:Comparison) {
  const layers=readSpecimen(bytes,cardiacPack.items[0].ids);
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  const camera=new T.OrthographicCamera(-1,1,1,-1,.01,8);
  const controls=new OrbitControls(camera,canvas);
  controls.minZoom=.5;
  controls.maxZoom=6;
  controls.enablePan=false;
  controls.rotateSpeed=.72;
  const grain=makeGrain();
  const noCut=new T.Vector4(0,0,0,1);
  const materials=layers.map(l=>surface(l.system,grain,noCut));
  const included=new Set(structures[kind]);
  const views=[false,true].map(affected=>{
    const scene=new T.Scene();
    const pieces=layers.flatMap((l,i)=>l.batch.spans.filter(s=>included.has(s.part.id))
      .map(span=>partMesh(l,span,affected,kind,materials[i])));
    scene.add(...pieces.map(p=>p.mesh));
    return {scene,pieces};
  });
  const {centre,axis}=landmarks[kind];
  const widthByType={aortic:.035,mitral:.061,infarction:.142};
  const span=widthByType[kind];
  let width=0,height=0,stack=false;
  const draw=()=>{
    if (!width || !height) return;
    renderer.setScissorTest(true);
    views.forEach(({scene},i)=>{
      const x=stack ? 0 : i*width;
      const y=stack ? (1-i)*height : 0;
      renderer.setScissor(x,y,width,height);
      renderer.setViewport(x,y,width,height);
      renderer.render(scene,camera);
    });
    renderer.setScissorTest(false);
  };
  const reset=()=>{
    controls.target.copy(centre);
    camera.position.copy(centre).addScaledVector(axis,2);
    camera.zoom=1;
    camera.updateProjectionMatrix();
    controls.update();
    draw();
  };
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    stack=w<610 && h>w*.82;
    canvas.dataset.layout=stack?'stack':'pair';
    width=stack?w:Math.floor(w/2);
    height=stack?Math.floor(h/2):h;
    if (!width || !height) return;
    const scale=span/Math.max(1,Math.min(width*.91,height*.82));
    camera.top=height*scale/2;
    camera.bottom=-camera.top;
    camera.right=width*scale/2;
    camera.left=-camera.right;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
    renderer.setSize(w,h,false);
    draw();
  }
  const observer=new ResizeObserver(resize);
  reset();
  resize();
  observer.observe(canvas);
  controls.addEventListener('change',draw);
  return {
    progress(t:number) {
      for(const view of views) for (const piece of view.pieces) piece.update(t);
      draw();
    },
    reset,
    zoom(step:number){
      camera.zoom=T.MathUtils.clamp(camera.zoom*step,.5,6);
      camera.updateProjectionMatrix();
      draw();
    },
    dispose(){
      observer.disconnect();
      controls.removeEventListener('change',draw);
      controls.dispose();
      for (const view of views) for(const p of view.pieces) p.mesh.geometry.dispose();
      for(const material of materials) material.dispose();
      grain.dispose();
      renderer.dispose();
    },
  };
}
