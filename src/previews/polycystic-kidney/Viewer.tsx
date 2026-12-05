import { Canvas, useThree } from '@react-three/fiber';
import { useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { OrthographicCamera, Vector3 } from 'three';
import { Layers, RotateCcw, ZoomIn, ZoomOut, Tags } from 'lucide-react';
import { anatomicalLabels, PolycysticKidneyModel, kidneyFraming, type KidneyProps, kidneyState } from '../../models/polycystic-kidney/PolycysticKidneyModel';


interface Pose { yaw: number; pitch: number; zoom: number }
const anterior: Pose = { yaw: .09, pitch: .026, zoom: 1 };
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
type Pin = RefObject<HTMLDivElement | null>;

function Camera({ phase, depth, diseased, pose, pin }: { phase: number; depth: number | null; diseased: boolean; pose: Pose; pin: Pin }) {
  const { camera, size, scene, invalidate } = useThree();
  useLayoutEffect(() => {
    const lens = camera as OrthographicCamera;
    const { height, target } = kidneyFraming(phase);
    const aspect = size.width / size.height;
    const fit = height * Math.max(1, .84 / aspect) / pose.zoom;
    lens.left = -fit * aspect / 2;
    lens.right = -lens.left;
    lens.top = fit / 2;
    lens.bottom = -lens.top;
    lens.position.set(Math.sin(pose.yaw) * Math.cos(pose.pitch), Math.sin(pose.pitch), Math.cos(pose.yaw) * Math.cos(pose.pitch))
      .multiplyScalar(15).add(new Vector3(...target));
    lens.lookAt(...target);
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld();
    if (pin.current) {
      const slice = depth ?? kidneyState(phase).slice;
      const key = slice > .85 ? 'capsule' : phase < .33 ? 'cortex' : phase < .45 ? 'medulla' : phase < .72 && diseased ? 'cyst' : phase < .89 ? 'parenchyma' : 'pelvis';
      const point = new Vector3();
      scene.getObjectByName(key)?.getWorldPosition(point);
      point.project(lens);
      const x = (point.x + 1) * size.width / 2;
      const y = (1 - point.y) * size.height / 2;
      pin.current.style.left = x + 'px';
      pin.current.style.top = y + 'px';
      pin.current.style.visibility = Math.abs(point.x) < .96 && Math.abs(point.y) < .92 ? 'visible' : 'hidden';
      pin.current.classList.toggle('opens-left', x > size.width / 2);
      pin.current.lastElementChild!.textContent = anatomicalLabels[key];
    }
    invalidate();
  }, [camera, phase, depth, diseased, pose, pin, scene, size, invalidate]);
  return null;
}

export function Viewer({ diseased, phase, depth, bare, onReady }: KidneyProps & {
  depth: number | null; bare: boolean; onReady: () => void;
}) {
  const [pose, setPose] = useState(anterior);
  const [mono, setMono] = useState(new URLSearchParams(location.search).has('mono'));

  const [labels, setLabels] = useState(false);
  const [failed, setFailed] = useState(false);
  const pin = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  function zoom(factor: number) { setPose(old => ({ ...old, zoom: clamp(old.zoom * factor, .65, 2.6) })); }
  useLayoutEffect(() => {
    const el = stage.current;
    function wheel(e: WheelEvent) { e.preventDefault(); zoom(Math.exp(-clamp(e.deltaY, -240, 240) * .0015)); }
    el?.addEventListener('wheel', wheel, { passive: false });
    return () => el?.removeEventListener('wheel', wheel);
  }, []);
  function move(e: PointerEvent<HTMLDivElement>) {
    const prev = drag.current;
    if (!prev || prev.id !== e.pointerId) return;
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    setPose(p => ({ ...p, yaw: p.yaw - dx * .008, pitch: clamp(p.pitch + dy * .006, -1.1, 1.1) }));
  }
  return <section className="viewer" aria-label="Model görüntüleyicisi">
    {!bare && <div className="viewer-head"><span>Sol böbrek</span><div className="view-options"><button aria-pressed={mono} onClick={() => setMono(v => !v)}>Gri tonlar</button><button className="label-toggle" aria-pressed={labels} onClick={() => setLabels(v => !v)}><Tags size={16}/> Etiketler</button></div></div>}
    <div className={mono ? "stage mono" : "stage"} ref={stage} tabIndex={bare ? -1 : 0} aria-label="3B model. Ok tuşlarıyla döndürün, artı ve eksi ile yakınlaştırın."
      onKeyDown={e => {
        if (e.key.startsWith('Arrow')) { e.preventDefault(); setPose(p => ({ ...p,
          yaw: p.yaw + (e.key === 'ArrowLeft' ? -.12 : e.key === 'ArrowRight' ? .12 : 0),
          pitch: clamp(p.pitch + (e.key === 'ArrowUp' ? .10 : e.key === 'ArrowDown' ? -.10 : 0), -1.1, 1.1) })); }
        if (e.key === '+' || e.key === '=') zoom(1.15);
        if (e.key === '-') zoom(1 / 1.15);
      }}
      onPointerDown={e => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId }; }}
      onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}>
      {!failed ? <Canvas orthographic frameloop="demand" dpr={[1, 1.5]} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        fallback={<p>3B görüntü için WebGL gerekir. Sessiz kaydı açabilirsiniz.</p>}
        onCreated={({gl}) => {
          gl.domElement.addEventListener('webglcontextlost', () => setFailed(true), { once: true });
          gl.localClippingEnabled = true; onReady();
        }}>
        <hemisphereLight args={['#f2f9fc', '#485069', 1.55]} />
        <directionalLight position={[-3, 5, 6]} intensity={2.1} color="#fff2dc"/>
        <directionalLight position={[4, 0, 2]} intensity={.95} color="#95cfec"/>
        <directionalLight position={[2, 4, -3]} intensity={1.7} color="#9be4d5"/>
        <PolycysticKidneyModel {...{ diseased, phase, depth }}/>
        <Camera {...{ phase, depth, diseased, pose, pin }}/>
      </Canvas> : <p>3B görüntü kesildi. Sayfayı yenileyebilir veya sessiz kaydı açabilirsiniz.</p>}
      <div className="pin" ref={pin} hidden={!labels || bare} aria-hidden={!labels || bare}><i/><span/></div>
    </div>
    {!bare && <div className="viewer-foot"><span><Layers size={16}/> {(depth ?? kidneyState(phase).slice) > .85 ? 'Dış kontur' : 'Koronal kesit'}</span>
      <div className="tools"><button aria-label="Uzaklaştır" onClick={() => zoom(1 / 1.18)}><ZoomOut/></button><button aria-label="Yakınlaştır" onClick={() => zoom(1.18)}><ZoomIn/></button><button aria-label="Kamerayı sıfırla" onClick={() => setPose(anterior)}><RotateCcw/></button></div></div>}
  </section>;
}
