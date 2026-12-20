import * as THREE from 'three';
// Skin profiles and surface landmarks adapted from Vitruvian src/anatomy/geometry.ts.
function smoothProfile(profile, y, column) {
  const upper = profile.findIndex((row) => row[0] >= y);
  if (upper < 0) return profile[profile.length - 1][column];
  if (upper === 0) return profile[0][column];
  const start = profile[upper - 1];
  const end = profile[upper];
  const before = profile[Math.max(0, upper - 2)];
  const after = profile[Math.min(profile.length - 1, upper + 1)];
  const distance = end[0] - start[0];
  const t = (y - start[0]) / distance;
  const t2 = t * t;
  const t3 = t2 * t;
  const startSlope = (end[column] - before[column]) / (end[0] - before[0]);
  const endSlope = (after[column] - start[column]) / (after[0] - start[0]);
  return (2 * t3 - 3 * t2 + 1) * start[column] + (t3 - 2 * t2 + t) * distance * startSlope + (-2 * t3 + 3 * t2) * end[column] + (t3 - t2) * distance * endSlope;
}
function loftPoint(profile, y, angle) {
  const side = Math.sin(angle);
  const depth = Math.cos(angle);
  const width = Math.max(3e-3, smoothProfile(profile, y, 1));
  const extent = Math.max(3e-3, smoothProfile(profile, y, depth >= 0 ? 2 : 3));
  return [
    smoothProfile(profile, y, 4) + width * side,
    y,
    smoothProfile(profile, y, 5) + extent * depth
  ];
}
function gaussian(value, center, spread) {
  return Math.exp(-((value - center) ** 2) / spread ** 2);
}
function fadeIn(value, low, high) {
  const progress = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return progress ** 2 * (3 - 2 * progress);
}
function faceDepth(x, y) {
  const cheek = 0.075 * gaussian(Math.abs(x), 0.29, 0.105) * gaussian(y, 2.65, 0.12);
  const eye = -0.107 * gaussian(Math.abs(x), 0.205, 0.105) * gaussian(y, 2.81, 0.088);
  const brow = 0.043 * gaussian(Math.abs(x), 0.21, 0.143) * gaussian(y, 2.91, 0.055);
  const nose = (0.12 * gaussian(y, 2.73, 0.17) + 0.11 * gaussian(y, 2.655, 0.05)) * gaussian(x, 0, 0.088 + 0.026 * gaussian(y, 2.655, 0.09));
  const muzzle = 0.046 * gaussian(x, 0, 0.19) * gaussian(y, 2.5, 0.12);
  const chin = 0.06 * gaussian(x, 0, 0.15) * gaussian(y, 2.32, 0.07);
  return cheek + eye + brow + nose + muzzle + chin;
}
const torsoProfile = [
  [-2.64, 0.865, 0.35, 0.39, 0, -0.025],
  [-2.5, 0.915, 0.43, 0.495, 0, -0.03],
  [-2.34, 0.918, 0.48, 0.5, 0, -0.035],
  [-2.2, 0.88, 0.49, 0.46, 0, -0.025],
  [-1.86, 0.78, 0.47, 0.38, 0, -0.035],
  [-1.58, 0.77, 0.48, 0.39, 0, -0.035],
  [-1.29, 0.8, 0.51, 0.43, 0, -0.025],
  [-0.98, 0.86, 0.53, 0.47, 0, -0.015],
  [-0.65, 0.95, 0.56, 0.51, 0, -0.015],
  [-0.3, 1.055, 0.6, 0.54, 0, -0.018],
  [0.08, 1.15, 0.635, 0.57, 0, -0.022],
  [0.45, 1.2, 0.66, 0.59, 0, -0.04],
  [0.78, 1.245, 0.68, 0.58, 0, -0.065],
  [1.02, 1.34, 0.65, 0.57, 0, -0.09],
  [1.25, 1.43, 0.56, 0.52, 0, -0.1],
  [1.43, 1.32, 0.46, 0.45, 0, -0.12],
  [1.58, 1.05, 0.35, 0.39, 0, -0.12],
  [1.73, 0.64, 0.27, 0.33, 0, -0.1],
  [1.89, 0.36, 0.25, 0.3, 0, -0.08],
  [2.1, 0.31, 0.24, 0.28, 0, -0.065],
  [2.28, 0.288, 0.185, 0.25, 0, -0.075],
  [2.42, 0.27, 0.154, 0.192, 0, -0.085],
  [2.53, 0.16, 0.098, 0.132, 0, -0.105],
  [2.61, 6e-3, 6e-3, 6e-3, 0, -0.105]
];
const headProfile = [
  [2.22, 0.067, 0.13, 0.11, 0, 0.1],
  [2.27, 0.17, 0.24, 0.23, 0, 0.075],
  [2.35, 0.25, 0.33, 0.29, 0, 0.035],
  [2.47, 0.35, 0.38, 0.34, 0, 0.015],
  [2.59, 0.416, 0.38, 0.39, 0, 0],
  [2.72, 0.437, 0.405, 0.43, 0, 0],
  [2.85, 0.456, 0.414, 0.452, 0, -3e-3],
  [2.98, 0.483, 0.407, 0.465, 0, -0.012],
  [3.12, 0.482, 0.39, 0.463, 0, -0.015],
  [3.26, 0.449, 0.357, 0.427, 0, -0.018],
  [3.39, 0.36, 0.292, 0.36, 0, -0.023],
  [3.49, 0.24, 0.188, 0.26, 0, -0.03],
  [3.55, 9e-3, 9e-3, 9e-3, 0, -0.03]
];
const armProfile = [
  [0.98, 0.127, 0.13, 0.13, 1.23, -0.1],
  [1.14, 0.295, 0.257, 0.282, 1.255, -0.095],
  [1.37, 0.369, 0.333, 0.357, 1.275, -0.104],
  [1.6, 0.348, 0.311, 0.334, 1.272, -0.109],
  [1.88, 0.301, 0.294, 0.303, 1.268, -0.111],
  [2.17, 0.278, 0.276, 0.277, 1.264, -0.107],
  [2.44, 0.236, 0.223, 0.239, 1.256, -0.109],
  [2.68, 0.214, 0.199, 0.228, 1.252, -0.113],
  [2.92, 0.236, 0.211, 0.234, 1.255, -0.106],
  [3.17, 0.253, 0.219, 0.23, 1.261, -0.101],
  [3.43, 0.225, 0.198, 0.206, 1.268, -0.093],
  [3.7, 0.189, 0.157, 0.169, 1.274, -0.087],
  [3.95, 0.15, 0.121, 0.126, 1.279, -0.082],
  [4.18, 0.129, 0.092, 0.107, 1.277, -0.075],
  [4.36, 0.163, 0.1, 0.103, 1.279, -0.064],
  [4.58, 0.201, 0.112, 0.102, 1.278, -0.053],
  [4.72, 0.191, 0.097, 0.09, 1.27, -0.051],
  [4.81, 0.126, 0.062, 0.058, 1.266, -0.052],
  [4.85, 6e-3, 6e-3, 6e-3, 1.268, -0.051]
];
const legProfile = [
  [-7.43, 0.119, 0.145, 0.134, 0.543, -0.075],
  [-7.24, 0.127, 0.146, 0.136, 0.541, -0.079],
  [-7.04, 0.121, 0.143, 0.132, 0.537, -0.086],
  [-6.84, 0.144, 0.154, 0.151, 0.531, -0.096],
  [-6.59, 0.173, 0.174, 0.183, 0.521, -0.106],
  [-6.36, 0.21, 0.191, 0.225, 0.512, -0.11],
  [-6.12, 0.254, 0.202, 0.272, 0.502, -0.116],
  [-5.89, 0.274, 0.217, 0.301, 0.49, -0.119],
  [-5.64, 0.26, 0.225, 0.277, 0.476, -0.102],
  [-5.43, 0.228, 0.219, 0.245, 0.46, -0.065],
  [-5.21, 0.214, 0.224, 0.237, 0.444, -0.014],
  [-5, 0.23, 0.238, 0.242, 0.438, 0.016],
  [-4.77, 0.254, 0.264, 0.241, 0.436, 7e-3],
  [-4.49, 0.29, 0.293, 0.272, 0.442, -0.015],
  [-4.19, 0.332, 0.316, 0.299, 0.45, -0.04],
  [-3.88, 0.371, 0.335, 0.331, 0.455, -0.062],
  [-3.55, 0.403, 0.345, 0.359, 0.466, -0.083],
  [-3.23, 0.423, 0.364, 0.395, 0.467, -0.095],
  [-2.93, 0.425, 0.388, 0.428, 0.466, -0.108],
  [-2.68, 0.431, 0.392, 0.432, 0.468, -0.12],
  [-2.48, 0.429, 0.369, 0.402, 0.467, -0.113],
  [-2.29, 0.355, 0.269, 0.297, 0.454, -0.098],
  [-2.1, 0.233, 0.17, 0.209, 0.434, -0.085],
  [-1.95, 0.011, 0.01, 0.01, 0.407, -0.073]
];
const footProfile = [
  [-0.391, 9e-3, 0.011, 0.01, 0.524, -7.479],
  [-0.337, 0.108, 0.137, 0.111, 0.528, -7.506],
  [-0.254, 0.159, 0.176, 0.129, 0.534, -7.502],
  [-0.14, 0.164, 0.263, 0.135, 0.544, -7.501],
  [-0.013, 0.16, 0.241, 0.13, 0.554, -7.501],
  [0.12, 0.169, 0.183, 0.116, 0.572, -7.504],
  [0.235, 0.194, 0.134, 0.104, 0.578, -7.512],
  [0.345, 0.218, 0.122, 0.107, 0.581, -7.519],
  [0.443, 0.197, 0.1, 0.092, 0.576, -7.527],
  [0.513, 0.123, 0.065, 0.074, 0.542, -7.536],
  [0.553, 9e-3, 8e-3, 8e-3, 0.492, -7.545]
];
const torsoPoint = (y, angle) => {
  const point = loftPoint(torsoProfile, y, angle);
  const front = Math.max(0, Math.cos(angle));
  const back = Math.max(0, -Math.cos(angle));
  const chest = 0.19 * gaussian(Math.abs(point[0]), 0.53, 0.39) * gaussian(y, 0.79, 0.57);
  const stomach = 0.1 * gaussian(Math.abs(point[0]), 0.25, 0.6) * gaussian(y, -1.55, 0.65);
  const spine = 0.069 * gaussian(point[0], 0, 0.24) * gaussian(y, 0.15, 1.73);
  const shoulderBlade = -0.065 * gaussian(Math.abs(point[0]), 0.67, 0.37) * gaussian(y, 0.79, 0.57);
  point[2] += (chest + stomach) * front ** 1.2 + (spine + shoulderBlade) * back;
  point[1] -= 0.1 * gaussian(y, 0.66, 0.38) * Math.abs(Math.sin(angle));
  point[1] -= 0.1 * gaussian(y, -2.64, 0.23) * Math.abs(Math.cos(angle));
  return point;
};
const headPoint = (y, angle) => {
  const point = loftPoint(headProfile, y, angle);
  point[2] += faceDepth(point[0], y) * Math.max(0, Math.cos(angle)) ** 0.95;
  point[0] *= 1.045;
  point[1] = 2.22 + (point[1] - 2.22) * 1.06;
  return point;
};
function armPoint(side) {
  return (length, angle) => {
    const point = loftPoint(armProfile, length, -angle * side);
    const front = Math.max(0, Math.cos(angle));
    const biceps = 0.041 * gaussian(length, 1.96, 0.37);
    const elbow = -0.033 * gaussian(length, 2.67, 0.15);
    const palm = 0.018 * gaussian(length, 4.57, 0.18) * Math.sin(angle * side * 2);
    return [length * side, point[0], point[2] + (biceps + elbow + palm) * front];
  };
}
function legPoint(side) {
  return (y, angle) => {
    const point = loftPoint(legProfile, y, angle * side);
    const front = Math.max(0, Math.cos(angle));
    const back = Math.max(0, -Math.cos(angle));
    const inner = -Math.sin(angle * side);
    const patella = 0.052 * gaussian(y, -5.07, 0.17) * gaussian(inner, 0.01, 0.43);
    const quadriceps = 0.043 * gaussian(y, -4.27, 0.58) * gaussian(inner, 0.33, 0.53);
    const tibialCrest = 0.035 * gaussian(y, -6.26, 0.74) * gaussian(inner, 0.03, 0.24);
    const calf = 0.045 * gaussian(y, -5.9, 0.44) * gaussian(inner, 0.29, 0.46);
    const glute = 0.058 * gaussian(y, -2.57, 0.36) * gaussian(inner, 0.02, 0.73);
    return [point[0] * side, y, point[2] + (patella + quadriceps + tibialCrest) * front - (calf + glute) * back];
  };
}
function footPoint(side) {
  return (length, angle) => {
    const point = loftPoint(footProfile, length, -angle * side);
    return [point[0] * side, point[2], length];
  };
}
const fingers = [
  { base: [4.34, 1.365, -0.012], tip: [4.77, 1.583, 0.011], width: 0.09, depth: 0.07 },
  { base: [4.66, 1.401, -0.047], tip: [5.354, 1.464, -0.028], width: 0.056, depth: 0.057 },
  { base: [4.736, 1.286, -0.047], tip: [5.514, 1.276, -0.026], width: 0.06, depth: 0.057 },
  { base: [4.701, 1.168, -0.051], tip: [5.383, 1.12, -0.035], width: 0.057, depth: 0.054 },
  { base: [4.62, 1.082, -0.054], tip: [5.148, 0.993, -0.046], width: 0.049, depth: 0.047 }
];
const toes = [
  { base: [0.439, -7.535, 0.353], tip: [0.387, -7.565, 0.791], width: 0.075, depth: 0.07 },
  { base: [0.534, -7.542, 0.428], tip: [0.529, -7.567, 0.764], width: 0.05, depth: 0.054 },
  { base: [0.622, -7.543, 0.417], tip: [0.631, -7.57, 0.695], width: 0.046, depth: 0.049 },
  { base: [0.702, -7.547, 0.389], tip: [0.723, -7.573, 0.618], width: 0.039, depth: 0.045 },
  { base: [0.764, -7.55, 0.325], tip: [0.802, -7.575, 0.516], width: 0.038, depth: 0.042 }
];
function digitPoint(side, { base, tip, width, depth }, upper) {
  const direction = new Vector3(...tip).sub(new Vector3(...base));
  const lateral = direction.clone().cross(new Vector3(...upper)).normalize();
  const dorsal = lateral.clone().cross(direction).normalize();
  return (t, angle) => {
    const joints = 0.105 * gaussian(t, 0.34, 0.1) + 0.076 * gaussian(t, 0.64, 0.085);
    const tipCurve = t <= 0.84 ? 1 : Math.sqrt(Math.max(2e-3, 1 - ((t - 0.84) / 0.16) ** 2));
    const radius = (1 - 0.35 * t + joints) * tipCurve;
    const transverse = width * Math.sin(angle * side) * radius;
    const elevation = depth * Math.cos(angle) * radius;
    return [
      side * (base[0] + direction.x * t + lateral.x * transverse + dorsal.x * elevation),
      base[1] + direction.y * t + lateral.y * transverse + dorsal.y * elevation,
      base[2] + direction.z * t + lateral.z * transverse + dorsal.z * elevation
    ];
  };
}

const {Vector3}=THREE;
const tau=2*Math.PI,mix=THREE.MathUtils.lerp,clamp=THREE.MathUtils.clamp;
const ease=(x,a,b)=>THREE.MathUtils.smoothstep(x,a,b);
const V=p=>new Vector3(...p);
const palette={skin:'#74929a',bone:'#b1b7a9',endplate:'#d1cebb',disc:'#7898aa',
  lamella:'#acc3c4',facet:'#adc8bd',nerve:'#d6be84',muscle:'#889baa',fiber:'#c1b7b7',
  pelvis:'#a6b2aa',tendon:'#abbdb5',report:'#c8c9e8',femur:'#acb5a7'};
function material(color,opt={}){
  return new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:.74,metalness:.025,...opt});
}
function group(parent,name){const g=new THREE.Group();g.name=name;parent.add(g);return g;}
function mesh(parent,g,m){const o=new THREE.Mesh(g,m);parent.add(o);return o;}
const roundedEnd=new THREE.SphereGeometry(1,12,8);
function tube(parent,pts,r,m,segments=25){
  const result=mesh(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)),segments,r,9,false),m);
  if(m.userData.seal && V(pts[0]).distanceToSquared(V(pts.at(-1)))>.00001){
    for(const p of [pts[0],pts.at(-1)])oval(parent,roundedEnd,m,p,[r,r,r]);
  }
  return result;
}
function oval(parent,unit,m,p,scale){
  const s=mesh(parent,unit,m);s.position.set(...p);s.scale.set(...scale);return s;
}
function surface(nx,ny,fn){
  const a=[],idx=[];
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    a.push(...fn(i/nx,j/ny));if(i<nx&&j<ny){const k=j*(nx+1)+i,b=k+nx+1;idx.push(k,k+1,b,k+1,b+1,b);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));
  g.setIndex(idx);g.computeVertexNormals();return g;
}
const inBody=([lateral,y,anterior])=>[-anterior*.60,(y+2.4)*.60,lateral*.60];
const levelCenters=Array.from({length:5},(_,i)=>[.028-.075*Math.sin(Math.PI*(i+.1)/4.6),.305+i*.153,0]);
const zero={c:1,s:0,x:0,y:0,a:0};
function frameAt(parent,x,y,angle){
  const a=parent.a+angle,c=Math.cos(a),s=Math.sin(a);
  return {a,c,s,x:parent.c*x-parent.s*y+parent.x-(c*x-s*y),y:parent.s*x+parent.c*y+parent.y-(s*x+c*y)};
}
function framesFor(hip,spine){
  const pelvis=frameAt(zero,0,0,hip),list=[pelvis];
  for(let i=0;i<5;i++){
    const [x,y]=levelCenters[i];list.push(frameAt(list[i],x,y-.072,spine*[.195,.219,.22,.20,.166][i]));
  }
  return list;
}
function pose(o,f,rest=[0,0,0]){
  const [x,y,z]=rest;o.position.set(f.c*x-f.s*y+f.x,f.s*x+f.c*y+f.y,z);o.rotation.z=f.a;
}
function skinGeometry(o){
  const p=o.geometry.attributes.position,n=o.geometry.attributes.normal;
  const rest=p.array.slice(),normal=n.array.slice(),weights=[];
  for(let i=0;i<p.count;i++){
    const y=rest[3*i+1];
    if(y<.16){weights.push([-1,0,ease(y,-.19,.16)]);continue;}
    const h=clamp((y-.153)/.153,0,5);const a=Math.floor(h),b=Math.min(5,a+1);
    weights.push([a,b,ease(h-a,0,1)]);
  }
  o.frustumCulled=false;
  return frames=>{
    for(let i=0;i<p.count;i++){
      const j=i*3,[a,b,w]=weights[i],f=a<0?zero:frames[a],g=frames[b];
      const c=mix(f.c,g.c,w),s=mix(f.s,g.s,w),x=rest[j],y=rest[j+1];
      p.setXYZ(i,c*x-s*y+mix(f.x,g.x,w),s*x+c*y+mix(f.y,g.y,w),rest[j+2]);
      n.setXYZ(i,c*normal[j]-s*normal[j+1],s*normal[j]+c*normal[j+1],normal[j+2]);
    }
    p.needsUpdate=true;n.needsUpdate=true;
  };
}
function makePerson(parent,m){
  const g=group(parent,'Standing person'),skin=group(g,'Body surface'),deform=[],rigid=[],arms=[];
  function shell(point,a,b,rows,cols,parent=skin,adjust=inBody){
    return mesh(parent,surface(cols,rows,(u,v)=>adjust(point(mix(a,b,v),tau*u))),m.skin);
  }
  deform.push(skinGeometry(shell(torsoPoint,-2.64,2.61,45,48)));
  const head=group(skin,'Head');shell(headPoint,2.22,3.55,27,44,head);rigid.push(head);
  for(const side of [-1,1]){
    const arm=group(skin,'Arm');arms.push(arm);
    const hang=xyz=>{
      const dx=xyz[0]-side*1.24,dy=xyz[1]-1.27,r=-side*1.41;
      return inBody([side*1.24+Math.cos(r)*dx-Math.sin(r)*dy,1.27+Math.sin(r)*dx+Math.cos(r)*dy,xyz[2]+.14]);
    };
    shell(armPoint(side),.98,4.85,30,24,arm,hang);
    fingers.forEach(d=>shell(digitPoint(side,d,[0,0,1]),0,1,7,7,arm,hang));
    shell(legPoint(side),-7.43,-1.95,39,26);
    shell(footPoint(side),-.391,.553,19,22);
    toes.forEach(d=>shell(digitPoint(side,d,[0,1,0]),0,1,7,7));
  }
  const report=group(g,'Reported area on posterior lumbar skin'),hatch=[];
  // Open, separated strokes are a surface annotation; the tissue underneath
  // and the entire magnified dissection are matched between both examples.
  function ink(y,a){
    const p=torsoPoint(y,a);p[0]+=.012*Math.sin(a);p[2]+=.012*Math.cos(a);return inBody(p);
  }
  for(let row=0;row<6;row++){
    const cy=-1.96+row*.165,extent=1.38-.22*Math.abs((row-2.5)/2.5);
    for(let k=0;k<7;k++){
      const start=Math.PI-extent+2*extent*(k+.05)/7,end=Math.PI-extent+2*extent*(k+.70)/7;
      const p=Array.from({length:7},(_,j)=>{
        const a=mix(start,end,j/6);return ink(cy+.044*Math.cos(a*2.7+row*.23),a);
      });
      const stroke=tube(report,p,.0125,m.report,8);stroke.renderOrder=5;hatch.push(skinGeometry(stroke));
    }
  }
  return {g,report,update(frames){
    deform.forEach(fn=>fn(frames));if(report.visible)hatch.forEach(fn=>fn(frames));
    rigid.forEach(o=>pose(o,frames[5]));
    const shoulder=inBody([0,1.27,0]);
    const hang=frameAt(frames[5],shoulder[0],shoulder[1],-frames[5].a*.78);
    arms.forEach(o=>pose(o,hang));
  }};
}
function bodyPoint(a,r,h){
  const c=Math.cos(a),s=Math.sin(a);
  return [(c*.125-.014*Math.max(0,c)**5)*r,h,s*.164*(1+.030*Math.cos(2*a))*r];
}
// A disc spans two moving endplates. Its lower rim follows the vertebra below
// (the sacral base for L5), while the upper rim stays in this level's frame.
function bindDisc(disc,i,scale,h){
  const [x,y]=levelCenters[i];
  const [belowX,belowY]=i ? levelCenters[i-1] : [.041,.232];
  const lowerTop=belowY+(i ? (.105-(i-1)*.002)/2-.0005 : 0);
  const pivotY=-.072;
  const upperY=-h+.0005-disc.position.y;
  const lowerY=lowerTop-y-pivotY;
  const meshes=disc.children.map(({geometry})=>{
    const pos=geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    return {geometry,pos,rest:pos.array.slice()};
  });
  return frames=>{
    const angle=frames[i].a-frames[i+1].a,c=Math.cos(angle),s=Math.sin(angle);
    for(const {geometry,pos,rest} of meshes){
      for(let k=0;k<pos.count;k++){
        const px=rest[3*k],pz=rest[3*k+2],v=rest[3*k+1]/.042+.5;
        const lowerX=belowX-x+px*(i ? (scale+.029)/scale : .084/(px<0?.125:.111));
        const lowerZ=pz*(i ? (scale+.029)/scale : .168/.159);
        pos.setXYZ(k,mix(c*lowerX-s*lowerY,px,v),
          mix(s*lowerX+c*lowerY+pivotY-disc.position.y,upperY,v),mix(lowerZ,pz,v));
      }
      pos.needsUpdate=true;
      geometry.computeVertexNormals();
    }
  };
}
function level(parent,m,unit,i,anchors,discs){
  const g=group(parent,'L'+(5-i)),scale=1-i*.029;
  const h=(.105-i*.002)/2;
  mesh(g,surface(57,13,(u,v)=>bodyPoint(tau*u,scale*(1-.047*Math.sin(v*Math.PI)**2),mix(-h,h,v))),m.bone);
  for(const sign of [-1,1])mesh(g,surface(56,6,(u,v)=>bodyPoint(tau*u,scale*Math.max(.0001,v),sign*(h-.003*(1-v)))),m.endplate);
  const disk=group(g,'Intact intervertebral disc');disk.position.y=-.076;
  mesh(disk,surface(57,10,(u,v)=>bodyPoint(tau*u,scale*(.985+.025*Math.sin(v*Math.PI)),mix(-.021,.021,v))),m.disc);
  for(const y of [-.014,0,.014]){
    tube(disk,Array.from({length:56},(_,k)=>bodyPoint(tau*k/55,scale*1.003,y)),.0018,m.lamella,54);
  }
  discs.push(bindDisc(disk,i,scale,h));
  for(const side of [-1,1]){
    const p=(x,y,z)=>[x,y,side*z];
    tube(g,[p(.061,.012,.105),p(.12,.016,.108),p(.166,.017,.102),p(.191,.002,.100)],.030,m.bone,18);
    tube(g,[p(.185,.005,.102),p(.207,-.004,.079),p(.241,-.010,.045),p(.251,-.014,0)],.021,m.bone,14);
    tube(g,[p(.162,.014,.109),p(.169,.015,.155),p(.154,.015,.199),p(.148,.008,.247)],.016,m.bone,14);
    const f=oval(g,unit,m.bone,p(.188,.037,.108),[.033,.047,.031]);f.rotation.z=-.26;
    const lower=oval(g,unit,m.bone,p(.177,-.049,.115),[.032,.039,.027]);lower.rotation.z=-.36;
    oval(g,unit,m.facet,p(.185,-.068,.113),[.027,.006,.025]);
    // Nerve exits below the pedicle, behind the disc. Its centre stays away
    // from both the annulus and the facet through the illustrated flexion.
    const nerve=[p(.141,-.034,.032),p(.148,-.055,.066),p(.155,-.065,.108),
      p(.153,-.076,.148),p(.149,-.089,.185),p(.135,-.101,.238)];
    tube(g,nerve,.0095,m.nerve,22);
    oval(g,unit,m.nerve,p(.152,-.080,.161),[.012,.013,.023]);
  }
  tube(g,[[.24,-.009,0],[.270,-.011,0],[.293,-.025,0],[.312,-.030,0]],.021,m.bone,14);
  if(i===1){
    anchors.set('vertebra',{node:g,p:[-.067,.014,.121]});
    anchors.set('disc',{node:disk,p:[.041,0,.149]});
    anchors.set('facet',{node:g,p:[.185,-.067,.125]});
    anchors.set('root',{node:g,p:[.152,-.076,.153]});
  }
  return g;
}

function makePelvis(parent,m,unit,anchors){
  const ring=group(parent,'Pelvic ring and sacrum');
  const g=group(ring,'Hip bones');
  const crest=[[.23,.12],[.266,.29],[.20,.40],[.067,.444],[-.080,.432],[-.209,.36],
    [-.262,.294],[-.21,.24],[-.214,.177],[-.162,.145],[-.136,.074],[-.10,.022],
    [-.04,-.023],[.045,.013],[.078,.10],[.154,.174]];
  const curve=new THREE.CatmullRomCurve3(crest.map(([x,y])=>new Vector3(x,y,0)),true);
  for(const s of [-1,1]){
    function petal(u,v,side){
      const a=curve.getPointAt(u),x=mix(-.015,a.x,v),y=mix(.196,a.y,v);
      const z=.237+.129*ease(y,.023,.42)-.126*ease(x,.015,.27)+.025*v*v;
      return [x,y,s*(z+side*(.013+.015*(1-v*v)))];
    }
    for(const side of [-1,1])mesh(g,surface(69,16,(u,v)=>petal(u,v,side)),m.pelvis);
    mesh(g,surface(69,5,(u,v)=>petal(u,1,mix(-1,1,v))),m.endplate);
    const P=(x,y,z)=>[x,y,s*z];
    const socket=group(g,'Acetabulum');
    socket.position.set(-.035,.006,s*.260);
    mesh(socket,surface(44,13,(u,v)=>{
      const a=tau*u,r=.098*v;
      return [r*Math.cos(a),r*Math.sin(a),s*(-.030+.063*v*v)];
    }),m.facet);
    const rim=Array.from({length:43},(_,i)=>{const a=tau*i/42;return [.102*Math.cos(a),.102*Math.sin(a),s*.034];});
    tube(socket,rim,.014,m.pelvis,42);
    tube(g,[P(-.02,.064,.27),P(-.085,.114,.26),P(-.19,.057,.17),P(-.25,-.030,.07),P(-.255,-.066,.020)],.034,m.pelvis,26);
    tube(g,[P(-.255,-.063,.020),P(-.214,-.128,.080),P(-.125,-.195,.17),P(.00,-.226,.228),P(.096,-.194,.246)],.030,m.pelvis,22);
    tube(g,[P(.102,-.186,.24),P(.110,-.121,.249),P(.07,-.063,.263),P(.00,.011,.27)],.048,m.pelvis,21);
    oval(g,unit,m.pelvis,P(.108,-.182,.237),[.051,.046,.044]);
  }
  mesh(ring,surface(52,28,(u,v)=>{
    const a=tau*u,rx=mix(.048,.089,v),rz=mix(.042,.20,v);
    return [mix(.224,.041,v)+rx*Math.cos(a),mix(-.163,.231,v),rz*Math.sin(a)];
  }),m.bone);
  for(let i=0;i<4;i++)for(const s of [-1,1]){
    const v=.26+.165*i;
    oval(ring,unit,m.foramen,[mix(.224,.041,v)+.060,mix(-.163,.231,v),s*(.036+.015*i)],[.009,.012,.012]);
  }
  oval(ring,unit,m.endplate,[.041,.229,0],[.087,.011,.177]);
  anchors.set('pelvis',{node:g,p:[-.088,.389,.365]});
  return ring;
}
function makeMuscle(root,m,anchors){
  const g=group(root,'Multifidus, paired overlapping fascicles'),deform=[];
  for(const side of [-1,1])for(let k=0;k<5;k++){
    const startY=.049+.112*k,endY=.47+.112*k;
    const path=new THREE.CatmullRomCurve3([
      new Vector3(.210-.016*k,startY,side*(.152-.009*k)),
      new Vector3(.219-.012*k,startY+.13,side*.119),
      new Vector3(.253-.008*k,endY-.10,side*.069),
      new Vector3(.269+.003*k,endY,side*.020),
    ]);
    const frames=path.computeFrenetFrames(27,false);
    function point(t,a){
      const c=path.getPointAt(t),ri=Math.min(27,Math.round(t*27)),r=.040*(.14+.87*Math.sin(Math.PI*t)**.82);
      c.addScaledVector(frames.normals[ri],r*Math.cos(a));c.addScaledVector(frames.binormals[ri],r*.74*Math.sin(a));
      return c.toArray();
    }
    deform.push(skinGeometry(mesh(g,surface(27,15,(u,v)=>point(u,tau*v)),m.muscle)));
    const pts=Array.from({length:23},(_,i)=>point(i/22,side>0?1.20:3.08));
    deform.push(skinGeometry(tube(g,pts,.0029,m.fiber,22)));
  }
  anchors.set('muscle',{node:g,p:[.244,.54,.108],flex:true});
  return {g,deform};
}
function makeSkeleton(parent,m,unit){
  const a=new Map(),g=group(parent,'Lumbar dissection');
  const discs=[];
  const pelvis=makePelvis(g,m,unit,a),levels=levelCenters.map((v,i)=>level(g,m,unit,i,a,discs));
  const muscle=makeMuscle(g,m,a);
  return {g,pelvis,levels,discs,muscle,anchors:a};
}
function requiredMotion(t,healthy){
  const up=ease(t,healthy?.197:.228,healthy?.468:.509),down=1-ease(t,healthy?.619:.638,healthy?.835:.86);
  const f=up*down;
  return {hip:f*(healthy?.56:.215),lumbar:f*(healthy?.435:.157)};
}
export function createScene(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.50));
  renderer.setClearColor(0x08151c,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-3,3,3,-3,.1,50);camera.position.z=12;
  const sky=new THREE.HemisphereLight('#dff3f5','#676075',1.6);scene.add(sky);
  const key=new THREE.DirectionalLight('#f4f4ff',2.03);key.position.set(-3,5,5);scene.add(key);
  const back=new THREE.DirectionalLight('#a4cfc4',.87);back.position.set(3,3,-3);scene.add(back);
  const m=Object.fromEntries(Object.entries(palette).map(([k,c])=>[k,material(c)]));
  m.foramen=material('#75877e');m.skin.transparent=true;m.skin.depthWrite=false;m.skin.side=THREE.FrontSide;
  m.report.transparent=true;m.report.opacity=.98;m.report.depthWrite=false;
  m.report.emissive.set('#8d91ac');m.report.emissiveIntensity=.39;
  for(const k of ['bone','pelvis','nerve'])m[k].userData.seal=true;
  m.muscle.transparent=true;m.fiber.transparent=true;
  const unit=new THREE.SphereGeometry(1,19,12),world=group(scene,'Matched whole-body and lumbar views');
  const person=makePerson(world,m);person.g.scale.setScalar(.84);person.g.position.set(-.76,-.012,0);
  const enlarged=group(world,'Magnified lumbar spine and pelvis');enlarged.position.set(1.35,-1.13,.01);enlarged.scale.setScalar(2.70);
  const model=makeSkeleton(enlarged,m,unit);
  const hipBones=model.pelvis.getObjectByName('Hip bones');
  // Both anatomical scales draw the same posed bones and the same deformed
  // muscle geometry. Only the exterior skin is marked in the guarded example.
  const companion=model.g.clone(true);person.g.add(companion);
  const copyPelvis=companion.children[0],copyLevels=companion.children.slice(1,6);
  copyPelvis.scale.x=.80;copyLevels.forEach(o=>o.scale.x=.66);companion.children[6].visible=false;
  const colors=new Map(Object.values(m).map(v=>[v,[v.color.clone(),v.emissive.clone()]]));
  let width=1,height=1,mono=null,motionKey='',frames=framesFor(0,0);
  let state={t:0,healthy:false,mono:false,opacity:.55,zoom:1,pan:0,yaw:0,focus:'auto'};
  function paletteMode(on){
    if(mono===on)return;
    const shade=c=>c.r*.2126+c.g*.7152+c.b*.0722;
    colors.forEach(([c,e],o)=>{
      if(on){o.color.setScalar(shade(c));o.emissive.setScalar(shade(e));}
      else{o.color.copy(c);o.emissive.copy(e);}
    });
    sky.color.set(on?'#efefef':'#dff3f5');sky.groundColor.set(on?'#686868':'#676075');
    key.color.set(on?'#fafafa':'#f4f4ff');back.color.set(on?'#c1c1c1':'#a4cfc4');mono=on;
  }
  function update(next={}){
    state={...state,...next};const t=clamp(Number(state.t)||0,0,1),healthy=Boolean(state.healthy);
    const ang=requiredMotion(t,healthy),mode=state.focus||'auto';
    paletteMode(Boolean(state.mono));
    person.report.visible=!healthy;
    const frameKey=ang.hip.toFixed(6)+'/'+ang.lumbar.toFixed(6)+'/'+healthy;
    if(motionKey!==frameKey){
      frames=framesFor(ang.hip,ang.lumbar);person.update(frames);
      pose(model.pelvis,frames[0]);pose(copyPelvis,frames[0],[-.025,0,0]);
      for(let i=0;i<5;i++){pose(model.levels[i],frames[i+1],levelCenters[i]);const [x,y]=levelCenters[i];pose(copyLevels[i],frames[i+1],[x*.75-.028,y,0]);}
      model.discs.forEach(fn=>fn(frames));
      model.muscle.deform.forEach(fn=>fn(frames));motionKey=frameKey;
    }
    const shell=clamp(state.opacity,0,1);m.skin.opacity=.40+.60*shell;companion.visible=shell<.46;
    hipBones.visible=!['root','facet','disc'].includes(mode);
    m.muscle.opacity=mode==='root'||mode==='facet'?.12:mode==='disc'||mode==='vertebra'?.36:.90;
    m.fiber.opacity=m.muscle.opacity;
    const yaw=(mode==='root'?.13:-.56)+(Number(state.yaw)||0);
    person.g.rotation.y=yaw;enlarged.rotation.y=yaw;
    const approach=ease(t,0,.19),aspect=width/height;
    let cx=-.24,cy=.28,w=mix(6.24,5.99,approach),h=mix(6.70,6.30,approach);
    person.g.visible=mode==='auto'||mode==='surface';enlarged.visible=mode!=='surface';
    if(mode==='surface'){
      cx=-.76;cy=.40;w=2.37;h=2.63;
    }else if(mode!=='auto'){
      const h1=requiredMotion(t,true),h2=requiredMotion(t,false);
      const mid=framesFor((h1.hip+h2.hip)/2,(h1.lumbar+h2.lumbar)/2);
      const centers={vertebra:[.01,.54],disc:[-.01,.39],facet:[.17,.47],root:[.14,.47],muscle:[.25,.52],pelvis:[.00,.06]};
      const [x,y]=centers[mode]||centers.vertebra,level=mode==='pelvis'?0:mode==='disc'?2:3,f=mid[level];
      const X=f.c*x-f.s*y+f.x,Y=f.s*x+f.c*y+f.y;
      cx=enlarged.position.x+enlarged.scale.x*(X*Math.cos(yaw)+.095*Math.sin(yaw));
      cy=enlarged.position.y+enlarged.scale.y*Y;
      [w,h]=mode==='root'?[1.41,1.32]:mode==='facet'||mode==='disc'?[1.65,1.52]:mode==='pelvis'?[2.57,2.33]:[2.06,2.44];
    }
    const semi=Math.max(h*.5,w*.5/aspect)/clamp(state.zoom||1,.4,5);
    camera.left=-semi*aspect;camera.right=semi*aspect;camera.top=semi;camera.bottom=-semi;
    camera.position.set(cx,cy+(Number(state.pan)||0),12);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    scene.updateMatrixWorld(true);renderer.render(scene,camera);
  }
  function project(id){
    let p,node;
    if(id==='surface'){
      if(state.healthy||!person.g.visible)return null;
      const orig=inBody(torsoPoint(-1.53,2.57));const f=frames[2];
      p=new Vector3(f.c*orig[0]-f.s*orig[1]+f.x,f.s*orig[0]+f.c*orig[1]+f.y,orig[2]);
      node=person.g;
    }else{
      const a=model.anchors.get(id);if(!a||!enlarged.visible)return null;
      if(id==='pelvis'&&!hipBones.visible)return null;
      p=V(a.p);node=a.node;
      if(a.flex){const f=frames[3],x=p.x,y=p.y;p.x=f.c*x-f.s*y+f.x;p.y=f.s*x+f.c*y+f.y;}
    }
    node.localToWorld(p).project(camera);if(Math.abs(p.x)>1||Math.abs(p.y)>1)return null;
    return {id,x:(p.x+1)*.5,y:(1-p.y)*.5};
  }
  function resize(){
    const r=canvas.getBoundingClientRect();width=Math.max(1,Math.round(r.width));height=Math.max(1,Math.round(r.height));
    renderer.setSize(width,height,false);update();
  }
  function dispose(){
    const geos=new Set(),mats=new Set();scene.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material);});
    geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());renderer.dispose();
  }
  resize();return {update,resize,dispose,project,anchors:()=>['vertebra','disc','facet','muscle','pelvis','root','surface'].map(project).filter(Boolean)};
}
