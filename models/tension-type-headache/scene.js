import * as THREE from 'three';

// A procedural, neutral surface: the facial landmarks are part of one continuous mesh.
export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-4, 4, 3, -3, .1, 100);
  camera.position.set(0, 0, 20);
  scene.add(new THREE.HemisphereLight(0xc9fff1, 0x152333, 2.0));
  const light = new THREE.DirectionalLight(0xffffff, 2.2);
  light.position.set(-4, 6, 8);
  scene.add(light);
  const mats = [];
  function material(color, options = {}) {
    const m = new THREE.MeshStandardMaterial({
      color,
      roughness: .55,
      metalness: .08,
      ...options
    });
    m.userData.base = new THREE.Color(color);
    mats.push(m);
    return m;
  }
  const skin = material(0x7ca9a7);
  const shell = material(0xb4ede1, {
    transparent: true,
    opacity: .24,
    depthWrite: false,
    roughness: .18,
    metalness: .08
  });
  const detail = material(0x345c61);
  const tissue = material(0xc6a7bd, {
    transparent: true,
    opacity: .88,
    side: THREE.DoubleSide
  });
  const fiber = material(0xead5e1);
  const symptom = material(0x471e56, {
    transparent: true,
    opacity: .8,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexColors: true
  });
  const root = new THREE.Group();
  scene.add(root);
  const sphere = new THREE.SphereGeometry(1, 32, 24);
  const gauss = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
  function headPoint(y, a, lift = 0) {
    // y=-1 chin, y=1.36 crown; angle zero is anterior.
    const u = (y + 1.06) / 2.42;
    const contour = Math.sqrt(Math.max(.00001, 1 - ((u - .5) / .5) ** 2));
    const jaw = .84 + .16 * THREE.MathUtils.smoothstep(y, -.8, -.1);
    const x = Math.sin(a) * .81 * contour * jaw;
    let z = Math.cos(a) * .87 * contour;
    const front = Math.max(0, Math.cos(a)) ** 5;
    // Nose bridge and tip, eye sockets, brow, cheeks, mouth and chin.
    z += front * (.21 * gauss(x, 0, .12) * gauss(y, .00, .33) + .15 * gauss(x, 0, .14) * gauss(y, -.24, .12) - .09 * gauss(Math.abs(x), .32, .15) * gauss(y, .11, .15) + .075 * gauss(Math.abs(x), .32, .18) * gauss(y, .32, .09) + .08 * gauss(Math.abs(x), .12, .08) * gauss(y, -.27, .07) + .09 * gauss(Math.abs(x), .39, .19) * gauss(y, -.25, .18) + .09 * gauss(x, 0, .25) * gauss(y, -.58, .10) - .045 * gauss(x, 0, .24) * gauss(y, -.68, .045) + .13 * gauss(x, 0, .29) * gauss(y, -.85, .13));
    return new THREE.Vector3(x + Math.sin(a) * lift, y, z + Math.cos(a) * lift);
  }
  function headGeometry() {
    const pos = [],
      idx = [],
      rows = 80,
      cols = 112;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
      const p = headPoint(-1.06 + 2.42 * i / rows, -Math.PI + 2 * Math.PI * j / cols);
      pos.push(p.x, p.y, p.z);
      if (i < rows && j < cols) {
        const q = i * (cols + 1) + j;
        idx.push(q, q + 1, q + cols + 1, q + 1, q + cols + 2, q + cols + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  const headGeo = headGeometry();
  function ellipsoid(parent, pos, scale, mat) {
    const o = new THREE.Mesh(sphere, mat);
    o.position.set(...pos);
    o.scale.set(...scale);
    parent.add(o);
    return o;
  }
  function line(parent, points, radius, mat) {
    const c = new THREE.CatmullRomCurve3(points);
    const o = new THREE.Mesh(new THREE.TubeGeometry(c, Math.max(12, points.length * 4), radius, 6, false), mat);
    parent.add(o);
    return o;
  }
  function makeBust() {
    const g = new THREE.Group();
    root.add(g);
    g.add(new THREE.Mesh(headGeo, skin));
    const outer = new THREE.Mesh(headGeo, shell);
    outer.scale.setScalar(1.006);
    g.add(outer);
    // Continuous neck flares into shoulders; the upper end tucks into the jaw.
    const np = [],
      ni = [],
      nr = 32,
      nc = 64;
    function neckPoint(t, a, lift = 0) {
      const flare = 1 - THREE.MathUtils.smoothstep(t, 0, .58);
      return new THREE.Vector3((.34 + .78 * flare * flare + lift) * Math.sin(a),
        -2.02 + t * 1.20, (.34 + .16 * flare + lift) * Math.cos(a) - .12);
    }
    // Trace the nuchal surface over the same flaring contour as the neck.
    function napePoint(u, v, lift) {
      return neckPoint(.855 - .66 * v, Math.PI + u * (.82 + .12 * v), lift);
    }
    for (let i = 0; i <= nr; i++) {
      for (let j = 0; j <= nc; j++) {
        np.push(...neckPoint(i / nr, 2 * Math.PI * j / nc).toArray());
        if (i < nr && j < nc) {
          const q = i * (nc + 1) + j;
          ni.push(q, q + 1, q + nc + 1, q + 1, q + nc + 2, q + nc + 1);
        }
      }
    }
    const ng = new THREE.BufferGeometry();
    ng.setAttribute('position', new THREE.Float32BufferAttribute(np, 3));
    ng.setIndex(ni);
    ng.computeVertexNormals();
    g.add(new THREE.Mesh(ng, skin));
    for (const side of [-1, 1]) {
      const ear = ellipsoid(g, [side * .79, -.13, -.015], [.15, .30, .10], skin);
      ear.rotation.z = side * .14;
      const earPts = [];
      for (let i = 0; i <= 20; i++) {
        const a = -1.2 + i * 4.7 / 20;
        earPts.push(new THREE.Vector3(side * (.79 + .082 * Math.cos(a)), -.13 + .20 * Math.sin(a), .072));
      }
      line(g, earPts, .012, detail);
      const eye = [], lower = [];
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        const a = side * (.18 + .49 * t);
        const curve = Math.sin(Math.PI * t);
        eye.push(headPoint(.09 + .052 * curve, a, .015));
        lower.push(headPoint(.09 - .038 * curve, a, .015));
      }
      line(g, eye, .012, detail);
      line(g, lower, .007, detail);
      const brow = [];
      for (let i = 0; i <= 12; i++) {
        const a = side * (.17 + i * .049),
          y = .30 + .025 * Math.sin(Math.PI * i / 12);
        brow.push(headPoint(y, a, .012));
      }
      line(g, brow, .014, detail);
    }
    const lip = [];
    for (let i = 0; i <= 20; i++) {
      const a = -.35 + .70 * i / 20;
      lip.push(headPoint(-.59 + .010 * Math.cos(a * 17) - .012 * Math.cos(a * 7), a, .016));
    }
    line(g, lip, .011, detail);
    const sections = new THREE.Group();
    g.add(sections);
    // Bounded surface patches with static fiber tracings, identical in both examples.
    function patch(a0, a1, y0, y1) {
      const v = [],
        ix = [],
        rows = 16,
        cols = 24;
      for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
        const p = headPoint(y0 + (y1 - y0) * i / rows, a0 + (a1 - a0) * j / cols, .016);
        v.push(p.x, p.y, p.z);
        if (i < rows && j < cols) {
          const q = i * (cols + 1) + j;
          ix.push(q, q + 1, q + cols + 1, q + 1, q + cols + 2, q + cols + 1);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      geo.setIndex(ix);
      geo.computeVertexNormals();
      sections.add(new THREE.Mesh(geo, tissue));
    }
    for (const side of [-1, 1]) {
      patch(side * .20, side * .58, .38, .70);
      patch(side * .93, side * 1.49, -.03, .68);
      for (let k = 0; k < 9; k++) {
        const pts = [];
        for (let j = 0; j <= 12; j++) {
          const t = j / 12,
            a = side * (1.15 + (k - 4) * .055 * (1 - t)),
            y = .68 - t * .71;
          pts.push(headPoint(y, a, .025));
        }
        line(sections, pts, .008, fiber);
      }
      for (let k = 0; k < 5; k++) {
        const pts = [];
        for (let j = 0; j <= 10; j++) {
          const y = .37 + j * .045;
          pts.push(headPoint(y, side * (.18 + k * .10), .024));
        }
        line(sections, pts, .007, fiber);
      }
      for (let k = 0; k < 6; k++) {
        const pts = [];
        for (let j = 0; j <= 10; j++) {
          pts.push(napePoint(side * (.08 + k * .16), j / 10, .025));
        }
        line(sections, pts, .011, fiber);
      }
    }
    const nape = new THREE.PlaneGeometry(1, 1, 30, 24);
    const p = nape.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const point = napePoint(p.getX(i) * 2, .5 - p.getY(i), .014);
      p.setXYZ(i, point.x, point.y, point.z);
    }
    nape.computeVertexNormals();
    sections.add(new THREE.Mesh(nape, tissue));
    const marks = new THREE.Group();
    g.add(marks);
    // The reported region is a thickness-free surface field with feathered edges.
    const points = [], colors = [], indices = [], around = 128, across = 28;
    for (let i = 0; i <= around; i++) {
      const a = -Math.PI + 2 * Math.PI * i / around;
      const center = .47 + .045 * Math.cos(2 * a) + .025 * Math.sin(3 * a);
      const width = .47 + .07 * Math.cos(2 * a) + .025 * Math.sin(5 * a);
      for (let j = 0; j <= across; j++) {
        const t = j / across;
        const p = headPoint(center + (t - .5) * width, a, .014);
        points.push(p.x, p.y, p.z);
        colors.push(1, 1, 1, Math.sin(Math.PI * t) ** 1.35 * (.90 + .08 * Math.cos(2 * a) + .02 * Math.sin(5 * a)));
        if (i < around && j < across) {
          const q = i * (across + 1) + j;
          indices.push(q, q + 1, q + across + 1, q + 1, q + across + 2, q + across + 1);
        }
      }
    }
    const field = new THREE.BufferGeometry();
    field.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    field.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
    field.setIndex(indices);
    field.computeVertexNormals();
    const map = new THREE.Mesh(field, symptom);
    map.renderOrder = 2;
    marks.add(map);
    return {
      g,
      sections, napePoint,
      marks
    };
  }
  const panels = [makeBust(), makeBust()];
  const smooth = (a, b, t) => {
    t = THREE.MathUtils.clamp((t - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  function render({
    phase = 0,
    healthy = false,
    zoom = 1,
    pan = 0,
    yaw = 0,
    opacity = .8,
    gray = false,
    structure = 0,
    reported = true,
    section = false,
    single = false
  } = {}) {
    phase = THREE.MathUtils.clamp(phase, 0, 1);
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight),
      aspect = w / h,
      narrow = w < 560 || aspect < 1;
    const ratio = renderer.getPixelRatio();
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio)) {
      renderer.setSize(w, h, false);
    }
    const hh = (single ? narrow ? 2.65 : 2.25 : narrow ? 4.2 : Math.max(2.25, 4.7 / aspect)) / Math.max(.5, zoom);
    camera.left = -hh * aspect;
    camera.right = hh * aspect;
    camera.top = hh;
    camera.bottom = -hh;
    camera.position.y = pan * 2;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const approach = smooth(.02, .20, phase);
    const turn = .48 * Math.sin(Math.PI * smooth(.14, .85, phase));
    panels.forEach((p, i) => {
      p.g.visible = !single || i === 1;
      p.g.position.set(single ? 0 : narrow ? 0 : i ? 1.52 : -1.52, single ? .2 : narrow ? i ? -1.93 : 2.0 : .2, 0);
      p.g.rotation.y = yaw + turn;
      p.g.scale.setScalar((narrow ? .85 : 1) * (0.90 + approach * .10));
      p.sections.visible = !!section;
      p.marks.visible = !!reported && i === 1 && !healthy && phase > .22 && phase < .88;
    });
    symptom.opacity = .95 * smooth(.22, .36, phase) * (1 - smooth(.72, .88, phase));
    tissue.opacity = THREE.MathUtils.clamp(.35 + opacity * .55, .35, .9);
    shell.opacity = THREE.MathUtils.clamp(opacity * .75, 0, .75);
    for (const m of mats) {
      if (gray) {
        const c = m.userData.base,
          v = .2126 * c.r + .7152 * c.g + .0722 * c.b;
        m.color.setRGB(v, v, v);
      } else m.color.copy(m.userData.base);
    }
    scene.updateMatrixWorld(true);
    renderer.render(scene, camera);
    // Follow the visible side of a paired muscle as the head turns.
    const turnAngle = panels[1].g.rotation.y;
    const side = Math.sin(turnAngle) >= 0 ? -1 : 1;
    const angle = [1.15, .36, Math.PI, .96][structure] * side;
    if (Math.cos(turnAngle + angle) <= 0) return null;
    const point = structure === 2
      ? panels[1].napePoint(0, .5, .025)
      : headPoint([.35, .52, 0, .18][structure], angle, .025);
    const a = panels[1].g.localToWorld(point);
    a.project(camera);
    return Math.abs(a.x) <= 1 && Math.abs(a.y) <= 1 ? {
      x: (a.x + 1) / 2,
      y: (1 - a.y) / 2
    } : null;
  }
  function dispose() {
    scene.traverse(o => o.geometry?.dispose());
    mats.forEach(m => m.dispose());
    renderer.dispose();
  }
  return {
    render,
    dispose
  };
}
