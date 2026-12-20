import * as THREE from 'three';
export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, 4, -4, .1, 100);
  camera.position.set(0, 0, 20);
  scene.add(new THREE.HemisphereLight(0xc6fff5, 0x11152d, 2));
  const light = new THREE.DirectionalLight(0xffffff, 2.3);
  light.position.set(-4, 6, 10);
  scene.add(light);
  const root = new THREE.Group();
  scene.add(root);
  const mats = [];
  function mat(c, opts = {}) {
    const m = new THREE.MeshStandardMaterial({
      color: c,
      roughness: .38,
      metalness: .12,
      ...opts
    });
    m.userData.base = new THREE.Color(c);
    mats.push(m);
    return m;
  }
  const shell = mat(0x5caa9d, {
    transparent: true,
    opacity: .48,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const cortex = mat(0x397e79, {
    transparent: true,
    opacity: .86
  });
  const medulla = mat(0xb9a0d4, {
    side: THREE.DoubleSide
  });
  const pelvis = mat(0xe1cf9d);
  const artery = mat(0xdf807d, {
    transparent: true,
    opacity: .66,
    depthWrite: false
  });
  const rim = mat(0xb4f3db, {
    emissive: 0x17483c,
    emissiveIntensity: .35
  });
  const capillary = mat(0xbd727d, {
    transparent: true,
    opacity: .67,
    depthWrite: false
  });
  const blood = mat(0xffc6ab, { emissive: 0x80392d, emissiveIntensity: .55 });
  const filtrate = mat(0xe5ffdc, {
    emissive: 0x527b4d,
    emissiveIntensity: .55
  });
  const glass = mat(0x77cfc2, {
    transparent: true,
    opacity: .18,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const sphere = new THREE.SphereGeometry(1, 20, 14);
  function ball(g, x, y, z, r, m) {
    const o = new THREE.Mesh(sphere, m);
    o.position.set(x, y, z);
    o.scale.setScalar(r);
    g.add(o);
    return o;
  }
  function tube(g, points, r, m, segments = 64) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const o = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, r, 8, false), m);
    g.add(o);
    return curve;
  }
  function ring(g, x, y, z, r, m, t = .025, start = 0, len = Math.PI * 2) {
    const o = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 80, len), m);
    o.position.set(x, y, z);
    o.rotation.z = start;
    g.add(o);
    return o;
  }
  const macro = new THREE.Group();
  root.add(macro);
  const kidney = new THREE.Shape();
  kidney.moveTo(.7, 1.65);
  kidney.bezierCurveTo(-.3, 2.12, -1.65, 1.6, -1.72, .35);
  kidney.bezierCurveTo(-1.85, -.85, -1.1, -1.83, .05, -1.8);
  kidney.bezierCurveTo(1.1, -1.78, 1.38, -1.08, 1.02, -.55);
  kidney.bezierCurveTo(.72, -.19, .72, .15, 1.05, .43);
  kidney.bezierCurveTo(1.46, .85, 1.24, 1.4, .7, 1.65);
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(kidney, {
    depth: .45,
    bevelEnabled: true,
    bevelThickness: .13,
    bevelSize: .13,
    bevelSegments: 4,
    curveSegments: 32
  }), cortex);
  body.position.z = -.3;
  macro.add(body);
  const outer = body.clone();
  outer.material = shell;
  outer.scale.set(1.06, 1.06, 1.25);
  outer.position.z = -.4;
  macro.add(outer);
  for (let i = 0; i < 7; i++) {
    const a = 1.08 + i * .63,
      x = .05 + 1.32 * Math.cos(a),
      y = 1.42 * Math.sin(a);
    const tipX = .22 + .48 * Math.cos(a),
      tipY = .48 * Math.sin(a);
    const tri = new THREE.Shape();
    tri.moveTo(tipX, tipY);
    tri.lineTo(x - .27 * Math.sin(a), y + .27 * Math.cos(a));
    tri.quadraticCurveTo(x, y, x + .27 * Math.sin(a), y - .27 * Math.cos(a));
    tri.closePath();
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(tri), medulla);
    mesh.position.z = .52;
    macro.add(mesh);
    for (const offset of [-.12, 0, .12]) {
      const bx = x + offset * Math.sin(a),
        by = y - offset * Math.cos(a);
      tube(macro, [[tipX, tipY, .55], [tipX * .45 + bx * .55, tipY * .45 + by * .55, .55], [tipX * .15 + bx * .85, tipY * .15 + by * .85, .55]], .008, rim, 20);
    }
  }
  tube(macro, [[1.6, -1.9, .62], [1.52, -1.1, .62], [1.2, -.55, .62], [.7, -.15, .62], [.25, .0, .62]], .09, pelvis);
  for (let i = 0; i < 7; i++) {
    const a = 1.08 + i * .63,
      tx = .22 + .48 * Math.cos(a),
      ty = .48 * Math.sin(a);
    tube(macro, [[.45, -.08, .62], [.3 + .18 * Math.cos(a), .18 * Math.sin(a), .62], [tx, ty, .62]], .028, pelvis);
  }
  tube(macro, [[1.85, .12, .65], [1.2, .12, .65], [.8, .2, .65], [.35, .43, .65], [-.2, .75, .65], [-.8, 1.12, .65]], .075, artery);
  tube(macro, [[.35, .43, .65], [.1, .05, .75], [-.45, -.35, .75], [-1.08, -.6, .72]], .036, artery);
  tube(macro, [[-.2, .75, .65], [-.2, 1.13, .66], [-.45, 1.43, .67]], .027, artery);
  ring(macro, -.8, 1.12, .6, .18, rim, .025);
  ball(macro, -.8, 1.12, .72, .065, filtrate);
  const micro = new THREE.Group();
  root.add(micro);
  const panels = [];
  for (let side = 0; side < 2; side++) {
    const g = new THREE.Group();
    micro.add(g);
    // Rear spherical cup, open at the urinary pole; the outline leaves a continuous outlet.
    const cup = new THREE.Mesh(new THREE.SphereGeometry(1.12, 40, 26, 0, Math.PI * 2, 0, Math.PI - .30), glass);
    cup.scale.z = .48;
    g.add(cup);
    ring(g, 0, 0, .1, 1.12, rim, .025, -Math.PI * .40, Math.PI * 1.80);
    // A transparent open tube continues from the urinary-pole gap. It has no end caps.
    const urineCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -1.065, 0), new THREE.Vector3(0, -1.30, 0), new THREE.Vector3(.22, -1.52, 0), new THREE.Vector3(.58, -1.61, 0), new THREE.Vector3(.75, -1.83, 0)]);
    function backHalf(radius) {
      const vertices = [],
        indices = [],
        along = 64,
        around = 20;
      for (let i = 0; i <= along; i++) {
        const t = i / along,
          c = urineCurve.getPointAt(t),
          tangent = urineCurve.getTangentAt(t);
        const normal = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
        for (let j = 0; j <= around; j++) {
          const angle = Math.PI * j / around;
          vertices.push(c.x + normal.x * radius * Math.cos(angle), c.y + normal.y * radius * Math.cos(angle), c.z - radius * Math.sin(angle));
          if (i < along && j < around) {
            const q = i * (around + 1) + j;
            indices.push(q, q + 1, q + around + 1, q + 1, q + around + 2, q + around + 1);
          }
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      g.add(new THREE.Mesh(geo, glass));
    }
    backHalf(.34);
    backHalf(.305);
    const endRim = new THREE.Mesh(new THREE.TorusGeometry(.325, .022, 8, 48), rim);
    endRim.position.copy(urineCurve.getPointAt(.99));
    endRim.position.z = .02;
    endRim.scale.y = .48;
    endRim.rotation.z = -.65;
    g.add(endRim);
    const inPts = [[-1.85, 1.36, .1], [-1.35, 1.35, .1], [-.85, 1.15, .1], [-.56, .8, .1], [-.4, .48, .1]];
    const outPts = [[.35, .48, -.08], [.48, .83, -.08], [.7, 1.15, -.08], [1.2, 1.35, -.08], [1.7, 1.35, -.08]];
    const inCurve = tube(g, inPts, .115, artery),
      outCurve = tube(g, outPts, .08, artery);
    // Individual curved capillary loops share vascular-pole junctions.
    const loops = [[[-.4, .48, .1], [-.63, .30, .06], [-.76, -.05, .02], [-.63, -.40, .03], [-.34, -.52, .04], [-.13, -.30, .02], [.02, .08, -.02], [.35, .48, -.08]], [[-.4, .48, .1], [-.23, .26, .13], [-.35, -.05, .19], [-.25, -.31, .22], [.02, -.44, .18], [.22, -.28, .11], [.15, .06, .02], [.35, .48, -.08]], [[-.4, .48, .1], [-.18, .35, -.12], [.04, .17, -.2], [.10, -.14, -.23], [.33, -.43, -.18], [.55, -.32, -.14], [.56, .08, -.12], [.35, .48, -.08]], [[-.4, .48, .1], [-.55, .12, -.15], [-.53, -.27, -.19], [-.29, -.62, -.12], [.05, -.64, -.06], [.31, -.50, -.02], [.55, -.14, -.03], [.35, .48, -.08]], [[-.4, .48, .1], [-.13, .43, .08], [.19, .35, .17], [.51, .19, .14], [.68, -.08, .06], [.55, -.37, .02], [.30, -.23, -.02], [.35, .48, -.08]]];
    const strands = loops.map(points => tube(g, points, .065, capillary, 80));
    // Begin on an actual capillary and join the tubular centreline at
    // the urinary pole without a depth jump in oblique views.
    const filtrationPath = new THREE.CatmullRomCurve3([
      strands[1].getPoint(5 / (loops[1].length - 1)),
      new THREE.Vector3(.43, -.35, .25),
      new THREE.Vector3(.79, -.445, .204),
      new THREE.Vector3(.60, -.728, .146),
      new THREE.Vector3(.24, -.973, .054),
      urineCurve.getPoint(0)
    ]);
    const cells = Array.from({
      length: 12
    }, () => {
      const b = ball(g, 0, 0, 0, .057, blood);
      b.scale.z = .025;
      return b;
    });
    const drops = Array.from({
      length: 8
    }, () => ball(g, 0, 0, 0, .043, filtrate));
    panels.push({
      g,
      inCurve,
      outCurve,
      strands,
      filtrationPath,
      urineCurve,
      cells,
      drops
    });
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
    opacity = .45,
    gray = false,
    structure = 0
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
    const hh = (narrow ? 4.35 : Math.max(2.9, 5.1 / aspect)) / Math.max(.5, zoom);
    camera.left = -hh * aspect;
    camera.right = hh * aspect;
    camera.top = hh;
    camera.bottom = -hh;
    camera.position.y = pan * 2;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    root.rotation.y = THREE.MathUtils.clamp(yaw, -.4, .4);
    shell.opacity = THREE.MathUtils.clamp(opacity, .12, .85);
    glass.opacity = THREE.MathUtils.clamp(opacity * .40, .06, .32);
    const approach = smooth(.18, .34, phase);
    macro.visible = phase < .34;
    macro.scale.setScalar((narrow ? 1.3 : 1) + approach * .8);
    macro.position.set(approach * 1.1, -approach * .9, 0);
    micro.visible = !macro.visible;
    if (micro.visible) panels.forEach((p, side) => {
      p.g.position.set(narrow ? 0 : side ? 2.25 : -2.25, narrow ? side ? -2.05 : 2.05 : 0, 0);
      const impaired = side === 1 && !healthy;
      const reduction = smooth(.46, .57, phase) * (1 - smooth(.86, .96, phase) * .55);
      const severity = impaired ? reduction : 0;
      const filtrationSeverity = impaired ? smooth(.55, .68, phase) * (1 - smooth(.88, .98, phase) * .55) : 0;
      let travel = 0,
        urineTravel = 0;
      for (let k = 0; k < 80; k++) {
        const t = phase * (k + .5) / 80;
        const red = impaired ? smooth(.46, .57, t) * (1 - smooth(.86, .96, t) * .55) : 0;
        const fr = impaired ? smooth(.55, .68, t) * (1 - smooth(.88, .98, t) * .55) : 0;
        travel += (6 - 3.9 * red) * phase / 80;
        urineTravel += (3.5 - 2.3 * fr) * phase / 80;
      }
      p.cells.forEach((cell, i) => {
        const count = Math.round(12 - 8 * severity);
        cell.visible = i < count;
        const t = (travel + [0, 6, 3, 9, 1, 7, 4, 10, 2, 8, 5, 11][i] / 12) % 1;
        let curve, u;
        if (t < .27) {
          curve = p.inCurve;
          u = t / .27;
        } else if (t < .78) {
          curve = p.strands[i % 5];
          u = (t - .27) / .51;
        } else {
          curve = p.outCurve;
          u = (t - .78) / .22;
        }
        cell.position.copy(curve.getPointAt(u));
      });
      p.drops.forEach((drop, i) => {
        const count = Math.round(8 - 6 * filtrationSeverity);
        drop.visible = phase >= .38 && i < count;
        const t = (urineTravel + [0, 4, 2, 6, 1, 5, 3, 7][i] / 8) % 1;
        const curve = t < .66 ? p.filtrationPath : p.urineCurve;
        drop.position.copy(curve.getPointAt(t < .66 ? t / .66 : (t - .66) / .34));
      });
    });
    for (const m of mats) {
      if (gray) {
        const c = m.userData.base,
          v = .2126 * c.r + .7152 * c.g + .0722 * c.b;
        m.color.setRGB(v, v, v);
      } else m.color.copy(m.userData.base);
    }
    scene.updateMatrixWorld(true);
    renderer.render(scene, camera);
    let anchor;
    if (phase < .34) {
      anchor = macro.localToWorld(new THREE.Vector3(...(structure === 0 ? [1.2, .12, .45] : [-.8, 1.12, .6])));
    } else {
      const pts = [[-1.5, 1.35, .1], [-.85, .7, .1], [-.85, 1.15, .1], [0, 0, .2], [1.05, 0, .1], [.5, -1.5, .1]];
      anchor = panels[1].g.localToWorld(new THREE.Vector3(...pts[THREE.MathUtils.clamp(structure, 0, 5)]));
    }
    anchor.project(camera);
    return Math.abs(anchor.x) <= 1 && Math.abs(anchor.y) <= 1 ? {
      x: (anchor.x + 1) / 2,
      y: (1 - anchor.y) / 2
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
