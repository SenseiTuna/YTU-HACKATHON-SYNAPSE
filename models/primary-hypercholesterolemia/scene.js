import * as THREE from 'three';

// Schematic, matched cutaways: every LDL object belongs to exactly one panel.
export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, 4, -4, .1, 100);
  camera.position.set(0, 0, 20);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xc8fbf0, 0x111b30, 2));
  const light = new THREE.DirectionalLight(0xe9fff9, 2.3);
  light.position.set(-4, 7, 9);
  scene.add(light);
  const fill = new THREE.DirectionalLight(0x8a7bdd, 1.2);
  fill.position.set(5, -3, 5);
  scene.add(fill);
  const root = new THREE.Group();
  scene.add(root);
  const materials = [];
  function mat(c, o = {}) {
    const m = new THREE.MeshStandardMaterial({
      color: c,
      roughness: .42,
      metalness: .13,
      ...o
    });
    m.userData.base = new THREE.Color(c);
    materials.push(m);
    return m;
  }
  const liverMat = mat(0x52958b, {
    transparent: true,
    opacity: .72,
    side: THREE.DoubleSide
  });
  const outline = mat(0x98e7d5, {
    emissive: 0x154239,
    emissiveIntensity: .3
  });
  const blood = mat(0x153d4a, {
    transparent: true,
    opacity: .58,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const cell = mat(0x3b807c, {
    transparent: true,
    opacity: .83,
    side: THREE.DoubleSide
  });
  const nucleus = mat(0x7770a7);
  const membrane = mat(0x91d6c7, {
    side: THREE.DoubleSide
  });
  const receptor = mat(0xd3f2c9, {
    emissive: 0x284b32,
    emissiveIntensity: .35
  });
  const lipid = mat(0xe4c890, {
    roughness: .5
  });
  const apo = mat(0xf2ead3);
  const wall = mat(0x7888b6, {
    transparent: true,
    opacity: .85
  });
  const vessel = mat(0x65a8b2, {
    transparent: true,
    opacity: .5,
    side: THREE.DoubleSide
  });
  const bile = mat(0x91bc87, {
    roughness: .35
  });
  const sphere = new THREE.SphereGeometry(1, 24, 16);
  const bead = new THREE.SphereGeometry(1, 10, 8);
  function ball(parent, x, y, z, r, m, geo = sphere) {
    const v = new THREE.Mesh(geo, m);
    v.position.set(x, y, z);
    v.scale.setScalar(r);
    parent.add(v);
    return v;
  }
  function path(parent, pts, m, r = .025) {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    const v = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, r, 6, false), m);
    parent.add(v);
    return v;
  }
  function ring(parent, x, y, z, r, m, t = .025) {
    const v = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 56), m);
    v.position.set(x, y, z);
    parent.add(v);
    return v;
  }
  function plane(parent, w, h, x, y, z, m) {
    const v = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    v.position.set(x, y, z);
    parent.add(v);
    return v;
  }
  const macro = new THREE.Group();
  root.add(macro);
  // Distorted asymmetric organ silhouette, with a surface trace marking the sinusoid focus.
  const liverShape = new THREE.Shape();
  liverShape.moveTo(-2.95, -.12);
  liverShape.bezierCurveTo(-2.95, .82, -2.18, 1.47, -1.1, 1.48);
  liverShape.bezierCurveTo(.15, 1.54, 1.7, 1.25, 2.85, .53);
  liverShape.bezierCurveTo(3.02, .38, 2.87, .11, 2.54, -.04);
  liverShape.bezierCurveTo(1.78, -.42, 1.05, -.61, .51, -.76);
  liverShape.bezierCurveTo(.25, -.83, .15, -.70, -.02, -.72);
  liverShape.bezierCurveTo(-.18, -.78, -.18, -1.02, -.39, -1.10);
  liverShape.bezierCurveTo(-1.28, -1.48, -2.57, -1.16, -2.87, -.67);
  liverShape.bezierCurveTo(-2.96, -.52, -2.98, -.32, -2.95, -.12);
  const lg = new THREE.ExtrudeGeometry(liverShape, {
    depth: .75,
    bevelEnabled: true,
    bevelSize: .22,
    bevelThickness: .22,
    bevelSegments: 6,
    curveSegments: 30
  });
  const liver = new THREE.Mesh(lg, liverMat);
  liver.position.z = -.35;
  liver.rotation.z = -.06;
  macro.add(liver);
  // Porta and branched vessel orient the larger right lobe; the pear-shaped gallbladder sits inferiorly.
  path(macro, [[.05, -.78, .65], [-.15, -.49, .70], [-.42, -.24, .73], [-.86, -.08, .76], [-1.48, .14, .72], [-2.12, .37, .57]], membrane, .045);
  path(macro, [[-.44, -.24, .73], [-.77, .25, .77], [-1.04, .57, .70], [-1.44, .76, .55]], outline, .022);
  path(macro, [[-.84, -.08, .76], [-1.35, -.32, .73], [-1.82, -.47, .58]], outline, .023);
  path(macro, [[-.15, -.49, .70], [.38, -.25, .73], [.91, -.11, .65], [1.55, .10, .50]], outline, .024);
  const gall = ball(macro, -.72, -1.02, .64, 1, bile);
  gall.scale.set(.20, .39, .16);
  gall.rotation.z = -.25;
  path(macro, [[-.64, -.72, .70], [-.54, -.59, .72], [-.36, -.48, .72]], bile, .045);
  ring(macro, -.85, .08, .93, .38, apo, .025);
  for (let i = 0; i < 9; i++) {
    const x = -1.15 + i % 3 * .25,
      y = -.12 + Math.floor(i / 3) * .18;
    ring(macro, x, y, .94, .032, outline, .009);
  }
  const micro = new THREE.Group();
  root.add(micro);
  const panels = [];
  function makeLDL(parent) {
    const g = new THREE.Group();
    parent.add(g);
    ball(g, 0, 0, 0, .18, lipid);
    const points = [];
    for (let i = 0; i <= 32; i++) {
      const a = i * Math.PI * 2 / 32;
      points.push([.19 * Math.cos(a), .19 * Math.sin(a), .035 + .055 * Math.sin(a * 2)]);
    }
    path(g, points, apo, .014);
    return g;
  }
  function makeReceptor(parent, x) {
    const g = new THREE.Group();
    g.position.set(x, -.26, .27);
    parent.add(g);
    path(g, [[0, -.15, 0], [0, .05, 0], [-.10, .20, 0]], receptor, .027);
    path(g, [[0, .05, 0], [.10, .20, 0]], receptor, .027);
    ball(g, -.10, .20, 0, .036, receptor, bead);
    ball(g, .10, .20, 0, .036, receptor, bead);
    return g;
  }
  for (let side = 0; side < 2; side++) {
    const group = new THREE.Group();
    micro.add(group);
    plane(group, 4.3, 1.62, 0, .65, -.65, blood);
    const shape = new THREE.Shape();
    shape.moveTo(-2.15, -.22);
    shape.lineTo(2.15, -.22);
    shape.bezierCurveTo(2.15, -1.35, 1.8, -1.7, 1.25, -1.7);
    shape.lineTo(-1.25, -1.7);
    shape.bezierCurveTo(-1.8, -1.7, -2.15, -1.35, -2.15, -.22);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {
      depth: .34,
      bevelEnabled: true,
      bevelSize: .08,
      bevelThickness: .08,
      bevelSegments: 3
    }), cell);
    body.position.z = -.3;
    group.add(body);
    const nuc = ball(group, .38, -1.05, .16, .36, nucleus);
    nuc.scale.set(.36, .245, .126);
    const membraneGeo = new THREE.BufferGeometry();
    const vertices = new Float32Array(101 * 2 * 3),
      indices = [];
    for (let i = 0; i < 100; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    membraneGeo.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
    membraneGeo.setIndex(indices);
    const membraneMesh = new THREE.Mesh(membraneGeo, membrane);
    membraneMesh.position.z = .18;
    group.add(membraneMesh);
    path(group, [[-2.15, 1.46, -.12], [-1.2, 1.49, -.12], [0, 1.47, -.12], [1.2, 1.49, -.12], [2.15, 1.46, -.12]], outline, .024);
    for (let i = 0; i < 9; i++) {
      let x = -1.9 + i * .47;
      path(group, [[x, -1.45, .14], [x + .12, -1.35, .16], [x + .24, -1.47, .14]], outline, .011);
    }
    const receptors = [-1.62, -.54, .54, 1.62].map(x => makeReceptor(group, x));
    const particles = Array.from({
      length: 6
    }, () => makeLDL(group));
    const vesicles = Array.from({
      length: 4
    }, () => {
      const g = ring(group, 0, 0, .24, .27, membrane, .022);
      return g;
    });
    panels.push({
      group,
      receptors,
      particles,
      vesicles,
      membraneGeo
    });
  }
  // Paired longitudinal arterial cutaways: layered walls, oval open ends and patent lumens.
  const inset = new THREE.Group();
  root.add(inset);
  for (let side = 0; side < 2; side++) {
    const g = new THREE.Group();
    g.position.x = side ? 1.28 : -1.28;
    inset.add(g);
    // Half-cylinder forms a curved back wall; the front half is removed to expose its lumen.
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(.43, .43, 2.15, 48, 1, true, 0, Math.PI), wall);
    shell.rotation.z = Math.PI / 2;
    shell.rotation.x = Math.PI / 2;
    g.add(shell);
    const lumen = new THREE.Mesh(new THREE.CylinderGeometry(.31, .31, 2.12, 48, 1, true, 0, Math.PI), blood);
    lumen.rotation.z = Math.PI / 2;
    lumen.rotation.x = Math.PI / 2;
    g.add(lumen);
    for (const x of [-1.075, 1.075]) {
      const outer = ring(g, x, 0, .04, .43, wall, .065);
      outer.rotation.y = 1.08;
      const inner = ring(g, x, 0, .10, .31, outline, .025);
      inner.rotation.y = 1.08;
    }
    path(g, [[-1.07, .40, .10], [-.4, .42, .09], [.4, .42, .09], [1.07, .40, .10]], outline, .025);
    path(g, [[-1.07, -.40, .10], [-.4, -.42, .09], [.4, -.42, .09], [1.07, -.40, .10]], outline, .025);
    path(g, [[-1.04, -.29, .14], [-.4, -.30, .14], [.4, -.30, .14], [1.04, -.29, .14]], membrane, .018);
    for (let j = 0; j < 3; j++) {
      const flow = path(g, [[-.9 + j * .22, .12 - j * .12, .2], [-.63 + j * .22, .12 - j * .12, .2], [-.45 + j * .22, .12 - j * .12, .2]], outline, .012);
      flow.userData.flowIndex = j;
    }
    for (let j = 0; j < 5; j++) {
      const p = ball(g, -.72 + j * .35, -.35, .20, .065, lipid, bead);
      p.userData.depositIndex = j;
      p.userData.panel = side;
    }
  }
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
    gray = false,
    structure = 0,
    opacity = .45
  } = {}) {
    phase = THREE.MathUtils.clamp(phase, 0, 1);
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight),
      aspect = w / h;
    const ratio = renderer.getPixelRatio();
    if (canvas.width !== Math.floor(w*ratio) || canvas.height !== Math.floor(h*ratio)) renderer.setSize(w,h,false);
    const narrow = aspect < 1.05,
      hh = (narrow ? 4.55 : Math.max(3.5, 5.05 / aspect)) / Math.max(.5, zoom);
    camera.left = -hh * aspect;
    camera.right = hh * aspect;
    camera.top = hh;
    camera.bottom = -hh;
    camera.position.y = pan * 2;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    root.rotation.y = THREE.MathUtils.clamp(yaw, -.4, .4);
    liverMat.opacity = THREE.MathUtils.clamp(opacity, .12, .85);
    const approach = smooth(.09, .25, phase);
    macro.visible = approach < .96;
    macro.scale.setScalar(1 + approach * .7);
    macro.position.set(.6 * approach, -.06 * approach, 0);
    micro.visible = approach > .6;
    const late = smooth(.90, .96, phase);
    panels.forEach((p, side) => {
      p.group.scale.setScalar(narrow ? .9 : 1);
      p.group.position.set(narrow ? 0 : side ? 2.35 : -2.35, narrow ? (side ? -1.35 : 1.45) + late * .35 : late * .45, 0);
      const available = side === 0 || healthy ? 4 : 1;
      const pit = smooth(.57, .63, phase) * (1 - smooth(.65, .70, phase));
      const coords = p.membraneGeo.attributes.position;
      for (let k = 0; k <= 100; k++) {
        const x = -2.15 + 4.3 * k / 100;
        let dip = 0;
        for (let i = 0; i < available; i++) dip += .30 * pit * Math.exp(-Math.pow((x - [-1.62, -.54, .54, 1.62][i]) / .20, 2));
        coords.setXYZ(k * 2, x, -.22 - dip - .035, 0);
        coords.setXYZ(k * 2 + 1, x, -.22 - dip + .035, 0);
      }
      coords.needsUpdate = true;
      p.membraneGeo.computeVertexNormals();
      p.receptors.forEach((r, i) => {
        r.visible = i < available;
        const uptake = smooth(.58, .68, phase),
          recycle = smooth(.68, .76, phase);
        r.position.y = -.26 - .52 * uptake * (1 - recycle);
      });
      p.particles.forEach((particle, i) => {
        const xs = [-1.62, -.54, .54, 1.62, -.98, .98],
          ys = [.91, .91, .91, .91, .43, .43];
        const entry = smooth(.25, .36, phase);
        particle.visible = phase >= .25;
        let x = xs[i] - 1.25 * (1 - entry),
          y = ys[i];
        if (i < available) {
          const bind = smooth(.41, .52, phase),
            internal = smooth(.57, .69, phase);
          y = THREE.MathUtils.lerp(y, .02, bind) - .72 * internal;
          particle.visible = phase >= .25 && phase < .74;
        }
        particle.position.set(x, y, .33);
      });
      p.vesicles.forEach((v, i) => {
        const t = smooth(.57, .69, phase);
        v.visible = i < available && phase >= .57 && phase < .74;
        v.position.set([-1.62, -.54, .54, 1.62][i], .02 - .72 * t, .26);
        v.scale.setScalar(.55 + .45 * t);
      });
    });
    inset.visible = late > .05;
    inset.scale.setScalar((narrow ? 1 : 1.05) * late);
    inset.position.set(0, narrow ? -3.35 : -2.15, .1);
    inset.children.forEach(g => g.children.forEach(v => {
      if (v.userData.flowIndex !== undefined) {
        v.position.x = .10 * Math.sin((phase - .9) * 20 + v.userData.flowIndex);
      }
      if (v.userData.depositIndex !== undefined) {
        const i = v.userData.depositIndex;
        v.visible = i < (v.userData.panel === 0 || healthy ? 2 : 5);
        v.scale.setScalar(.065 * smooth(.94 + i * .008, .965 + i * .008, phase));
      }
    }));
    for (const m of materials) {
      if (gray) {
        const c = m.userData.base,
          v = .2126 * c.r + .7152 * c.g + .0722 * c.b;
        m.color.setRGB(v, v, v);
      } else m.color.copy(m.userData.base);
    }
    scene.updateMatrixWorld(true);
    renderer.render(scene, camera);
    let anchor;
    if (structure === 0 && macro.visible) {
      anchor = macro.localToWorld(new THREE.Vector3(-.85, .08, .93));
    } else if (structure === 5 && inset.visible) {
      anchor = inset.localToWorld(new THREE.Vector3(1.28, -.41, .1));
    } else if (micro.visible && structure >= 1 && structure <= 4) {
      const panel = panels[1];
      if (structure === 3) anchor = panel.particles[5].getWorldPosition(new THREE.Vector3());
      else if (structure === 4) anchor = panel.receptors[0].localToWorld(new THREE.Vector3(0, .05, 0));
      else anchor = panel.group.localToWorld(structure === 1 ? new THREE.Vector3(0, 1.2, 0) : new THREE.Vector3(.4, -.9, .3));
    } else return null;
    anchor.project(camera);
    if (anchor.x < -1 || anchor.x > 1 || anchor.y < -1 || anchor.y > 1) return null;
    return {
      x: (anchor.x + 1) / 2,
      y: (1 - anchor.y) / 2
    };
  }
  function dispose() {
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
    });
    materials.forEach(m => m.dispose());
    renderer.dispose();
  }
  return {
    render,
    dispose
  };
}
