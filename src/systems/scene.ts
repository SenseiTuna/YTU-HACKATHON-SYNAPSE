import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { layers, type Part, type Preset } from './catalog.ts';
import type { unpack } from './geometry.ts';
import { relief } from './relief.ts';

type Packed = ReturnType<typeof unpack>;
type View = Preset | 'fit';
export type Filters = {
  layers: Set<string>; selected: Set<string>; isolate: boolean; split: boolean; labels: boolean;
};
export type Pin = { element: HTMLElement; anchor: T.Vector3; side: number; system: string };
export const boxFor = (p: Part) => new T.Box3(new T.Vector3().fromArray(p.bounds), new T.Vector3().fromArray(p.bounds, 3));

function pigment(part: Part, base: string) {
  const n = part.name.toLowerCase();
  if (part.system === 'digestive') {
    if (/liver|hepatovenous|^porta hepatis|^(left|right) .*segment|^quadrate lobe|^caudate lobe/.test(n)) return '#983831';
    if (/gallbladder|bile duct/.test(n)) return '#72a680';
    if (/pancrea/.test(n)) return '#e8ae68';
    if (/colon|taenia/.test(n)) return '#c77c61';
    if (/mesentery/.test(n)) return '#ebbb88';
    if (/teeth|tooth/.test(n)) return '#ffefdb';
    if (/stomach/.test(n)) return '#e5867e';
  }
  if (part.system === 'sensory' && /sclera|vitreous|cornea/.test(n)) return '#e6ebea';
  if (/cartilage|ligament|tendon/.test(n)) return '#c4d4ce';
  if (part.system === 'lymphatic' && /spleen/.test(n)) return '#9d526d';
  if (part.system === 'urinary') return /kidney|renal/.test(n) ? '#b6594c' : '#ecc182';
  if (part.system === 'respiratory' && /bronch(us|ial)|trachea/.test(n)) return '#c5b79b';
  if (part.system === 'nervous' && !/nerve|ganglion|cord/.test(n)) return '#e2b09f';
  return base;
}

// One indexed draw per layer. Only CPU picking uses the individual bounding boxes.
function surface(layer: string) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      muscle: { value: Number(layer === 'muscular' || layer === 'donor-muscle') },
      skin: { value: Number(layer === 'integumentary') },
    },
    vertexShader: `
      attribute vec3 pigment;
      attribute float cavity;
      attribute float selected;
      varying vec3 vNormal, vPigment, vPosition;
      varying float vShade, vSelected;
      void main(){
        vNormal = normalMatrix * normal;
        vPosition = position;
        vShade = cavity;
        vPigment = pigment;
        vSelected = selected;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float muscle, skin;
      varying vec3 vNormal, vPigment, vPosition;
      varying float vShade, vSelected;
      void main(){
        vec3 n = normalize(vNormal);
        if (n.z < 0.) n = -n;
        vec3 key = normalize(vec3(-.52,.78,.64));
        vec3 fill = normalize(vec3(.74,.38,.25));
        float light = clamp(dot(n,key)*.77+.37,.0,1.);
        float edge = pow(1.-max(0.,n.z),3.);
        float shine = pow(max(dot(n,normalize(key+vec3(0.,0.,1.))),0.),28.);
        float back = pow(max(0.,dot(n,normalize(vec3(.92,.5,-.48)))),3.);
        vec3 base = mix(vPigment,vec3(.06,.91,.86),vSelected*.94);
        vec3 color = base * (.095 + light*.90 + .15*max(dot(n,fill),0.));
        color += .08*shine + vec3(.17,.35,.48)*back + vec3(.04,.1,.13)*edge;
        color *= vShade*vShade;
        if (muscle > .5) {
          float band = (vPosition.x + .22*vPosition.y + .45*vPosition.z)*3380.;
          color *= .94 + .06*cos(band)*(1.-smoothstep(1.,3.,fwidth(band)));
        }
        if (skin > .5) color = mix(color,vec3(.05,.27,.38)+edge*vec3(.24,.60,.78),.62);
        color += vSelected*vec3(0.,.045,.05);
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
}

function batch(system: string, data: Packed) {
  const {positions, normals, shade, indices, spans} = data;
  const color = new Uint8Array(positions.length);
  const selected = new Uint8Array(shade.length);
  const base = layers.find(s => s.id === system)!.color;
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new T.BufferAttribute(normals, 3, true));
  geometry.setAttribute('cavity', new T.BufferAttribute(shade, 1, true));
  geometry.setAttribute('pigment', new T.BufferAttribute(color, 3, true));
  geometry.setAttribute('selected', new T.BufferAttribute(selected, 1, true));
  const draw = new Uint32Array(indices.length);
  geometry.setIndex(new T.BufferAttribute(draw, 1));
  const mesh = new T.Mesh(geometry, surface(system));
  // Reveal a selected organ even behind the rib cage, without recoloring its isolated view.
  const ghost = new T.BufferGeometry();
  ghost.setAttribute('position', geometry.getAttribute('position'));
  const overlay = new T.Mesh(ghost, new T.MeshBasicMaterial({
    color: 0x49eddf, transparent: true, opacity: .32, depthWrite: false, depthFunc: T.GreaterDepth,
  }));
  mesh.add(overlay);
  const pieces = spans.map(({part, index, vertex}) => {
    const tint = new T.Color(pigment(part, base));
    for (let i = 3*vertex; i < 3*(vertex + part.vertexCount); i += 3) {
      color[i] = Math.round(255*tint.r);
      color[i+1] = Math.round(255*tint.g);
      color[i+2] = Math.round(255*tint.b);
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
    let next = 0;
    const occluded = pieces.filter(p => !filters.isolate && filters.selected.has(p.part.id));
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
      pick.visible = filters.isolate ? active : active || !half;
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
  hover: (id: string, x: number, y: number) => void) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const camera = new T.OrthographicCamera(-1,1,1,-1,.01,25);
  const scene = new T.Scene();
  const lighting = relief();
  const controls = new OrbitControls(camera, canvas);
  controls.zoomToCursor = true;
  controls.minZoom = .35;
  controls.maxZoom = 320;
  controls.rotateSpeed = .67;
  controls.zoomSpeed = 1.15;
  const batches = new Map<string, ReturnType<typeof batch>>();
  let filters: Filters = {layers:new Set(), selected:new Set(), isolate:false, split:false, labels:true};
  let pins: Pin[] = [];
  let frame = 0, width = 1, height = 1, panning = false, lastFit: View | null = 'torso';
  const temp = new T.Vector3();
  function draw() {
    frame = 0;
    lighting.render(renderer, scene, camera);
    const blocked = [0,0];
    const front = camera.position.z - controls.target.z > 3.75;
    for (const pin of pins) {
      const el = pin.element;
      const point = temp.copy(pin.anchor).project(camera);
      const x = (point.x+1)*width/2, y = (1-point.y)*height/2;
      const left = pin.side < 0;
      const slot = left ? 0 : 1;
      el.hidden = !filters.labels || !front || !filters.layers.has(pin.system) || width < 610 ||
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
  const front = new T.Vector3(0,0,1);
  function orient(direction: T.Vector3) {
    camera.position.copy(controls.target).addScaledVector(direction.normalize(), 4);
    controls.update();
    redraw();
  }
  function fit(view: View = 'fit') {
    lastFit = view;
    const box = new T.Box3();
    for (const b of batches.values()) if (b.mesh.visible) box.union(b.box);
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
      spanX = Math.max(.009, size.x, size.z) * 1.1;
      spanY = Math.max(.009, size.y, size.z) * 1.1;
    }
    const inset = Math.min(136,height*.21);
    camera.zoom = Math.min(controls.maxZoom, (1 - inset / height) / spanY, width*.91 / height / spanX);
    camera.updateProjectionMatrix();
    orient(front);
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
    if (lastFit) fit(lastFit);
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
    return hits.sort((a,b)=>a.distance-b.distance)[0]?.object.name ?? '';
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
  return {
    add(system: string, data: Packed) {
      const b = batch(system,data);
      batches.set(system,b);
      b.update(filters);
      scene.add(b.mesh);
      redraw();
    },
    show(next: Filters, markers: Pin[]) {
      filters = next;
      pins = markers;
      for (const b of batches.values()) b.update(next);
      leave();
      redraw();
    },
    fit,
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
      observer.disconnect();
      controls.dispose();
      for (const [name, handler] of Object.entries(events)) canvas.removeEventListener(name, handler as EventListener);
      cancelAnimationFrame(queued);
      cancelAnimationFrame(frame);
      scene.traverse(o => {
        if (o instanceof T.Mesh) { o.geometry.dispose(); o.material.dispose(); }
      });
      lighting.dispose();
      renderer.dispose();
    },
  };
}
