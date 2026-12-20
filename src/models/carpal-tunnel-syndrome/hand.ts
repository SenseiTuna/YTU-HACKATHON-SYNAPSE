import * as THREE from 'three';

type Point = [number, number, number];
type FlatPoint = [number, number];
type GridPoint = { x: number; y: number; distance: number };
const { clamp, smoothstep, lerp } = THREE.MathUtils;

// A palmar view of a RIGHT hand. +Y is distal, +Z is palmar, and −X is radial.
export const wristFocus: Point = [-.06, -1.68, .17];

const palette = {
  deepGlass: '#244f62', paleGlass: '#6d9eae', edge: '#8cc4ce', shade: '#203b49',
  tendon: '#719c9d', bone: '#87aab1', roof: '#8eb7be', cut: '#a7dce4',
  median: '#dfc98d', ulnar: '#80b9b4', trace: '#ffedbd', symptom: '#c5a9ff',
};

function makeOutline(): THREE.Vector2[] {
  const p = new THREE.Path();
  p.moveTo(-.57, -2.61);
  p.bezierCurveTo(-.70, -2.40, -.64, -1.83, -.60, -1.62);
  p.bezierCurveTo(-.60, -1.36, -.82, -1.19, -.91, -.86);
  p.bezierCurveTo(-1.02, -.60, -1.19, -.48, -1.44, -.23);
  p.bezierCurveTo(-1.59, -.07, -1.74, .04, -1.82, .23);
  p.bezierCurveTo(-1.91, .44, -1.68, .53, -1.52, .45);
  p.bezierCurveTo(-1.40, .40, -1.27, .23, -1.13, .12);
  p.bezierCurveTo(-1.02, .04, -.89, -.04, -.82, .00);
  p.bezierCurveTo(-.74, .05, -.80, .27, -.81, .52);
  p.bezierCurveTo(-.84, .88, -.86, 1.15, -.87, 1.47);
  p.bezierCurveTo(-.89, 1.72, -.93, 2.01, -.89, 2.18);
  p.bezierCurveTo(-.86, 2.31, -.72, 2.37, -.62, 2.31);
  p.bezierCurveTo(-.49, 2.25, -.49, 2.05, -.48, 1.80);
  p.bezierCurveTo(-.47, 1.54, -.46, 1.22, -.44, .96);
  p.bezierCurveTo(-.43, .82, -.33, .81, -.30, .98);
  p.bezierCurveTo(-.27, 1.38, -.29, 1.74, -.29, 2.08);
  p.bezierCurveTo(-.29, 2.35, -.31, 2.55, -.18, 2.64);
  p.bezierCurveTo(-.10, 2.70, .05, 2.68, .10, 2.58);
  p.bezierCurveTo(.17, 2.47, .13, 2.24, .14, 2.07);
  p.bezierCurveTo(.13, 1.67, .14, 1.33, .15, 1.04);
  p.bezierCurveTo(.16, .86, .25, .86, .28, 1.03);
  p.bezierCurveTo(.30, 1.30, .30, 1.63, .32, 1.94);
  p.bezierCurveTo(.33, 2.14, .32, 2.35, .45, 2.41);
  p.bezierCurveTo(.54, 2.45, .65, 2.40, .69, 2.29);
  p.bezierCurveTo(.74, 2.14, .70, 1.95, .70, 1.72);
  p.bezierCurveTo(.69, 1.41, .67, 1.13, .66, .92);
  p.bezierCurveTo(.65, .73, .74, .72, .78, .90);
  p.bezierCurveTo(.82, 1.19, .84, 1.46, .90, 1.65);
  p.bezierCurveTo(.94, 1.80, 1.04, 1.84, 1.12, 1.80);
  p.bezierCurveTo(1.26, 1.74, 1.23, 1.61, 1.20, 1.44);
  p.bezierCurveTo(1.17, 1.18, 1.13, .91, 1.09, .57);
  p.bezierCurveTo(1.05, .21, 1.03, -.30, .88, -.72);
  p.bezierCurveTo(.80, -1.02, .68, -1.25, .64, -1.62);
  p.bezierCurveTo(.61, -1.87, .66, -2.42, .53, -2.61);
  p.bezierCurveTo(.45, -2.72, -.49, -2.73, -.57, -2.61);
  return p.getPoints(9);
}

const outline = makeOutline();
const radiusSegments = outline.slice(1).map((b, i) => {
  const a = outline[i];
  return { a, b, dx: b.x - a.x, dy: b.y - a.y, invLength: 1 / a.distanceToSquared(b) };
});

function distanceToOutline(x: number, y: number): number {
  let inside = false;
  let distance2 = Infinity;
  for (const { a, b, dx, dy, invLength } of radiusSegments) {
    if ((a.y > y) !== (b.y > y) && x < a.x + (y - a.y) * dx / dy) inside = !inside;
    const portion = clamp(((x - a.x) * dx + (y - a.y) * dy) * invLength, 0, 1);
    distance2 = Math.min(distance2, (x - a.x - portion * dx) ** 2 + (y - a.y - portion * dy) ** 2);
  }
  return Math.sqrt(distance2) * (inside ? 1 : -1);
}

const gaussian = (x: number, center: number, width: number) => Math.exp(-(((x - center) / width) ** 2));

// Elevation follows the pads of the palm and digits, with a continuous rounded edge.
function profile(x: number, y: number, signedDistance: number, palmar: boolean): number {
  const distance = Math.max(0, signedDistance);
  const palm = (1 - smoothstep(y, .2, .8)) * smoothstep(y, -1.9, -1.1);
  const thumb = smoothstep(-x, .77, 1.4) * (1 - smoothstep(y, .48, .73));
  const digital = smoothstep(y, .12, .76);
  const thenar = gaussian(x, -.54 + .31 * clamp(-y, .1, 1.3), .32) * gaussian(y, -.60, .61);
  const hypothenar = gaussian(x, .72, .36) * gaussian(y, -.56, .67);
  const arch = gaussian(y, -.13, 1.15) * gaussian(x, .09, .9);
  const offset = .105 * thumb - .027 * digital + .013 * y;
  const maxDepth = palmar
    ? .198 - .049 * digital + .135 * thenar + .125 * hypothenar - .035 * arch
    : .187 - .038 * digital + .02 * palm;
  const width = .23 - .075 * Math.max(thumb, digital);
  const taper = Math.sqrt(1 - (1 - clamp(distance / width, 0, 1)) ** 2);
  return offset + (palmar ? 1 : -1) * maxDepth * taper;
}

function surface(x: number, y: number, offset = 0): Point {
  return [x, y, profile(x, y, distanceToOutline(x, y), true) + offset];
}

const step = .032;
const columns = Math.ceil(3.3 / step), rows = Math.ceil(5.54 / step);
let grid: GridPoint[][] | undefined;

function handGrid(): GridPoint[][] {
  return grid ??= Array.from({ length: rows + 1 }, (_, row) =>
    Array.from({ length: columns + 1 }, (_, column) => {
      const x = -1.94 + step * column, y = -2.76 + step * row;
      return { x, y, distance: distanceToOutline(x, y) };
    }),
  );
}

// The same clipped lattice creates the rounded skin shell and its raised sensory overlay.
function buildSurface(sensory: boolean): THREE.BufferGeometry {
  const positions: number[] = [], indices: number[] = [];
  const shared = new Map<string, number>();
  const lattice = handGrid().map(row => row.map(point => ({ ...point,
    field: sensory ? sensoryDistance(point) : point.distance,
  })));
  type SurfacePoint = typeof lattice[number][number];

  function addVertex(p: SurfacePoint, palmar: boolean): number {
    const z = profile(p.x, p.y, p.distance, palmar) + (sensory ? .016 : 0);
    const key = `${p.x.toFixed(6)},${p.y.toFixed(6)},${z.toFixed(6)}`;
    const existing = shared.get(key);
    if (existing !== undefined) return existing;
    const index = positions.length / 3;
    shared.set(key, index);
    positions.push(p.x, p.y, z);
    return index;
  }

  function clipTriangle(a: SurfacePoint, b: SurfacePoint, c: SurfacePoint) {
    const all = [a, b, c];
    const points = all.flatMap((point, i) => {
      const next = all[(i + 1) % all.length];
      const region = point.field >= 0 ? [point] : [];
      if ((point.field > 0 && next.field < 0) || (point.field < 0 && next.field > 0)) {
        const fraction = point.field / (point.field - next.field);
        region.push({ x: lerp(point.x, next.x, fraction), y: lerp(point.y, next.y, fraction),
          distance: sensory ? lerp(point.distance, next.distance, fraction) : 0, field: 0 });
      }
      return region;
    });
    for (let i = 1; i + 1 < points.length; i++) {
      indices.push(addVertex(points[0], true), addVertex(points[i], true), addVertex(points[i + 1], true));
      if (!sensory) indices.push(addVertex(points[0], false), addVertex(points[i + 1], false), addVertex(points[i], false));
    }
  }

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const a = lattice[row][col], b = lattice[row][col + 1];
      const c = lattice[row + 1][col + 1], d = lattice[row + 1][col];
      clipTriangle(a, b, c);
      clipTriangle(a, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function sensoryDistance({ x, y, distance }: GridPoint): number {
  const thumb = Math.min(-.90 - x, y + .31 + (-x - 1.14) * .88);
  const index = Math.min(-.35 - x, x + .98, y - .62);
  const middle = Math.min(.21 - x, x + .33, y - .69);
  // Split the ring finger along its axis. Its thumb-facing (radial) half is the overlay.
  const ringMidline = .488 + .015 * smoothstep(y, .85, 2.3);
  const radialRing = Math.min(ringMidline - x, x - .235, y - .59);
  return Math.min(distance - .024, Math.max(thumb, index, middle, radialRing));
}

const curve = (points: Point[]) => new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
const ease = (t: number, lo: number, hi: number) => smoothstep(t, lo, hi);

function tube(path: THREE.CatmullRomCurve3, radius: number, material: THREE.Material, name: string, order: number) {
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, Math.ceil(path.getLength() * 28), radius, 8, false), material);
  mesh.name = name;
  mesh.renderOrder = order;
  return mesh;
}

function basic(color: string, opacity = 1): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
}

function createGlass() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      deepColor: { value: new THREE.Color(palette.deepGlass) },
      softColor: { value: new THREE.Color(palette.paleGlass) },
      edgeColor: { value: new THREE.Color(palette.edge) },
      strength: { value: .67 },
    },
    vertexShader: `
      varying vec3 surfaceNormal;
      varying vec3 localPosition;
      void main() {
        surfaceNormal = normalize(normalMatrix * normal);
        localPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform vec3 deepColor;
      uniform vec3 softColor;
      uniform vec3 edgeColor;
      uniform float strength;
      varying vec3 surfaceNormal;
      varying vec3 localPosition;
      void main() {
        vec3 normal = normalize(surfaceNormal);
        float grazing = pow(1. - abs(normal.z), 2.1);
        float light = max(dot(normal, normalize(vec3(-.65, .65, 1.))), 0.);
        vec3 color = mix(deepColor, softColor, light * .54);
        color = mix(color, edgeColor, grazing * .78);
        float cut = smoothstep(-2.64, -2.38, localPosition.y);
        gl_FragColor = vec4(color, mix(.33, strength, cut) + (1. - strength) * grazing);
        #include <colorspace_fragment>
      }`,
  });
}

function createHatching() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { reveal: { value: 0 }, hatchColor: { value: new THREE.Color(palette.symptom) } },
    vertexShader: `
      varying vec2 localPosition;
      void main() {
        localPosition = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float reveal;
      uniform vec3 hatchColor;
      varying vec2 localPosition;
      void main() {
        float angle = (localPosition.y - localPosition.x * .58) * 11.5;
        float shade = abs(fract(angle) - .5);
        float antialias = max(fwidth(angle) * .52, .015);
        float stroke = 1. - smoothstep(.093 - antialias, .093 + antialias, shade);
        float relief = 1. - smoothstep(.178 - antialias, .178 + antialias, abs(fract(angle + .028) - .5));
        vec3 raised = mix(hatchColor * .45, hatchColor, stroke);
        gl_FragColor = vec4(raised, reveal * (.30 + relief * .25 + stroke * .42));
        #include <colorspace_fragment>
      }`,
  });
}

const thumbCleat: FlatPoint[][] = [
  [[-1.40,.16],[-1.34,.22],[-1.29,.31]],
  [[-1.20,-.06],[-1.14,.00],[-1.09,.10]],
];

function creaseDetails(group: THREE.Group) {
  const shadow = basic(palette.shade, .82), lip = basic(palette.edge, .26);
  const creases: FlatPoint[][] = [
    [[-.69,.18],[-.54,.11],[-.39,-.02],[-.31,-.22],[-.32,-.45],[-.42,-.67],[-.48,-.89],[-.42,-1.15]],
    [[-.54,.11],[-.28,.01],[-.02,-.13],[.23,-.23],[.52,-.32],[.76,-.35]],
    [[-.35,.34],[-.13,.31],[.12,.24],[.43,.17],[.66,.04],[.89,-.12]],
    [[-.48,-1.78],[-.26,-1.76],[-.04,-1.79],[.23,-1.81],[.49,-1.77]],
    [[-.44,-1.96],[-.24,-1.94],[.01,-1.96],[.29,-1.98],[.45,-1.96]],
    ...thumbCleat,
  ];
  const joints: [number, number, number][] = [
    [-.67,.73,.148],[-.67,1.30,.153],[-.69,1.78,.146],
    [-.065,.80,.145],[-.066,1.48,.158],[-.075,2.00,.155],
    [.494,.73,.143],[.487,1.29,.138],[.515,1.79,.141],
    [.929,.58,.125],[.963,.96,.119],[1.016,1.34,.113],
  ];
  joints.forEach(([x,y,width]) => {
    creases.push([[x-width,y-.014],[x-width*.4,y+.015],[x+width*.35,y+.008],[x+width,y-.019]]);
    creases.push([[x-width*.65,y+.044],[x+width*.05,y+.063],[x+width*.64,y+.041]]);
  });
  creases.forEach((points, i) => {
    group.add(tube(curve(points.map(([x,y]) => surface(x,y,.004))), i < 5 ? .012 : .006, shadow, 'palmar-flexion-crease', 3));
    group.add(tube(curve(points.map(([x,y]) => surface(x,y-.017,.005))), .006, lip, 'palmar-crease-rim', 3));
  });
}

function handStructures(group: THREE.Group) {
  const tendons = basic(palette.tendon, .23), bone = basic(palette.bone, .18), roof = basic(palette.roof, .28);
  const tendonEnds: FlatPoint[] = [[-1.63,.31],[-.72,2.19],[-.07,2.53],[.53,2.28],[1.06,1.65]];
  tendonEnds.forEach(([x,y], i) => {
    const start = -.37 + i * .14;
    const path = curve([[start,-2.51,-.045],[start*.9,-1.67,-.04],[start+.06,-.63,-.012],[x*.92,y*.59,-.03],[x,y,-.018]]);
    group.add(tube(path, i === 0 ? .032 : .036, tendons, 'flexor-tendon', 2));
  });
  const wristBones: [number, number, number, number][] = [
    [-.33,-1.57,.16,.17],[-.065,-1.56,.13,.16],[.19,-1.56,.125,.16],[.40,-1.54,.12,.16],
    [-.40,-1.30,.12,.12],[-.166,-1.29,.15,.125],[.101,-1.29,.137,.137],[.34,-1.31,.14,.124],
  ];
  const boneGeometry = new THREE.IcosahedronGeometry(1, 1);
  wristBones.forEach(([x,y,rx,ry], i) => {
    const body = new THREE.Mesh(boneGeometry, bone);
    body.name = 'carpal-bone';
    body.position.set(x,y,-.075);
    body.scale.set(rx,ry,.105);
    body.rotation.z = i % 2 === 0 ? -.24 : .21;
    body.renderOrder = 2;
    group.add(body);
  });
  for (let i = 0; i < 4; i++) {
    const y = -1.79 + i * .042;
    group.add(tube(curve([[-.50,y-.01,.112],[-.26,y+.025,.19],[0,y+.035,.216],[.24,y+.028,.198],[.47,y,.11]]), .016, roof, 'flexor-retinaculum', 4));
  }
}

type NerveBranch = { path: THREE.CatmullRomCurve3; start: number; end: number };

function addNerves(group: THREE.Group, diseased: boolean) {
  const median = basic(palette.median, .95);
  const ulnar = basic(palette.ulnar, .74);
  const trunk = curve([[-.11,-2.52,.10],[-.105,-1.96,.117],[-.085,-1.68,.127],[-.065,-1.43,.143],[-.075,-1.13,.17],[-.05,-.69,.187]]);
  const root = tube(trunk,.049,median,'median-nerve-through-wrist',5);
  if (diseased) {
    const positions = root.geometry.getAttribute('position');
    for (let i = 0; i < positions.count; i++) {
      const y = positions.getY(i);
      const narrowed = gaussian(y, -1.66, .17);
      const zCenter = .127 + .05 * (y + 1.68);
      const xCenter = -.085 + .09 * (y + 1.68);
      positions.setZ(i, lerp(positions.getZ(i), zCenter, narrowed * .63));
      positions.setX(i, xCenter + (positions.getX(i) - xCenter) * (1 - .30 * narrowed));
    }
    root.geometry.computeVertexNormals();
  }
  group.add(root);

  const fork: Point = [-.05,-.69,.187];
  const thumbFork: Point = [-1.04,-.16,.171];
  const medialFork: Point = [-.325,.60,.137];
  const radialFork: Point = [.19,.65,.147];
  const branches: NerveBranch[] = [{ path: trunk, start: 0, end: .39 }];
  function branch(points: Point[], radius: number, start: number, end: number, name = 'median-digital-branch') {
    const path = curve(points);
    group.add(tube(path, radius, median, name, 5));
    branches.push({ path, start, end });
  }

  branch([fork,[-.32,-.58,.22],[-.65,-.38,.259],[-.85,-.26,.20],thumbFork], .031,.39,.62);
  branch([thumbFork,[-1.26,-.055,.205],[-1.44,.114,.24],[-1.67,.30,.226]], .020,.62,1);
  branch([thumbFork,[-1.19,.040,.189],[-1.39,.238,.198],[-1.60,.373,.209]], .015,.62,1);
  branch([fork,[-.28,-.30,.182],[-.54,.26,.153],[-.72,.71,.116],[-.74,1.53,.104],[-.75,2.19,.104]], .024,.39,1);
  branch([fork,[-.17,-.32,.166],[-.29,.25,.144],medialFork], .029,.39,.70);
  branch([medialFork,[-.53,.87,.101],[-.53,1.39,.086],[-.58,2.14,.100]], .018,.70,1);
  branch([medialFork,[-.185,.88,.109],[-.185,1.67,.115],[-.18,2.51,.114]], .019,.70,1);
  branch([fork,[.065,-.31,.164],[.14,.30,.155],radialFork], .028,.39,.70);
  branch([radialFork,[.065,.94,.109],[.043,1.59,.111],[.027,2.52,.113]], .019,.70,1);
  branch([radialFork,[.356,.84,.110],[.387,1.48,.104],[.423,2.30,.104]], .020,.70,1);

  const ulnarFork: Point = [.711,-.23,.177];
  const outOfTunnel: Point[] = [[.368,-2.52,.078],[.41,-1.99,.098],[.48,-1.68,.133],[.57,-1.29,.159],[.66,-.77,.21],ulnarFork];
  group.add(tube(curve(outOfTunnel), .034, ulnar, 'ulnar-nerve-bypassing-tunnel', 5));
  group.add(tube(curve([ulnarFork,[.69,.34,.145],[.61,.83,.103],[.606,1.64,.105],[.597,2.24,.102]]), .019, ulnar, 'ulnar-half-of-ring-finger', 5));
  group.add(tube(curve([ulnarFork,[.874,.26,.156],[.923,.72,.105],[.987,1.27,.107],[1.065,1.685,.105]]), .022, ulnar, 'ulnar-nerve-to-little-finger', 5));
  return branches;
}

function addSectionLocator(group: THREE.Group, diseased: boolean) {
  const locator = new THREE.Group();
  locator.name = 'transverse-wrist-section-plane';
  const translucent = basic(palette.cut, .10);
  translucent.side = THREE.DoubleSide;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1.50, .74), translucent);
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(.01,wristFocus[1],.025);
  plane.renderOrder = 6;
  locator.add(plane);
  const outlineMaterial = basic(palette.cut, .8);
  const corners: Point[] = [[-.74,-1.68,.395],[.76,-1.68,.395],[.76,-1.68,-.345],[-.74,-1.68,-.345]];
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i], b = corners[(i + 1) % corners.length];
    const count = i % 2 === 0 ? 16 : 8;
    for (let j = 0; j < count; j++) {
      const dash = [j / count, (j + .56) / count].map(fraction => a.map((n, k) => lerp(n, b[k], fraction)) as Point);
      locator.add(tube(curve(dash), .010, outlineMaterial, 'dashed-section-border', 6));
    }
  }
  if (diseased) {
    const compression = basic(palette.trace, .90);
    for (const sign of [-1,1]) {
      const x = wristFocus[0] + sign * .18;
      locator.add(tube(curve([[x,-1.82,.315],[x-sign*.068,-1.68,.34],[x,-1.54,.315]]), .022, compression, 'wrist-compression-chevrons', 6));
    }
  }
  group.add(locator);
  return { translucent, outlineMaterial };
}

let skinGeometry: THREE.BufferGeometry | undefined;
let hatchingGeometry: THREE.BufferGeometry | undefined;

const mappingStart = .754;
const mappingDuration = .141;
const compressionDelay = .024;

function addEndpointResponses(group: THREE.Group, diseased: boolean) {
  const ring = new THREE.RingGeometry(.73, 1, 32);
  const terminals: [number, number, number, number, number][] = [
    [-1.62,.31,.118,.149,.77],[-.672,2.15,.124,.151,.04],
    [-.082,2.46,.127,.170,.01],[.421,2.25,.064,.143,-.01],
  ];
  const ripples = terminals.flatMap(([x,y,rx,ry,angle]) => [0,1].map(i => {
    const material = basic(palette.trace);
    const mesh = new THREE.Mesh(ring, material);
    mesh.name = 'symbolic-distal-response';
    mesh.position.set(...surface(x,y,.047+i*.006));
    mesh.rotation.z = angle;
    mesh.renderOrder = 8;
    group.add(mesh);
    return { mesh, material, rx, ry, delay: i * .010 };
  }));

  return (t: number) => {
    const arrival = mappingStart + mappingDuration + (diseased ? compressionDelay : 0);
    for (const { mesh, material, rx, ry, delay } of ripples) {
      const phase = (t - arrival - delay) / (diseased ? .030 : .046);
      mesh.visible = phase > 0 && phase < 1;
      if (mesh.visible) {
        const radius = lerp(.42,1,phase) * (diseased ? .73 : 1);
        mesh.scale.set(radius * rx, radius * ry, 1);
        material.opacity = (diseased ? .48 : 1) * ease(phase, 0, .12) * (1 - ease(phase, .36, 1));
      }
    }
  };
}

export function createHand(diseased: boolean) {
  const group = new THREE.Group();
  group.name = 'left-hand-palmar-view';

  const glass = createGlass();
  const skin = new THREE.Mesh(skinGeometry ??= buildSurface(false), glass);
  skin.name = 'continuous-rounded-skin-shell';
  skin.renderOrder = 1;
  group.add(skin);
  creaseDetails(group);
  handStructures(group);
  const branches = addNerves(group, diseased);
  const locator = addSectionLocator(group, diseased);

  const marker = new THREE.SphereGeometry(1, 12, 8);
  const flow = branches.map(({ path, start, end }) => {
    const points = Array.from({ length: 4 }, () => {
      const material = basic(palette.trace);
      const dot = new THREE.Mesh(marker, material);
      dot.renderOrder = 6;
      dot.name = 'symbolic-wrist-to-digit-trace';
      group.add(dot);
      return dot;
    });
    return { path, start, end, points };
  });
  const updateResponses = addEndpointResponses(group, diseased);

  const patchMaterial = createHatching();
  const patch = diseased ? new THREE.Mesh(hatchingGeometry ??= buildSurface(true), patchMaterial) : undefined;
  if (patch) {
    patch.name = 'sensory-hatching-thumb-index-middle-radial-half-ring';
    patch.renderOrder = 7;
    group.add(patch);
  }

  function update(t: number) {
    const approach = ease(t, .019, .16) * (1 - ease(t, .68, .80));
    const hold = ease(t, .939, .974);
    locator.translucent.opacity = .052 + .13 * approach;
    locator.outlineMaterial.opacity = .29 + .63 * approach;
    // These trails locate connected digital branches. They are a map, with no measured speed or latency.
    const travel = (t - mappingStart) / mappingDuration;
    const wrist = .18; // The wrist is 46% along the trunk, which occupies the first 39% of the route.
    for (const { path, start, end, points } of flow) {
      points.forEach((point, i) => {
        let position = travel - i * .022;
        if (diseased && position > wrist) position = Math.max(wrist, position - compressionDelay / mappingDuration);
        const progress = (position - start) / (end - start);
        point.visible = progress >= 0 && progress <= 1.015;
        if (point.visible) {
          const attenuation = diseased ? lerp(1, .50, ease(position, wrist, .44)) : 1;
          path.getPointAt(clamp(progress, 0, 1), point.position);
          point.position.z += .018;
          point.scale.setScalar((.061 - i * .008) * lerp(.68, 1, attenuation));
          point.material.opacity = (1 - i * .18) * attenuation;
        }
      });
    }
    updateResponses(t);
    patchMaterial.uniforms.reveal.value = hold;
    if (patch) patch.visible = hold > 0;
  }

  update(0);
  return {
    group, update,
    setOpacity(opacity: number) { glass.uniforms.strength.value = clamp(opacity, .12, .95); },
  };
}

export function handAnchors(_diseased: boolean, _t: number): Point[] {
  return [[-.084,-1.68,.135],[.13,-1.68,.215],[.15,-1.32,-.04],[-.232,-1.22,-.02],[.485,-1.68,.146]];
}
