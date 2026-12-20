import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { layers, type Part, type Preset } from './catalog.ts';
import type { unpack } from './geometry.ts';
import { fibreAxes, isMuscle, makeGrain, soften, surface } from './tissues.ts';
import type { Aspect } from './practicals.ts';
import { relief } from './relief.ts';
import { connectionMesh, connections, endpoints, linkParts, members, type Connection } from './connections/index.ts';

type Packed = ReturnType<typeof unpack>;
type View = Preset | 'fit';
export type Section = 'off' | 'coronal' | 'sagittal' | 'axial';
export type Filters = {
  hidden?: Set<string>; study?: boolean;
  connections?: boolean; connectionLayers?:Set<string>; detail?: Connection;
  clearCornea?: boolean;
  layers: Set<string>; selected: Set<string>; isolate: boolean; split: boolean; labels: boolean;
};
export type Pin = { element: HTMLElement; anchor: T.Vector3; side: number; system: string };
type StudyPin = {element: HTMLElement; ids:string[]};
export const boxFor = (p: Part) => new T.Box3(new T.Vector3().fromArray(p.bounds), new T.Vector3().fromArray(p.bounds, 3));

function pigment(part: Part, base: string) {
  const n = part.name.toLowerCase();
  if (part.system === 'cardiac') {
    if (/valve|cusp|leaflet/.test(n)) return '#edd5b3';
    if (/cavity/.test(n)) return '#8e3f42';
    return /atrium/.test(n) ? '#a55249' : '#ac453b';
  }
  if (part.system === 'muscular') return '#b34c40';
  if (part.system === 'arterial') return /pulmonary/.test(n) ? '#bd5a58' : '#e85448';
  if (part.system === 'nervous' && /ventricle|cerebral aqueduct|interventricular foramen/.test(n)) return '#77cbe7';
  if (/^pons$/.test(n)) return '#e9c198';
  if (part.system === 'respiratory' && /bronchopulmonary/.test(n)) {
    const id = Number(part.id.slice(-3));
    // Related hues for each lobe. Within-lobe differences are study cues.
    const palette = id>=762 || id<=745 ? ['#d88a85','#efafa1','#c9807d','#e89c94','#d28f8d'] :
      id>=759 ? ['#e7a38e','#f6b99d','#d79182'] : ['#b96771','#d58182','#a95763','#de998a','#c27174'];
    return palette[id%palette.length];
  }
  if (part.system === 'urinary') {
    if (/pyramid/.test(n)) return '#b96057';
    if (/column/.test(n)) return '#d28a71';
    if (/minor calyx/.test(n)) return '#ffdeaa';
    if (/major calyx/.test(n)) return '#e8ae70';
    if (/renal pelvis/.test(n)) return '#eece96';
  }
  if (part.system === 'digestive') {
    if (/liver|hepatovenous|^porta hepatis|^(left|right) .*segment|^quadrate lobe|^caudate lobe/.test(n)) return '#983831';
    if (/gallbladder|bile duct/.test(n)) return '#72a680';
    if (/pancrea/.test(n)) return '#e8ae68';
    if (/colon|taenia/.test(n)) return '#c77c61';
    if (/mesentery/.test(n)) return '#ebbb88';
    if (/teeth|tooth/.test(n)) return '#ffefdb';
    if (/stomach/.test(n)) return '#e5867e';
  }
  if (part.system === 'sensory') {
    if (/sclera|vitreous|cornea/.test(n)) return '#e6ebea';
    if (/^pupil/.test(n)) return '#14110f';
    if (/^iris/.test(n)) return '#7c5534';
    if (/schlemm|trabecular meshwork/.test(n)) return '#725347';
    if (/choroid|ciliary body/.test(n)) return '#823f35';
    if (/retina/.test(n)) return '#df8761';
    if (/fovea|macula/.test(n)) return '#edb653';
    if (/lens|aqueous humor/.test(n)) return '#c1d9de';
  }
  if (/cartilage|ligament|tendon/.test(n)) return '#c4d4ce';
  if (part.system === 'lymphatic' && /spleen/.test(n)) return '#9d526d';
  if (part.system === 'urinary') return /kidney|renal/.test(n) ? '#b6594c' : '#ecc182';
  if (part.system === 'respiratory' && /bronch(us|ial)|trachea/.test(n)) return '#c5b79b';
  if (part.system === 'nervous' && !/nerve|ganglion|cord/.test(n)) return '#e2b09f';
  return base;
}

// One indexed draw per system. CPU picking uses individual meshes.
function batch(system: string, data: Packed, grain: T.Data3DTexture, plane: T.Vector4) {
  soften(data);
  const {positions, normals, shade, indices, spans} = data;
  const color = new Uint8Array(positions.length);
  const selected = new Uint8Array(shade.length);
  const iris = system==='sensory' ? new Float32Array(shade.length*2) : undefined;
  const base = layers.find(s => s.id === system)!.color;
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new T.BufferAttribute(normals, 3, true));
  geometry.setAttribute('cavity', new T.BufferAttribute(shade, 1, true));
  geometry.setAttribute('pigment', new T.BufferAttribute(color, 3, true));
  geometry.setAttribute('selected', new T.BufferAttribute(selected, 1, true));
  if(iris) geometry.setAttribute('iris',new T.BufferAttribute(iris,2));
  const draw = new Uint32Array(indices.length);
  geometry.setIndex(new T.BufferAttribute(draw, 1));
  if (isMuscle(system)) geometry.setAttribute('axis',fibreAxes(data));
  const mesh = new T.Mesh(geometry, surface(system,grain,plane));
  // The same corneal triangles can be rendered as a thin clear surface.
  // Keep them out of the opaque draw and the ray cast only in that view.
  const clearSurface=system==='sensory' && spans.some(s=>s.part.id==='HRAF0041')
    ? new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{clipAt:{value:plane}},
      vertexShader:`
        varying vec3 vPosition,vNormal;
        void main(){vPosition=position;vNormal=normalMatrix*normal;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`
        varying vec3 vPosition,vNormal;
        uniform vec4 clipAt;
        void main(){
          if(dot(vPosition,clipAt.xyz)>clipAt.w)discard;
          vec3 n=normalize(vNormal);
          float edge=pow(1.-abs(n.z),3.);
          float gleam=pow(max(dot(n,normalize(vec3(-.29,.35,1.))),0.),130.);
          gl_FragColor=vec4(.81,.94,1.,.055+.43*edge+.76*gleam);
          #include <colorspace_fragment>
        }`,
    })) : null;
  if(clearSurface) {
    clearSurface.geometry.setAttribute('position',geometry.getAttribute('position'));
    clearSurface.geometry.setAttribute('normal',geometry.getAttribute('normal'));
    const cornea=spans.find(s=>s.part.id==='HRAF0041')!;
    clearSurface.geometry.setIndex(new T.BufferAttribute(indices.subarray(cornea.index,cornea.index+cornea.part.indexCount),1));
    mesh.add(clearSurface);
  }
  // Reveal a selected organ even behind the rib cage, without recoloring its isolated view.
  const ghost = new T.BufferGeometry();
  ghost.setAttribute('position', geometry.getAttribute('position'));
  const overlay = new T.Mesh(ghost, new T.MeshBasicMaterial({
    color: 0x49eddf, transparent: true, opacity: .32, depthWrite: false, depthFunc: T.GreaterDepth,
  }));
  mesh.add(overlay);
  const pieces = spans.map(({part, index, vertex}) => {
    const tint = new T.Color(pigment(part, base));
    const b=part.bounds;
    const eye=iris && /^iris\b/i.test(part.name);
    for (let i = 3*vertex; i < 3*(vertex + part.vertexCount); i += 3) {
      color[i] = Math.round(255*tint.r);
      color[i+1] = Math.round(255*tint.g);
      color[i+2] = Math.round(255*tint.b);
      if(eye && iris) {
        const j=2*(i/3);
        iris[j]=(2*positions[i]-b[0]-b[3])/(b[3]-b[0]);
        iris[j+1]=(2*positions[i+1]-b[1]-b[4])/(b[4]-b[1]);
      }
    }
    const shape = new T.BufferGeometry();
    shape.setAttribute('position', geometry.getAttribute('position'));
    const faces = indices.subarray(index, index+part.indexCount);
    shape.setIndex(new T.BufferAttribute(faces, 1));
    const bounds = boxFor(part);
    shape.boundingBox = bounds;
    shape.boundingSphere = bounds.getBoundingSphere(new T.Sphere());
    const pick = new T.Mesh(shape, mesh.material);
    pick.name = part.id;
    return {part, pick, faces, bounds, vertex};
  });
  const box = new T.Box3();
  function update(filters: Filters) {
    mesh.visible = filters.layers.has(system);
    box.makeEmpty();
    if (!mesh.visible) return;
    if(clearSurface) clearSurface.visible=!!filters.clearCornea && !filters.hidden?.has('HRAF0041');
    let next = 0;
    mesh.material.uniforms.emphasis.value = filters.study && !filters.isolate && filters.selected.size ? 1 : 0;
    const occluded = pieces.filter(p => !filters.study && !filters.isolate && filters.selected.has(p.part.id));
    overlay.visible = occluded.length > 0;
    if (overlay.visible) {
      if (!ghost.index) ghost.setIndex(new T.BufferAttribute(new Uint32Array(indices.length),1));
      let at = 0;
      for (const {faces} of occluded) { ghost.index!.array.set(faces,at); at += faces.length; }
      ghost.index!.needsUpdate = true;
      ghost.setDrawRange(0,at);
    }
    for (const piece of pieces) {
      const {part, pick, vertex, faces, bounds} = piece;
      const active = filters.selected.has(part.id);
      const half = filters.split && system === 'muscular' && bounds.min.x + bounds.max.x > 0;
      const clear = filters.clearCornea && (part.id==='HRAF0041' || part.id==='HRAF0035');
      pick.visible = !clear && !filters.hidden?.has(part.id) && (filters.isolate ? active : active || !half);
      if (!pick.visible) continue;
      box.union(bounds);
      draw.set(faces, next);
      next += faces.length;
      selected.fill(active && !filters.isolate ? 255 : 0, vertex, vertex + part.vertexCount);
    }
    mesh.visible = next > 0;
    geometry.setDrawRange(0, next);
    geometry.index!.needsUpdate = true;
    geometry.getAttribute('selected').needsUpdate = true;
  }
  return {mesh, pieces, box, update};
}

export function makeScene(canvas: HTMLCanvasElement, onPick: (id: string) => void,
  hover: (id: string, x: number, y: number) => void, direction?: (view: Aspect | 'other') => void) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const camera = new T.OrthographicCamera(-1,1,1,-1,.01,25);
  const scene = new T.Scene();
  const lighting = relief();
  const grain = makeGrain();
  const plane = new T.Vector4(0,0,0,1);
  const links=connections.map(link=>({link,mesh:connectionMesh(link,plane)}));
  scene.add(...links.map(l=>l.mesh));
  function updateLinks() {
    const active=new Set<string>();
    if (filters.connections && !filters.isolate) {
      for(const [system,b] of batches) if(b.mesh.visible && (!filters.connectionLayers || filters.connectionLayers.has(system))) {
        for(const piece of b.pieces) if(piece.pick.visible && linkParts.has(piece.part.id)) active.add(piece.part.id);
      }
    }
    for(const {link,mesh} of links) mesh.visible=members(link).every(id=>active.has(id));
  }
  let aspect: Aspect = 'front';
  const controls = new OrbitControls(camera, canvas);
  controls.zoomToCursor = true;
  controls.minZoom = .35;
  controls.maxZoom = 320;
  controls.rotateSpeed = .67;
  controls.zoomSpeed = 1.15;
  const batches = new Map<string, ReturnType<typeof batch>>();
  let filters: Filters = {layers:new Set(), selected:new Set(), isolate:false, split:false, labels:true};
  let pins: Pin[] = [];
  let studyPins: StudyPin[] = [];
  let settle=0;
  let frame = 0, width = 1, height = 1, panning = false, lastFit: View | null = 'torso';
  let lastFocus: readonly string[] | undefined;
  const temp = new T.Vector3();
  function draw() {
    frame = 0;
    lighting.render(renderer, scene, camera);
    window.clearTimeout(settle);
    for (const pin of studyPins) pin.element.hidden=true;
    if (filters.study && filters.labels && studyPins.length && width>=680) {
      settle=window.setTimeout(placeStudyPins,110);
    }
    if (direction) {
      const d = temp.copy(camera.position).sub(controls.target).normalize();
      const side = (Object.keys(directions) as Aspect[]).find(k=>directions[k].dot(d)>.999);
      direction(side ?? 'other');
    }
    const blocked = [0,0];
    const front = camera.position.z - controls.target.z > 3.75;
    for (const pin of pins) {
      const el = pin.element;
      const point = temp.copy(pin.anchor).project(camera);
      const x = (point.x+1)*width/2, y = (1-point.y)*height/2;
      const left = pin.side < 0;
      const slot = left ? 0 : 1;
      el.hidden = !filters.labels || !front || !batches.get(pin.system)?.mesh.visible || width < 610 ||
        y < 85 || y > height-93 || Math.abs(y - blocked[slot]) < 43 || x < 15 || x > width-15;
      if (el.hidden) continue;
      const edge = Math.max(24, width*.072);
      const span = (left ? x : width-x) - edge - el.offsetWidth;
      if (span < 25) { el.hidden = true; continue; }
      blocked[slot] = y;
      el.style.top = y + 'px';
      el.style.setProperty('--reach', span + 'px');
    }
  }
  const redraw = () => { if (!frame) frame = requestAnimationFrame(draw); };
  const directions = {
    front: new T.Vector3(0,0,1), back: new T.Vector3(0,0,-1),
    left: new T.Vector3(1,0,0), right: new T.Vector3(-1,0,0), superior: new T.Vector3(0,1,.0001),
  };
  function orient(direction: T.Vector3) {
    camera.position.copy(controls.target).addScaledVector(direction.normalize(), 4);
    controls.update();
    redraw();
  }
  function fit(view: View = 'fit', side: Aspect = 'front', focus?: readonly string[]) {
    aspect = side;
    lastFit = view;
    lastFocus = focus;
    const box = new T.Box3();
    if (filters.detail) {
      const [a,b]=endpoints(filters.detail);
      box.setFromPoints([a,b]).expandByScalar(Math.max(.0035,a.distanceTo(b)*1.45));
    } else if (focus?.length) {
      for(const b of batches.values()) if(b.mesh.visible) {
        for(const p of b.pieces) if(p.pick.visible && focus.includes(p.part.id)) box.union(p.bounds);
      }
      if(!box.isEmpty()) box.expandByScalar(Math.max(.002,box.getSize(temp).length()*.24));
    }
    if(box.isEmpty()) for (const b of batches.values()) if (b.mesh.visible) box.union(b.box);
    let spanX = .7, spanY = 1.78;
    controls.target.set(0,.86,0);
    if (view === 'torso') {
      controls.target.set(0,1.28,0);
      spanX = .64;
      spanY = .95;
    } else if (view === 'head') {
      controls.target.set(0,1.565,0);
      spanX = .28;
      spanY = .38;
    } else if (!box.isEmpty()) {
      box.getCenter(controls.target);
      const size = box.getSize(temp);
      const lateral = side==='right' || side==='left';
      spanX = Math.max(.009, lateral ? size.z : size.x) * 1.12;
      spanY = Math.max(.009, side==='superior' ? size.z : size.y) * 1.12;
    }
    const inset = filters.study ? Math.min(162,height*.39) : Math.min(136,height*.21);
    camera.zoom = Math.min(controls.maxZoom, (1 - inset / height) / spanY, width*.91 / height / spanX);
    camera.updateProjectionMatrix();
    orient(directions[side]);
  }
  function resize() {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    camera.left = -.5 * width/height;
    camera.right = -camera.left;
    camera.top = .5;
    camera.bottom = -.5;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, width < 700 ? 1.55 : 2));
    renderer.setSize(width,height,false);
    if (lastFit) fit(lastFit,aspect,lastFocus);
    redraw();
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  controls.addEventListener('change', redraw);
  controls.addEventListener('start', () => { lastFit = null; hover('',0,0); });
  const ray = new T.Raycaster();
  function pick(x: number, y: number) {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2(2*(x-rect.left)/width-1,1-2*(y-rect.top)/height),camera);
    const hits: T.Intersection[] = [];
    for (const b of batches.values()) if (b.mesh.visible) {
      for (const piece of b.pieces) if (piece.pick.visible && ray.ray.intersectsBox(piece.bounds)) {
        piece.pick.raycast(ray,hits);
      }
    }
    if(filters.study) for(const {mesh} of links) if(mesh.visible) mesh.raycast(ray,hits);
    const visible = hits.filter(({point:p})=>plane.x*p.x+plane.y*p.y+plane.z*p.z<=plane.w);
    const depth = (h:T.Intersection) => h.distance - (filters.study && filters.selected.has(h.object.name) ? 2.3 : 0);
    return visible.sort((a,b)=>depth(a)-depth(b))[0]?.object.name ?? '';
  }
  // Label only a surface that the learner can actually pick from this view.
  // Wait for rotation to settle before doing any ray tests.
  function placeStudyPins() {
    const rect = canvas.getBoundingClientRect();
    const rows: number[][]=[[],[]];
    const pieces=[...batches.values()].filter(b=>b.mesh.visible).flatMap(b=>b.pieces.filter(p=>p.pick.visible));
    for (const {element,ids} of studyPins) {
      const candidates=pieces.filter(p=>ids.includes(p.part.id))
        .sort((a,b)=>b.part.indexCount-a.part.indexCount).slice(0,3);
      let placed=false;
      for (const piece of candidates) {
        const pos=piece.pick.geometry.getAttribute('position');
        const faces=piece.faces;
        for(let k=0;k<5;k++){
          if (!k) piece.bounds.getCenter(temp);
          else temp.fromBufferAttribute(pos,faces[Math.floor(faces.length*k/5)]);
          const pt=temp.project(camera);
          const x=(pt.x+1)*width/2, y=(1-pt.y)*height/2;
          const slot=Number(x>width/2);
          if(y<120 || y>height-96 || Math.min(x,width-x)<125 || rows[slot].some(v=>Math.abs(y-v)<56)) continue;
          if(!ids.includes(pick(rect.left+x,rect.top+y))) continue;
          element.hidden=false;
          element.dataset.side=slot?'1':'-1';
          const span=Math.min(x,width-x)-width*.038-element.offsetWidth;
          if(span<28) { element.hidden=true; continue; }
          element.style.top=y+'px';
          element.style.setProperty('--reach',span+'px');
          rows[slot].push(y);
          placed=true;
          break;
        }
        if(placed) break;
      }
    }
  }
  let start: { x: number; y: number; id: number } | undefined;
  let queued = 0;
  function down(e: PointerEvent) {
    start = e.isPrimary && e.button === 0 ? { x:e.clientX, y:e.clientY, id:e.pointerId } : undefined;
    leave();
  }
  function move(e: PointerEvent) {
    if (start && Math.hypot(e.clientX-start.x,e.clientY-start.y) > 5) start = undefined;
    if (e.buttons || e.pointerType === 'touch' || panning || queued) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      const id = pick(e.clientX,e.clientY);
      canvas.style.cursor = id ? 'pointer' : 'grab';
      const rect = canvas.getBoundingClientRect();
      hover(id, e.clientX-rect.left, e.clientY-rect.top);
    });
  }
  function up(e: PointerEvent) {
    if (start && start.id === e.pointerId && !panning) {
      const id = pick(e.clientX,e.clientY);
      if (id) onPick(id);
    }
    start = undefined;
  }
  function leave() {
    cancelAnimationFrame(queued);
    queued = 0;
    hover('',0,0);
  }
  const events = { pointerdown:down, pointerup:up, pointermove:move, pointerleave:leave, pointercancel:leave };
  for (const [name, handler] of Object.entries(events)) canvas.addEventListener(name, handler as EventListener);
  function release(o: T.Object3D) {
    if (o instanceof T.Mesh) { o.geometry.dispose(); o.material.dispose(); }
  }
  function removeLayer(system:string) {
    const previous=batches.get(system);
    if (!previous) return;
    scene.remove(previous.mesh);
    previous.mesh.traverse(release);
    batches.delete(system);
  }
  return {
    has(system:string) { return batches.has(system); },
    retain(layers:Set<string>) {
      for (const system of batches.keys()) if (!layers.has(system)) removeLayer(system);
      updateLinks();
    },
    add(system: string, data: Packed) {
      removeLayer(system);
      const b = batch(system,data,grain,plane);
      batches.set(system,b);
      b.update(filters);
      scene.add(b.mesh);
      updateLinks();
      redraw();
    },
    show(next: Filters, markers: Pin[], annotations:StudyPin[] = []) {
      for (const pin of studyPins) pin.element.hidden=true;
      studyPins=annotations;
      filters = next;
      pins = markers;
      for (const b of batches.values()) b.update(next);
      updateLinks();
      leave();
      redraw();
    },
    fit,
    section(axis: Section, fraction: number) {
      plane.set(0,0,0,1);
      if (axis !== 'off') {
        const box = new T.Box3();
        for (const b of batches.values()) if (b.mesh.visible) box.union(b.box);
        if (!box.isEmpty()) {
          const i = axis==='sagittal' ? 0 : axis==='axial' ? 1 : 2;
          plane.setComponent(i,1);
          plane.w = T.MathUtils.lerp(box.max.getComponent(i),box.min.getComponent(i),fraction);
        }
      }
      leave();
      redraw();
    },
    turn(angle: number) { lastFit = null; orient(new T.Vector3(Math.sin(angle),0,Math.cos(angle))); },
    zoom(scale: number) {
      lastFit = null;
      camera.zoom = T.MathUtils.clamp(camera.zoom*scale,controls.minZoom,controls.maxZoom);
      camera.updateProjectionMatrix();
      redraw();
    },
    pan(on: boolean) {
      panning = on;
      canvas.style.cursor = on ? 'move' : 'grab';
      controls.mouseButtons.LEFT = on ? T.MOUSE.PAN : T.MOUSE.ROTATE;
      controls.touches.ONE = on ? T.TOUCH.PAN : T.TOUCH.ROTATE;
    },
    dispose() {
      window.clearTimeout(settle);
      observer.disconnect();
      controls.dispose();
      for (const [name, handler] of Object.entries(events)) canvas.removeEventListener(name, handler as EventListener);
      cancelAnimationFrame(queued);
      cancelAnimationFrame(frame);
      scene.traverse(release);
      grain.dispose();
      lighting.dispose();
      renderer.dispose();
    },
  };
}
