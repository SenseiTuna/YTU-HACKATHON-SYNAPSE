import * as T from 'three';
import { createPelvicContext } from './context.js';

/* Sagittal pelvic cutaway. Coordinates are illustrative, not measurements. */
export function createScene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 100);
  camera.position.set(0, 0, 12);
  camera.lookAt(0, 0, 0);
  scene.add(new T.HemisphereLight(0xd7fff5, 0x17233d, 2));
  const light = new T.DirectionalLight(0xffffff, 2.2);
  light.position.set(-3, 5, 8); scene.add(light);
  const root = new T.Group(); scene.add(root);
  const context = createPelvicContext(T, root);
  const fixed = new T.Group(), moving = new T.Group(); root.add(fixed, moving);
  let lastKey = '', materialKey = '', lastWidth=0, lastHeight=0;
  const palette = {
    bladder: 0x59e2bd, urine: 0xe2d19a, urethra: 0x8cf1d5,
    lumen: 0x071f2b, floor: 0xd3a4ed, pubis: 0xc8e2db,
    vagina: 0xb48fc7, rectum: 0x7189a0, outline: 0xbafbea,
    droplet: 0xffe0a7
  };
  let mats = {};
  function mat(c, opacity = 1, emissive = 0.05) {
    return new T.MeshStandardMaterial({color:c, transparent:opacity < 1, opacity, roughness:.32,
      metalness:.12, emissive:c, emissiveIntensity:emissive, side:T.DoubleSide, depthWrite:opacity >= .9});
  }
  function rebuildMaterials(colored, glass, selected) {
    Object.values(mats).forEach(m => m.dispose()); mats = {};
    const g = Math.max(.16, Math.min(.82, typeof glass === 'number' ? glass : .48));
    for (const [name, color] of Object.entries(palette)) {
      let c = color;
      if (!colored) c = ({bladder:0xb7c6c5,urine:0x889a9a,urethra:0xe4e9e5,lumen:0x17252a,floor:0xaab0b6,pubis:0xe3e9e4,vagina:0x859098,rectum:0x617078,outline:0xe1e8e5,droplet:0xffffff})[name];
      let opacity = name === 'bladder' ? g : name === 'urine' ? .86 : name === 'vagina' || name === 'rectum' ? .72 : 1;
      if (selected && selected !== 'all' && ['bladder','urethra','floor','pubis'].includes(name) && name !== selected) opacity *= .74;
      mats[name] = mat(c, opacity, name === selected ? .23 : .06);
      if (name === 'urine') mats[name].vertexColors = true;
    }
  }
  function solidShape(group, shape, material, depth, z, bevel = .035) {
    const geometry = new T.ExtrudeGeometry(shape, {depth, bevelEnabled:true, bevelThickness:bevel, bevelSize:bevel, bevelSegments:3, curveSegments:32, steps:1});
    const mesh = new T.Mesh(geometry, material); mesh.position.z = z; group.add(mesh); return mesh;
  }
  function tube(group, points, radius, material, z = .32) {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(p[0], p[1], p[2] === undefined ? z : p[2])));
    const mesh = new T.Mesh(new T.TubeGeometry(curve, 48, radius, 10, false), material);
    group.add(mesh); return mesh;
  }
  function outline(group, shape, material, radius, z) {
    const pts = shape.getPoints(80).map(p => [p.x, p.y, z]);
    pts.push(pts[0]); tube(group, pts, radius, material, z);
  }
  function clear(group) {
    while (group.children.length) { const o = group.children.pop(); o.parent = null; o.traverse(n => {if (n.geometry) n.geometry.dispose();}); }
  }
  function shapeFrom(commands) {
    const s = new T.Shape();
    for (const [op, ...a] of commands) s[op](...a);
    return s;
  }
  function makeFixed() {
    clear(fixed);
    // Pubic symphysis: a thick, fixed bony section anterior to the bladder.
    const bone = shapeFrom([['moveTo',-1.18,.48],['bezierCurveTo',-1.42,.39,-1.48,.08,-1.39,-.32],['bezierCurveTo',-1.33,-.60,-1.25,-.79,-1.10,-.84],['bezierCurveTo',-1.02,-.85,-.97,-.70,-1.01,-.51],['bezierCurveTo',-1.10,-.16,-1.02,.24,-1.05,.40],['bezierCurveTo',-1.06,.48,-1.11,.51,-1.18,.48]]);
    solidShape(fixed,bone,mats.pubis,.20,-.14,.055); outline(fixed,bone,mats.pubis,.018,.12);
    // Posterior vaginal canal and rectum remain separate from the urethra.
    const vag = shapeFrom([['moveTo',.31,.12],['bezierCurveTo',.48,.05,.57,-.18,.55,-.50],['bezierCurveTo',.54,-.86,.45,-1.18,.32,-1.52],['lineTo',.14,-1.48],['bezierCurveTo',.26,-1.12,.32,-.80,.32,-.49],['bezierCurveTo',.32,-.24,.23,-.03,.20,.08],['closePath']]);
    solidShape(fixed,vag,mats.vagina,.18,-.17,.04);
    tube(fixed,[[.28,.05],[.42,-.36],[.39,-.87],[.24,-1.45]],.021,mats.lumen,.10);
    const rect = shapeFrom([['moveTo',.91,.62],['bezierCurveTo',1.16,.52,1.28,.25,1.20,-.03],['bezierCurveTo',1.10,-.39,1.23,-.68,1.17,-1.02],['bezierCurveTo',1.15,-1.25,1.04,-1.42,.89,-1.53],['lineTo',.74,-1.43],['bezierCurveTo',.85,-1.27,.89,-1.10,.87,-.90],['bezierCurveTo',.82,-.56,.83,-.28,.90,.02],['bezierCurveTo',.96,.26,.82,.47,.91,.62]]);
    solidShape(fixed,rect,mats.rectum,.20,-.24,.06);
    tube(fixed,[[1.03,.38],[1.05,.03],[1.01,-.44],[1.03,-.89],[.88,-1.45]],.022,mats.lumen,.01);
  }
  // Sweep the section perimeter back into the rounded posterior half of the viscus.
  // The open face stays on the cut plane; radial rings define the bowl behind it.
  function bladderBowl(shape) {
    const edge=shape.getSpacedPoints(80).slice(0,-1);
    const positions=[], indices=[], rings=14;
    for(let j=0;j<=rings;j++) {
      const phi=j/rings*Math.PI*.499, radius=Math.cos(phi);
      for(const p of edge) positions.push(-.25+(p.x+.25)*radius,.40+(p.y-.40)*radius,.22-.87*Math.sin(phi));
    }
    for(let j=0;j<rings;j++) for(let k=0;k<edge.length;k++) {
      const a=j*edge.length+k, b=j*edge.length+(k+1)%edge.length;
      indices.push(a,b,a+edge.length,b,b+edge.length,a+edge.length);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    moving.add(new T.Mesh(geometry,mats.bladder));
  }
  function liquidSection(shape) {
    const edge=shape.getSpacedPoints(80).slice(0,-1), positions=[],colors=[],indices=[];
    for(let j=0;j<=8;j++) for(let k=0;k<edge.length;k++){
      const r=Math.max(.001,j/8), p=edge[k];
      const x=-.25+(p.x+.25)*r, y=.40+(p.y-.40)*r;
      positions.push(x,y,.19+.025*(1-r*r));
      const shine=Math.exp(-((x+.49)**2/.025+(y-.77)**2/.21));
      const v=.52+.30*(1-r*r)+.18*shine;
      colors.push(v,.93*v,.73*v);
      if(j<8){
        const a=j*edge.length+k,b=j*edge.length+(k+1)%edge.length;
        indices.push(a,a+edge.length,b,b,a+edge.length,b+edge.length);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
    moving.add(new T.Mesh(geo,mats.urine));
  }
  function makeMoving(load, diseased, t) {
    clear(moving);
    const sag = diseased ? .30 * load : 0;
    const shift = diseased ? .18 * load : 0;
    const nx = -.38 + shift, ny = -.56 - sag;
    // A soft wall with a distinct filled lumen. Bladder filling is identical in both examples.
    const bladder = shapeFrom([['moveTo',nx,ny],['bezierCurveTo',nx-.21,ny+.08,-.90,.00,-.92,.49],['bezierCurveTo',-.94,1.06,-.66,1.30,-.25,1.30],['bezierCurveTo',.19,1.31,.48,1.06,.46,.57],['bezierCurveTo',.45,.12,nx+.20,ny+.07,nx,ny],['closePath']]);
    bladderBowl(bladder);
    const fill = shapeFrom([['moveTo',nx,ny+.08],['bezierCurveTo',nx-.17,ny+.17,-.79,.05,-.79,.47],['bezierCurveTo',-.80,.89,-.56,1.16,-.25,1.16],['bezierCurveTo',.08,1.16,.34,.96,.33,.55],['bezierCurveTo',.32,.15,nx+.13,ny+.15,nx,ny+.08],['closePath']]);
    liquidSection(fill);
    outline(moving,bladder,mats.outline,.018,.23);
    // Compound suburethral hammock: anchored at pubis, descending with the outlet.
    const sy = -1.10 - sag * .62;
    const support = shapeFrom([['moveTo',-1.13,-.83],['bezierCurveTo',-.97,-.91,-.83,sy+.12,nx-.06,sy+.10],['bezierCurveTo',.13,sy+.08,.53,-1.15,.76,-1.19],['lineTo',.72,-1.34],['bezierCurveTo',.40,-1.32,.09,sy-.04,nx-.08,sy-.06],['bezierCurveTo',-.83,sy-.06,-1.04,-1.05,-1.17,-.96],['closePath']]);
    solidShape(moving,support,mats.floor,.25,-.02,.045); outline(moving,support,mats.floor,.015,.27);
    // Oblique fascicles reveal the hammock's curvature and its change in tension.
    for (let i=0;i<7;i++) {
      const x=-.91+i*.20;
      const q=(x+1.13)/1.85;
      const y=(-.92)*(1-q)+(-1.20)*q - (diseased ? .20*load*Math.sin(Math.PI*q) : .015*Math.sin(Math.PI*q));
      tube(moving,[[x-.035,y+.035],[x+.025,y-.075]],.008,mats.outline,.30);
    }
    const endX = -.55 + shift*.65, endY = -1.53 - sag*.42;
    const path = [[nx,ny+.05],[nx-.01,ny-.20],[endX+.04,endY+.25],[endX,endY]];
    tube(moving,path,.115,mats.urethra,.34);
    // Dark central lumen widens only in the failed closure; it remains continuous with the bladder.
    tube(moving,path,diseased ? .014 + .045 * load : .014,mats.lumen,.443);
    if (diseased && t >= .48 && t < .65) {
      // A narrow moving fluid column begins in the bladder and exits the meatus.
      tube(moving,[[nx,ny+.13], ...path.slice(1)],.025,mats.droplet,.527);
      for (let i=0;i<3;i++) {
        const phase = ((t-.48)*12 - i/3 + 3) % 1;
        const drop = new T.Mesh(new T.SphereGeometry(.035 + .009*phase, 16, 12), mats.droplet);
        drop.position.set(endX - .035*phase, endY - .08 - .49*phase, .48);
        drop.userData.externalDrop=true;drop.scale.set(.78,1.35,1); moving.add(drop);
      }
    }
  }
  function pulse(t) {
    // Flat rest, rising pressure, brief cough maximum, then recovery.
    if (t < .28 || t >= .72) return 0;
    if (t < .55) { const x=(t-.28)/.27; return x*x*(3-2*x); }
    const x=(t-.55)/.17; return 1-x*x*(3-2*x);
  }
  function draw(state = {}) {
    const t = Math.max(0, Math.min(1, Number(state.t) || 0));
    const mode = String(state.mode || '').toLowerCase();
    const diseased = ['case','disease','pathology','affected','hasta','incontinence'].includes(mode);
    const load = pulse(t);
    const colored = state.color !== false && state.color !== 'off' && state.color !== 'gray' && state.color !== 'grey';
    const selected = state.structure || '';
    const glass = typeof state.glass === 'number' ? state.glass : .48;
    const mk = [colored,selected,glass].join('|');
    if (mk !== materialKey) { clear(fixed); clear(moving); rebuildMaterials(colored,glass,selected); makeFixed(); materialKey=mk; lastKey=''; }
    const dripping=diseased && t>=.48 && t<.65;
    const key = [Math.round(load*700),dripping?Math.round(t*10000):0,diseased].join('|');
    if (key !== lastKey) { makeMoving(load,diseased,t); lastKey=key; }
    if (context) context.update({t,load,glass,color:colored});
    const w = canvas.clientWidth || canvas.width || 640, h = canvas.clientHeight || canvas.height || 640;
    if(w!==lastWidth || h!==lastHeight){
      renderer.setSize(w,h,false);
      lastWidth=w;
      lastHeight=h;
    }
    const aspect = w/h;
    const zoom = Math.max(.55,Math.min(3,Number(state.zoom) || 1));
    // Keep the whole anatomy at the same scale on narrow screens.
    const approach = .90 + .10 * Math.min(1, t / .20);
    const halfH = Math.max(2.25, 1.65 / aspect) / (zoom * approach);
    camera.position.y = -.18;
    camera.left=-halfH*aspect; camera.right=halfH*aspect; camera.top=halfH; camera.bottom=-halfH;
    const pan = state.pan;
    const panY = typeof pan === 'number' ? pan : (pan && Number(pan.y)) || 0;
    root.position.y = -panY * (2 * halfH / h);
    root.rotation.y = .10 + Math.max(-.8,Math.min(.8,Number(state.yaw) || 0));
    camera.updateProjectionMatrix(); renderer.render(scene,camera);
    canvas.dataset.visibleDrops = String(moving.children.filter(mesh=>mesh.userData.externalDrop).length);
    canvas.dataset.aperture = String(diseased ? .014 + .045 * load : .014);
    canvas.dataset.neckShift = String(diseased ? .30 * load : 0);
    const anchors = { bladder:[-.25,.55,.3], urethra:[-.46+(.18*load*(diseased?1:0)),-1.05,.5], floor:[-.30,-1.18-(diseased?.18*load:0),.3], pubis:[-1.2,-.15,.2] };
    const a = anchors[selected];
    if (!a) return null;
    root.updateMatrixWorld();
    const p = new T.Vector3(...a).applyMatrix4(root.matrixWorld).project(camera);
    return {x:(p.x+1)*w/2,y:(1-p.y)*h/2};
  }
  return { draw };
};
