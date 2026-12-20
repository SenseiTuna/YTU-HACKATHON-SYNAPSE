/* vitruvian-bilingual */
import '@fontsource-variable/space-grotesk/wght.css';
import './viewer.css';
import {
  AmbientLight, DirectionalLight, HemisphereLight, MathUtils,
  OrthographicCamera, Scene, Vector3, WebGLRenderer,
} from 'three';

declare const __VITRUVIAN_ENGLISH__: boolean;
type Language = 'tr' | 'en';
type State = {
  t: number; playing: boolean; zoom: number; pan: number; yaw: number; glass: number;
  labels: boolean; mono: boolean; clean: boolean; lang: Language; structure: number;
};
type ModelText = {
  title: string; description: string; question: string; diseased: string; legend: string;
  stages: string[]; structures: string[];
};
type View = { field: number; target: Vector3; elevation: number; anchor: [number, number, number] };
type UpdateView = (state: Readonly<State>, aspect: number, still: boolean, timeChanged: boolean) => View;
type Settings = {
  preview: string;
  initialStructure?: number;
  words: Record<Language, ModelText>;
  // Each stop specifies the stage onset and a frame showing its effect when selected manually.
  stops: [number, number][];
  create: (scene: Scene, diseased: boolean) => UpdateView;
};

const controls = {
  tr: {
    healthy: 'Sağlıklı referans', labels: 'Etiketler', mono: 'Tek renk', structurelabel: 'Yapı',
    stagelabel: 'Evre', restart: 'Başa al', viewreset: 'Görünümü sıfırla', glasslabel: 'Cam yoğunluğu',
    zoomin: 'Yakınlaştır', zoomout: 'Uzaklaştır', timeline: 'Zaman çizgisi',
    gestures: 'Yatay sürükle ve döndür. Düşey sürükle ve kaydır.',
    play: 'Oynat', pause: 'Duraklat', resume: 'Sürdür',
  },
  en: {
    healthy: 'Healthy reference', labels: 'Labels', mono: 'Monochrome', structurelabel: 'Structure',
    stagelabel: 'Stage', restart: 'Restart', viewreset: 'Reset view', glasslabel: 'Glass opacity',
    zoomin: 'Zoom in', zoomout: 'Zoom out', timeline: 'Timeline',
    gestures: 'Drag sideways to rotate. Drag vertically to pan.',
    play: 'Play', pause: 'Pause', resume: 'Resume',
  },
};

const duration = 20;
const { clamp } = MathUtils;
const resetView = { zoom: 1, pan: 0, yaw: .1 };
const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export function mountPair({ preview, initialStructure = 0, words, stops, create }: Settings) {
  const phase = get<HTMLSelectElement>('phase');
  const structure = get<HTMLSelectElement>('structure');
  const slider = get<HTMLInputElement>('timeline');
  const glass = document.querySelector<HTMLInputElement>('#glass');
  const params = new URLSearchParams(location.search);
  const inline = params.get('inline') === '1';
  const english = typeof __VITRUVIAN_ENGLISH__ !== 'undefined' && __VITRUVIAN_ENGLISH__
    || location.pathname.split('/').includes('en');
  const state: State = {
    t: 0, playing: false, ...resetView, glass: .67, labels: true, mono: false,
    clean: params.get('clean') === '1', structure: initialStructure,
    lang: (params.get('lang') || (english ? 'en' : 'tr')) === 'en' ? 'en' : 'tr',
  };
  document.body.classList.toggle('inline', inline);
  const panels = Array.from(document.querySelectorAll<HTMLElement>('[data-specimen]'));

  function localize() {
    const w = { ...words[state.lang], ...controls[state.lang] };
    document.documentElement.lang = state.lang;
    document.title = w.title + ' | Vitruvian';
    document.querySelector<HTMLMetaElement>('meta[name="description"]')!.content = w.description;
    for (const id of ['title', 'question', 'healthy', 'diseased', 'labels', 'mono', 'structurelabel',
      'stagelabel', 'restart', 'viewreset', 'gestures', 'legend'] as const) get(id).textContent = w[id];
    if (glass) get('glasslabel').textContent = w.glasslabel;
    for (const id of ['zoomin', 'zoomout', 'timeline'] as const) get(id).setAttribute('aria-label', w[id]);
    get('lang').textContent = state.lang === 'tr' ? 'EN' : 'TR';
    get('lang').lang = state.lang === 'tr' ? 'en' : 'tr';
    get('lang').setAttribute('aria-label', state.lang === 'tr' ? 'English' : 'Türkçe');
    for (const [select, options] of [[phase, w.stages], [structure, w.structures]] as const) {
      select.replaceChildren(...options.map((name, i) => new Option(name, String(i))));
    }
    panels.forEach((panel, i) => panel.setAttribute('aria-label', i ? w.diseased : w.healthy));
  }

  function createPanel(element: HTMLElement, diseased: boolean) {
    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setClearColor(0, 0);
    const canvas = renderer.domElement;
    element.prepend(canvas);
    const scene = new Scene();
    const update = create(scene, diseased);
    const key = new DirectionalLight(0xfff8e5, 2.05);
    key.position.set(-4, 7, 7);
    const rim = new DirectionalLight(0xc4e6ff, 1.2);
    rim.position.set(4, 0, 3);
    scene.add(key, rim, new AmbientLight(0xffffff, .58), new HemisphereLight(0xe6fffc, 0x929cb0, 1.46));
    const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 60);
    const pin = element.querySelector<HTMLElement>('.pin')!;
    const projected = new Vector3();
    let width = 0, height = 0, lastT = -1;
    canvas.addEventListener('webglcontextrestored', drawPanel);

    function drawPanel() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      if (w !== width || h !== height) {
        width = w;
        height = h;
        renderer.setSize(w, h, false);
      }
      const aspect = w / h;
      const { field, target, elevation, anchor } = update(state, aspect, reduced.matches && !state.clean, lastT !== state.t);
      lastT = state.t;
      camera.left = -field * aspect / 2;
      camera.right = -camera.left;
      camera.top = field / 2;
      camera.bottom = -camera.top;
      camera.position.set(10 * Math.sin(state.yaw), elevation, 10 * Math.cos(state.yaw)).add(target);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      renderer.render(scene, camera);
      projected.set(...anchor).project(camera);
      pin.hidden = !state.labels || state.clean || Math.abs(projected.x) > .98 || Math.abs(projected.y) > .98;
      if (!pin.hidden) {
        const label = words[state.lang].structures[state.structure];
        if (pin.textContent !== label) pin.textContent = label;
        pin.style.setProperty('--tip', (1 + projected.x) * w / 2 + 'px');
        pin.style.setProperty('--length', (1 + projected.y) * h / 2 + 'px');
      }
    }
    return drawPanel;
  }

  const renderers = panels.map((panel, i) => createPanel(panel, i === 1));
  function render() {
    const w = controls[state.lang];
    const stage = stops.reduce((index, [start], i) => state.t >= start ? i : index, 0);
    document.body.classList.toggle('clean', state.clean);
    document.body.classList.toggle('mono', state.mono);
    document.body.dataset.playing = String(state.playing);
    document.body.dataset.phase = state.t.toFixed(4);
    get('legend').hidden = !state.labels || state.clean;
    if (phase.selectedIndex !== stage) phase.selectedIndex = stage;
    if (structure.selectedIndex !== state.structure) structure.selectedIndex = state.structure;
    slider.value = String(state.t);
    slider.setAttribute('aria-valuetext', words[state.lang].stages[stage] + ' · ' + Math.round(100 * state.t) + '%');
    if (glass && glass.valueAsNumber !== state.glass) glass.valueAsNumber = state.glass;
    const playText = state.playing ? w.pause : state.t > 0 && state.t < 1 ? w.resume : w.play;
    if (get('play').textContent !== playText) get('play').textContent = playText;
    for (const [id, value] of [['labels', state.labels], ['mono', state.mono], ['play', state.playing]] as const) {
      get(id).setAttribute('aria-pressed', String(value));
    }
    renderers.forEach(draw => draw());
  }

  let raf = 0, lastFrame = 0;
  function next(now: number) {
    raf = 0;
    if (!state.playing) return;
    if (lastFrame) state.t = Math.min(1, state.t + (now - lastFrame) / (duration * 1000));
    lastFrame = now;
    if (state.t >= 1) state.playing = false;
    render();
    if (state.playing) raf = requestAnimationFrame(next);
  }
  function seek(patch: Partial<State>) {
    const old = state.lang;
    Object.assign(state, patch);
    state.t = clamp(state.t, 0, 1);
    state.zoom = clamp(state.zoom, .65, 3.25);
    state.pan = clamp(state.pan, -3, 3);
    state.yaw = clamp(state.yaw, -1.28, 1.28);
    if (old !== state.lang) localize();
    if (!state.playing && raf) { cancelAnimationFrame(raf); raf = 0; }
    if (patch.playing !== undefined || patch.t !== undefined) lastFrame = 0;
    render();
    if (state.playing && !raf) raf = requestAnimationFrame(next);
  }

  function nudgeZoom(factor: number) { seek({ zoom: state.zoom * factor }); }
  get('play').onclick = () => seek({ playing: !state.playing, t: state.t >= 1 ? 0 : state.t });
  get('restart').onclick = () => seek({ ...resetView, t: 0, playing: false });
  get('viewreset').onclick = () => seek(resetView);
  get('labels').onclick = () => seek({ labels: !state.labels });
  get('mono').onclick = () => seek({ mono: !state.mono });
  get('lang').onclick = () => seek({ lang: state.lang === 'tr' ? 'en' : 'tr' });
  get('zoomin').onclick = () => nudgeZoom(1.2);
  get('zoomout').onclick = () => nudgeZoom(1 / 1.2);
  if (glass) glass.oninput = () => seek({ glass: glass.valueAsNumber });
  phase.onchange = () => seek({ t: stops[phase.selectedIndex][1], playing: false });
  structure.onchange = () => seek({ structure: structure.selectedIndex, labels: true });
  slider.oninput = () => seek({ t: slider.valueAsNumber, playing: false });
  for (const panel of panels) {
    const points = new Map<number, { x: number; y: number }>();
    panel.addEventListener('wheel', e => {
      e.preventDefault();
      nudgeZoom(Math.exp(-clamp(e.deltaY, -200, 200) * .002));
    }, { passive: false });
    panel.onpointerdown = e => {
      if (!(e.target instanceof HTMLCanvasElement)) return;
      panel.setPointerCapture(e.pointerId);
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    panel.onpointermove = e => {
      const from = points.get(e.pointerId);
      if (!from) return;
      const to = { x: e.clientX, y: e.clientY };
      const other = [...points].find(([id]) => id !== e.pointerId)?.[1];
      points.set(e.pointerId, to);
      if (other) {
        const before = Math.hypot(from.x - other.x, from.y - other.y);
        const after = Math.hypot(to.x - other.x, to.y - other.y);
        if (before > 1 && after > 1) nudgeZoom(after / before);
      } else {
        seek({ yaw: state.yaw + (to.x - from.x) * .006,
          pan: state.pan + (to.y - from.y) * 4 / panel.clientHeight / state.zoom });
      }
    };
    panel.onpointerup = panel.onpointercancel = panel.onlostpointercapture = e => { points.delete(e.pointerId); };
    panel.onkeydown = e => {
      const steps: Record<string, Partial<State>> = {
        ArrowLeft: { yaw: state.yaw - .1 }, ArrowRight: { yaw: state.yaw + .1 },
        ArrowUp: { pan: state.pan + .16 }, ArrowDown: { pan: state.pan - .16 },
        '+': { zoom: state.zoom * 1.2 }, '-': { zoom: state.zoom / 1.2 }, Home: resetView,
      };
      if (steps[e.key]) { e.preventDefault(); seek(steps[e.key]); }
    };
  }
  document.addEventListener('visibilitychange', () => { lastFrame = 0; });
  reduced.addEventListener('change', () => seek({ playing: false }));
  localize();
  seek({ playing: inline && !state.clean && !reduced.matches && params.get('autoplay') !== '0' });
  new ResizeObserver(render).observe(get('root'));
  Object.assign(window, { [preview]: { seek, state: () => ({ ...state }), duration } });
}
