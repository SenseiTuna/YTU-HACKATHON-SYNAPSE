import * as THREE from 'three';

// A pair of pilosebaceous units share one section of skin. All dimensions are
// illustrative; the animation shows a mechanism, not clinical measurements.
export function createSkin(diseased: boolean) {
  const group = new THREE.Group();
  const glass: THREE.Material[] = [];
  const transparent = (color: number, opacity: number, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => {
    const material = new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity, roughness: .42, metalness: .05, side: THREE.DoubleSide, depthWrite: false, ...extra });
    material.userData.baseOpacity = opacity;
    glass.push(material);
    return material;
  };
  const solid = (color: number, roughness = .5) => new THREE.MeshStandardMaterial({ color, roughness, metalness: .08 });
  const epidermis = transparent(0xd6b4a4, .82);
  const dermis = transparent(0xb2847e, .58);
  const wall = transparent(0xe3bba9, .85);
  const gland = transparent(0xdfc793, .92);
  const ductMat = transparent(0xc7e7b9, .7);
  const sweatMat = transparent(0x8fa9df, .65);
  const hairMat = solid(0x503027, .68);
  const sebumMat = new THREE.MeshStandardMaterial({ color: 0xe0e2a3, emissive: 0x585d28, emissiveIntensity: .45, roughness: .33 });
  const plugMat = solid(0xe5d3ac, .78);
  const keratinMat = solid(0xa89479, .8);
  const inflammationMat = transparent(0xd97691, 0, { emissive: 0x612636, emissiveIntensity: .3 });
  const bumpMat = solid(0xc88f88, .84);
  const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = group) => {
    const m = new THREE.Mesh(geometry, material); parent.add(m); return m;
  };
  const unitSphere = new THREE.SphereGeometry(1, 20, 12);
  const sphere = (x: number, y: number, z: number, rx: number, ry: number, rz: number, material: THREE.Material, parent: THREE.Object3D = group) => {
    const m = mesh(unitSphere, material, parent); m.position.set(x, y, z); m.scale.set(rx, ry, rz); return m;
  };
  const curve = (points: THREE.Vector3[], radius: number, material: THREE.Material, parent: THREE.Object3D = group) => {
    const path = new THREE.CatmullRomCurve3(points);
    const m = mesh(new THREE.TubeGeometry(path, 48, radius, 10, false), material, parent);
    return { path, mesh: m };
  };
  const follicleOffset = (y: number) => -.085 * (y - 1.4) + .025 * Math.sin(y * 3);
  const tube = (x: number, z: number, radius: number, thickness: number, bottom: number, top: number, mat: THREE.Material) => {
    // Both sides and the annular rim make the lumen legible from above.
    const points = [new THREE.Vector2(radius - thickness, bottom), new THREE.Vector2(radius * .85, bottom), new THREE.Vector2(radius * 1.06, bottom + .28), new THREE.Vector2(radius * .98, .05), new THREE.Vector2(radius * 1.08, .58), new THREE.Vector2(radius, top), new THREE.Vector2(radius - thickness, top), new THREE.Vector2(radius - thickness, bottom)];
    const geometry = new THREE.LatheGeometry(points, 32);
    const pos = geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) + follicleOffset(pos.getY(i)));
    geometry.computeVertexNormals();
    const m = mesh(geometry, mat); m.position.set(x, 0, z); m.name = 'follicle-invagination'; return m;
  };
  // Flat-sided, shallow specimen leaves its internal units readable in oblique view.
  const block = mesh(new THREE.BoxGeometry(5.15, 3.15, 1.5), dermis);
  block.position.set(0, -.4, -.10);
  const epiBase = mesh(new THREE.BoxGeometry(5.15, .22, 1.5), epidermis);
  epiBase.position.set(0, 1.285, -.10);
  // Subtle horizontal strata and cut edges make depth apparent without a label.
  for (const y of [1.21, 1.34]) {
    const edge = mesh(new THREE.BoxGeometry(5.15, .018, .025), wall);
    edge.position.set(0, y, .66);
  }
  const xs = [-1.22, 1.15];
  const follicleZ = .73;
  const retentionStart = .36, speed = 2.5;
  const flows: { path: THREE.CatmullRomCurve3; beads: THREE.Mesh[]; stops: number[] }[] = [];
  const plugs: THREE.Group[] = [];
  const distalHairs: THREE.Mesh[] = [];
  const inflammationMarks: THREE.Group[] = [];
  const halos: THREE.Mesh[] = [];
  const domes: THREE.Mesh[] = [];
  const papuleTint = new THREE.Color(0xbc807d);
  xs.forEach((x, index) => {
    // The collar projects slightly in front of the section, exposing a true open ring.
    tube(x, follicleZ, .24, .055, -1.05, 1.43, wall);
    const bulb = sphere(x + .20, -1.10, follicleZ, .23, .34, .19, wall); bulb.name = 'hair-root-bulb';
    sphere(x + .20, -1.20, follicleZ + .05, .11, .18, .11, hairMat).name = 'hair-root';
    // A thin central shaft leaves space around it for sebum in the lumen.
    const shaftPath = [new THREE.Vector3(x + .20, -1.14, follicleZ), new THREE.Vector3(x + .14, -.25, follicleZ), new THREE.Vector3(x + .06, .72, follicleZ)];
    curve(shaftPath, .038, hairMat).mesh.name = 'hair-shaft-internal';
    const distal = curve([new THREE.Vector3(x + .06, .72, follicleZ), new THREE.Vector3(x + .03, 1.48, follicleZ), new THREE.Vector3(x + .10, 1.80, follicleZ), new THREE.Vector3(x + .22, 2.12, follicleZ)], .039, hairMat).mesh;
    const hairPos = distal.geometry.getAttribute('position');
    const hairPath = new THREE.CatmullRomCurve3([new THREE.Vector3(x + .06, .72, follicleZ), new THREE.Vector3(x + .03, 1.48, follicleZ), new THREE.Vector3(x + .10, 1.80, follicleZ), new THREE.Vector3(x + .22, 2.12, follicleZ)]);
    for (let j = 0; j < hairPos.count; j++) { const u = Math.floor(j / 11) / 48; const c = hairPath.getPointAt(u); const v = new THREE.Vector3().fromBufferAttribute(hairPos, j).sub(c).multiplyScalar(Math.max(.05, 1 - u * .94)).add(c); hairPos.setXYZ(j, v.x, v.y, v.z); }
    distal.geometry.computeVertexNormals(); distal.name = 'hair-shaft-tapered';
    distalHairs.push(distal);
    const sign = index === 0 ? -1 : 1;
    const gx = x + sign * .55;
    // Several lobules join a short duct opening directly into the follicular lumen.
    for (const [dx, dy, dz, rx, ry, rz] of [
      [-.15, -.13, 0, .21, .23, .16], [.03, -.22, .02, .22, .22, .16],
      [.18, -.09, 0, .19, .21, .15], [-.13, .12, .01, .20, .19, .15], [.09, .13, .02, .22, .20, .16]
    ]) sphere(gx + sign * dx, .02 + dy, follicleZ + dz, rx * 1.25, ry * 1.20, rz * 1.3, gland).name = 'sebaceous-lobule';
    const ductStart = new THREE.Vector3(gx, .06, follicleZ + .03);
    const inLumen = (y: number) => new THREE.Vector3(x + follicleOffset(y) + sign * .08, y, follicleZ + .08);
    const duct = [ductStart, new THREE.Vector3(x + sign * .37, .12, follicleZ + .03), inLumen(.25)];
    curve(duct, .065, ductMat);
    // The two ducts have different lengths because both shafts tilt in the same direction.
    const flowPath = new THREE.CatmullRomCurve3([...duct, inLumen(.60), inLumen(1.20), inLumen(1.47),
      new THREE.Vector3(x + sign * .38, 1.45, .61), new THREE.Vector3(x + sign * .56, 1.44, .53)]);
    flowPath.arcLengthDivisions = (flowPath.points.length - 1) * 30;
    const lengths = flowPath.getLengths();
    const limit = lengths[duct.length * 30] / flowPath.getLength();
    const beads = Array.from({ length: 5 }, () => sphere(0, 0, 0, .048, .055, .045, sebumMat));
    for (const bead of beads) bead.name = 'sebum-droplet';
    const stops = beads.map((_, n) => {
      const atBlock = retentionStart * speed + n / beads.length;
      const cycle = Math.ceil(atBlock - limit);
      const rank = Math.floor((cycle + limit - atBlock) * beads.length);
      return cycle + limit * (1 - rank / beads.length);
    });
    flows.push({ path: flowPath, beads, stops });
    const plug = new THREE.Group(); group.add(plug); plugs.push(plug);
    plug.name = 'keratin-plug';
    // Irregular nested curved lamellae convey compacted keratin rather than stacked discs.
    const core = sphere(x + .035, .98, follicleZ + .02, .165, .28, .13, plugMat, plug); core.name = 'keratin-core';
    for (let k = 0; k < 6; k++) {
      const yy = .77 + k * .074;
      const line = curve([new THREE.Vector3(x - .11, yy - .018, follicleZ + .145), new THREE.Vector3(x - .035, yy + .022, follicleZ + .16), new THREE.Vector3(x + .05, yy - .015, follicleZ + .16), new THREE.Vector3(x + .15, yy + .02, follicleZ + .12)], .012, keratinMat, plug).mesh;
      line.name = 'keratin-lamella';
    }
    // The opaque cap intersects the epidermis and reads as raised skin.
    // A raised patch of epidermis slopes continuously back into the flat surface.
    const contour = Array.from({length: 22}, (_, k) => {
      const r = 1 - k / 21;
      return new THREE.Vector2(r, .5 + .5 * Math.cos(Math.PI * r));
    });
    const capMaterial = solid(0xdab8a7, .83);
    capMaterial.side = THREE.DoubleSide;
    const dome = mesh(new THREE.LatheGeometry(contour, 44), capMaterial);
    dome.position.set(x, 1.393, follicleZ - .10);
    dome.name = 'closed-skin-cap';
    domes.push(dome);
    const halo = sphere(x, .87, follicleZ - .04, .31, .35, .13, inflammationMat); halo.name = 'upper-follicle-inflammation'; halos.push(halo);
    const marks = new THREE.Group(); marks.name = 'inflammatory-granules'; group.add(marks); inflammationMarks.push(marks);
    for (let k = 0; k < 32; k++) {
      const a = k * 2.39996, r = .18 + .13 * ((k * 7) % 11) / 10;
      const granule = sphere(x + Math.cos(a) * r, .87 + Math.sin(a) * r * 1.2, follicleZ + .17, .025 + (k % 3) * .006, .022 + (k % 4) * .004, .018, k % 3 ? bumpMat : keratinMat, marks);
      granule.name = 'inflammatory-granule';
    }
  });
  // Undulating strata on the exposed edge suggest the epidermal tissue boundary.
  for (const y of [1.23, 1.32]) {
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j <= 30; j++) {
      const px = -2.57 + j * 5.14 / 30;
      pts.push(new THREE.Vector3(px, y + .025 * Math.sin(px * 6), .69));
    }
    curve(pts, .012, wall);
  }
  // Fine, gently curved fibers break up the flat dermal cut face.
  const fiberMat = transparent(0xe8c7b6, .50);
  const fiber = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(.18, .06, .01), new THREE.Vector3(.38, .015, 0),
  ]);
  const fibers = new THREE.InstancedMesh(new THREE.TubeGeometry(fiber, 12, .012, 6), fiberMat, 35);
  const translation = new THREE.Matrix4();
  for (let row = 0; row < 5; row++) for (let col = 0; col < 7; col++) {
    const x = -2.35 + col * .73 + (row % 2) * .19, y = -1.60 + row * .48;
    fibers.setMatrixAt(row * 7 + col, translation.makeTranslation(x, y, .68));
  }
  group.add(fibers);
  // Small background hairs establish the scale of an ordinary skin surface.
  for (let i = 0; i < 6; i++) {
    const hx = -2.2 + i * .84, hz = -.52 + (i % 2) * .25;
    const hair = mesh(new THREE.ConeGeometry(.025, .30 + (i % 3) * .08, 8), hairMat);
    hair.position.set(hx, 1.54 + (i % 3) * .04, hz); hair.rotation.z = -.14; hair.name = 'background-hair';
  }
  // A neighboring eccrine coil and duct are static in both panels.
  const coilPoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 100; i++) {
    const a = i / 100 * Math.PI * 8;
    coilPoints.push(new THREE.Vector3(2.10 + Math.cos(a) * (.12 + .025 * Math.sin(a * .5)), -1.20 + i / 100 * .38 + Math.sin(a) * .10, .44 + Math.sin(a) * .12));
  }
  curve(coilPoints, .037, sweatMat);
  curve([coilPoints[coilPoints.length - 1], new THREE.Vector3(2.12, -.15, .44), new THREE.Vector3(2.10, .60, .44), new THREE.Vector3(2.10, 1.42, .44)], .035, sweatMat);
  const smooth = (a: number, b: number, t: number) => { const v = THREE.MathUtils.clamp((t - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  function update(t: number) {
    const time = THREE.MathUtils.clamp(t, 0, 1);
    const retention = diseased ? smooth(retentionStart, .50, time) : 0;
    const closed = diseased ? smooth(.50, .65, time) : 0;
    const inflamed = diseased ? smooth(.75, .91, time) : 0;
    plugs.forEach((plug, i) => {
      plug.visible = retention > .015;
      distalHairs[i].visible = true;
      distalHairs[i].scale.y = 1 - closed * .57;
      distalHairs[i].position.y = .72 * closed * .57;
      inflammationMarks[i].visible = i === 1 && inflamed > .1;
      plug.scale.set(1, Math.max(.01, retention), 1);
      // Scale about the lower end rather than the world origin.
      plug.position.y = .70 * (1 - Math.max(.01, retention));
      domes[i].visible = closed > .01;
      const irritation = i === 1 ? inflamed : 0;
      domes[i].scale.set(.44 + .24 * irritation, .20 * closed + .24 * irritation, .37 + .16 * irritation);
      (domes[i].material as THREE.MeshStandardMaterial).color.setHex(0xdab8a7).lerp(papuleTint, irritation);
      halos[i].visible = i === 1 && inflamed > .01;
    });
    inflammationMat.opacity = .38 * inflamed;

    flows.forEach(({ path, beads, stops }) => beads.forEach((bead, n) => {
      // Let droplets already above the obstruction exit. Newly secreted droplets
      // queue below it in order, without reversing through the developing plug.
      const moving = time * speed + n / beads.length;
      const phase = (diseased ? Math.min(moving, stops[n]) : moving) % 1;
      bead.position.copy(path.getPointAt(phase));
      bead.visible = time >= .13;
    }));
  }
  function setOpacity(value: number) {
    const factor = THREE.MathUtils.clamp(value, .05, 1);
    for (const mat of glass) {
      // Animated inflammatory materials retain their time-dependent opacity.
      if (mat !== inflammationMat) mat.opacity = mat.userData.baseOpacity * factor;
    }
  }
  update(0);
  return { group, update, setOpacity, anchors: () => [[-1.22 + follicleOffset(.25), .25, .73], [-1.77, .02, .73], [0, 1.4, .66], [0, -.65, .66], [2.1, -1, .44]] };
}
