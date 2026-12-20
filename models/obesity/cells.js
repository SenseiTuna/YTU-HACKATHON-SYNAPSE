import * as THREE from 'three';

// A lobule of white adipose tissue, seen in relief. One lipid droplet per cell.
// This is one example of hypertrophy. Cell number stays fixed and lengths use scene units.
// https://histology.siu.edu/intro/ct.htm • https://pmc.ncbi.nlm.nih.gov/articles/PMC4347644/
const { PI, cos, sin, hypot } = Math;
const V = THREE.Vector3;
const around = [[1,1],[0,2],[-1,1],[-1,-1],[0,-2],[1,-1]];
const sites = [
  [0,0], [-2,0], [2,0], [-4,0], [4,0],
  [-3,3], [-1,3], [1,3], [3,3],
  [-3,-3], [-1,-3], [1,-3], [3,-3],
];

// The contact points are shared by neighbouring walls. Move them radially,
// mostly near the centre. Keep the capillaries in the same interstices.
function lattice() {
  const vertices = new Map(), edges = new Map();
  function vertex(i, j) {
    const key = 20 * i + j;
    if (!vertices.has(key)) {
      const x = .461*i + .07*sin(3*i + 5*j + .3) + .06*cos(1.4*i + .65*j);
      const y = .307*j + .085*sin(2*i - j + .1) - .05*cos(4*i + .87*j);
      const r = hypot(x, y);
      const p = new V(x, y, 0);
      const q = p.clone().multiplyScalar(1 + (.43 - .064*r) / r);
      vertices.set(key, {key, p, q});
    }
    return vertices.get(key);
  }
  const outlines = sites.map(([i,j]) => {
    const rim = around.map(([di,dj]) => vertex(i+di, j+dj));
    rim.forEach((a,k) => {
      const b = rim[(k+1)%6];
      const key = a.key < b.key ? [a.key,b.key].join('/') : [b.key,a.key].join('/');
      if (edges.has(key)) edges.get(key).interior = true;
      else edges.set(key, {a,b,interior:false});
    });
    return rim;
  });
  return {outlines, edges};
}

// The nucleus follows the curved wall. Leave a shallow impression in the
// single droplet just beneath it, preserving a thin peripheral cytoplasmic rim.
function profile(rim, id, end) {
  const points = rim.map(v => end ? v.q : v.p);
  const centre = points.reduce((p, q) => p.add(q), new V()).multiplyScalar(1/6);
  centre.z = .045*sin(id*2.8);
  const depth = .465 + .047*cos(id*1.9) + (end ? (id===0 ? .34 : .066) : 0);
  const u0 = id===0 ? .84 : (id * 3.74) % 6;
  const v0 = id===0 ? .38 : .67*sin(id*2.6) - .06;
  const width = .315 * .49/depth;
  const height = .205 * .49/depth;
  function wall(u, v, radius) {
    // Quadratic rounding retains broad contact faces instead of packing spheres.
    const k = Math.floor(u), t = u - k;
    const p = points[(k+5)%6], q = points[(k+6)%6], r = points[(k+7)%6];
    const a = .5*(1-t)**2, b = .5*t*t;
    const x = q.x + (p.x-q.x)*a + (r.x-q.x)*b - centre.x;
    const y = q.y + (p.y-q.y)*a + (r.y-q.y)*b - centre.y;
    const ripple = 1 + .009*sin(4*u*PI/3 + id + 2*v)*cos(v);
    const scale = (1 - .027/hypot(x,y)) * cos(v) * radius * ripple;
    return new V(centre.x + scale*x, centre.y + scale*y,
      centre.z + depth*sin(v)*radius + .022*(x-y)*cos(v));
  }
  function droplet(u, v) {
    const du = Math.min(Math.abs(u-u0), 6-Math.abs(u-u0));
    const dent = Math.exp(-.43*((du/width)**2 + ((v-v0)/height)**2));
    return wall(u, v, 1 - (.026+.083*dent)/depth);
  }
  function nucleus(u, v) {
    return wall(u0 + width*cos(v)*cos(u), v0 + height*cos(v)*sin(u),
      1 - (.049-.035*sin(v))/depth);
  }
  return {wall, droplet, nucleus, centre};
}

// Batch the two endpoint meshes. All animation between them runs on the GPU.
function batch() {
  const start = [], end = [], marks = [], indices = [];
  function grid(m, n, pigment, strength, sample) {
    const base = start.length/3;
    for (let j=0; j<=n; j++) for (let i=0; i<m; i++) {
      const [p, q] = sample(i/m, j/n);
      start.push(p.x,p.y,p.z);
      end.push(q.x,q.y,q.z);
      marks.push(pigment, strength);
      if (j===n) continue;
      const a = base + j*m + i, b = base + j*m + (i+1)%m;
      indices.push(a,b,b+m, a,b+m,a+m);
    }
  }
  function finish() {
    const g = new THREE.BufferGeometry();
    g.setIndex(indices);
    g.setAttribute('pigment', new THREE.Float32BufferAttribute(marks,2));
    g.setAttribute('position', new THREE.Float32BufferAttribute(end,3));
    g.computeVertexNormals();
    g.setAttribute('expanded', g.attributes.position);
    g.setAttribute('expandedNormal', g.attributes.normal);
    g.deleteAttribute('normal');
    g.setAttribute('position', new THREE.Float32BufferAttribute(start,3));
    g.computeVertexNormals();
    g.boundingSphere = new THREE.Sphere(new V(), 3.5);
    return g;
  }
  return {grid, finish};
}

function vessels(edges, tissue) {
  const junctions = new Map();
  for (const {a,b} of edges.values()) {
    for (const [p,q] of [[a,b],[b,a]]) {
      if (!junctions.has(p)) junctions.set(p,[]);
      junctions.get(p).push(q);
    }
  }
  // Follow rounded contours on the exposed edges. Junctions of three
  // capillaries stay in the same interstices even as the walls expand.
  function node(v, key) {
    const others = junctions.get(v);
    const p = v[key].clone();
    if (others.length===2) p.multiplyScalar(.76)
      .addScaledVector(others[0][key],.12).addScaledVector(others[1][key],.12);
    p.z = others.length===2 ? .212 + .018*sin(v.key) : .155 + .045*sin(v.key);
    return p;
  }
  for (const {a,b,interior} of edges.values()) {
    const seed = a.key + b.key;
    const radius = interior ? .022 + .006*sin(seed) : .012;
    function path(key) {
      const p = node(a,key), q = node(b,key);
      const d = q.clone().sub(p).normalize();
      const side = new V(-d.y,d.x,0);
      const midpoint = a[key].clone().lerp(b[key],.5);
      midpoint.z = (p.z+q.z)*.5 + .12 + .05*cos(seed);
      return (t,angle,fibre) => {
        const bow = 4*t*(1-t);
        const size = fibre ? .005 : radius*(1+.13*sin(4*PI*t+seed));
        const offset = (interior ? .026 : .013)*bow*sin(t*PI*2+seed) + size*cos(angle);
        const c = p.clone().lerp(q,t).lerp(midpoint,bow*.32);
        c.addScaledVector(side,offset + (fibre ? .037*bow*sin(3*PI*t+seed) : 0));
        c.z += size*sin(angle) + (fibre ? .11 : .069)*bow;
        return c;
      };
    }
    const from = path('p'), to = path('q');
    tissue.grid(7,12,2,interior ? 1 : .65,(s,t) => [from(t,s*2*PI),to(t,s*2*PI)]);
    if (interior) tissue.grid(4,12,4,.8,(s,t) => [from(t,s*2*PI,true),to(t,s*2*PI,true)]);
  }
}

const vertexShader = /* glsl */ `
  uniform float phase;
  attribute vec3 expanded;
  attribute vec3 expandedNormal;
  attribute vec2 pigment;
  varying vec3 n;
  varying vec3 local;
  varying vec2 dye;
  void main(){
    n = normalMatrix * mix(normal, expandedNormal, phase);
    local = position;
    dye = pigment;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(mix(position, expanded, phase), 1.0);
  }
`;
const fragmentShader = /* glsl */ `
  uniform vec3 tint;
  uniform float glass;
  uniform bool mono;
  varying vec3 n;
  varying vec3 local;
  varying vec2 dye;
  void main(){
    vec3 N = normalize(n);
    float edge = 1.0 - clamp(N.z,0.,1.);
    float rim = edge*edge;
    float light = max(dot(N, vec3(-.42,.60,.68)),0.0);
    vec3 R = reflect(vec3(0.,0.,-1.),N);
    float stripe = clamp(dot(R, vec3(-.53,.63,.56)),0.,1.);
    float glint = pow(stripe,28.) * .7 + pow(stripe,128.);
    float speckle = fract(sin(dot(floor(local*212.),vec3(38.3,71.7,9.1)))*4277.3);
    float grain = 1.0 + (speckle-.5)*.12;
    vec3 color;
    float opacity = 1.;
    if(dye.x < .5) {
      // Lipid with a diffuse core, peripheral refraction and a fine grazing edge.
      float glow = pow(max(dot(N, vec3(.3,-.67,.67)),0.),5.);
      float haze = sin(17.*local.y+6.*sin(4.9*local.x)+6.*local.z)*.045;
      color = tint * (.03 + .44*light*light + .36*glow + haze*light + .65*rim);
      color += tint*tint*.24*light + vec3(.014,.018,.04)*light;
      color += (tint+.2)*(.43*glint + .32*pow(edge,6.));
    } else if(dye.x < 1.5) {
      color = mix(vec3(.074,.018,.17),vec3(.51,.24,.92),light*light);
      color += vec3(.24,.15,.49)*(glint + rim + .34*speckle);
    } else if(dye.x < 2.5) {
      color = vec3(.82,.126,.145) * (.25+.68*light) + .14*glint;
    } else if (dye.x < 3.5) {
      float wave = R.y+.22*sin(6.*local.x+4.*local.y);
      float reflection = smoothstep(.46,.57,wave) * (1.-smoothstep(.57,.65,wave));
      color = mix(tint,vec3(.94,1.,1.),.48 + .4*glint);
      opacity = glass * (.015 + .24*edge + .81*rim + .53*glint + reflection*.22*light);
    } else {
      color = vec3(.43,.37,.61)*(.4+.5*light);
    }
    color *= grain*dye.y;
    if (mono) color = vec3(dot(color,vec3(.2126,.7152,.0722)));
    gl_FragColor=vec4(color,opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function buildLobule() {
  const {outlines, edges} = lattice();
  const tissue = batch(), film = batch();
  let centre, startNucleus, endNucleus;
  outlines.forEach((rim,id) => {
    const a = profile(rim,id,false), b = profile(rim,id,true);
    const strength = id===0 ? 1.13 : .79+.14*sin(id*2.45);
    const surface = (part, radius) => (s,t) => {
      const u = s*(part==='nucleus' ? 2*PI : 6), v = (t-.5)*PI;
      return [a[part](u,v,radius), b[part](u,v,radius)];
    };
    film.grid(42,15,3,1,surface('wall',1));
    tissue.grid(48,20,0,strength,surface('droplet'));
    tissue.grid(18,10,1,1,surface('nucleus'));
    if (id===0) {
      centre = a.centre;
      startNucleus = a.nucleus(0,PI/2);
      endNucleus = b.nucleus(0,PI/2);
    }
  });
  vessels(edges,tissue);
  return {tissue:tissue.finish(),film:film.finish(),centre,startNucleus,endNucleus};
}

// Share static vertex buffers across both views. Only uniforms and target
// vectors differ, so scrubbing neither remeshes nor uploads new geometry.
let lobule;
export function makeCells(variant) {
  const group = new THREE.Group();
  lobule ??= buildLobule();
  const {tissue,film,centre,startNucleus,endNucleus} = lobule;
  const targets = {cell:centre.clone(), nucleus:new V()};
  const uniforms = {
    phase:{value:0}, glass:{value:.6}, mono:{value:false},
    tint:{value:new THREE.Color(0xffab34)},
  };
  for (const part of [tissue,film]) {
    const material = new THREE.ShaderMaterial({
      uniforms, vertexShader, fragmentShader,
      transparent:part===film, depthWrite:part===tissue
    });
    const mesh = new THREE.Mesh(part, material);
    mesh.name = part===film ? 'Adipocyte membranes' : 'Unilocular adipocytes and capillaries';
    group.add(mesh);
  }
  function update({growth=0,glass=.6,depot,mono=false}={}) {
    const phase = variant===1 ? THREE.MathUtils.clamp(growth,0,1) : 0;
    uniforms.phase.value = phase;
    uniforms.glass.value = THREE.MathUtils.clamp(glass,0,1);
    uniforms.mono.value = mono;
    uniforms.tint.value.setHex(depot==='subcutaneous' ? 0x23d8c1 : 0xffab34);
    targets.nucleus.lerpVectors(startNucleus,endNucleus,phase);
  }
  update({});
  return {group,targets,update};
}
