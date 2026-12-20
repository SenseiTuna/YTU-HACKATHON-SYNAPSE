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
  scene.add(new THREE.HemisphereLight(0xffeee4, 0x111b30, 2));
  const light = new THREE.DirectionalLight(0xfff2eb, 2.3);
  light.position.set(-4, 7, 9);
  scene.add(light);
  const fill = new THREE.DirectionalLight(0xa597c5, 1.2);
  fill.position.set(5, -3, 5);
  scene.add(fill);
  const root = new THREE.Group();
  scene.add(root);
  const materials = [];
  function mat(c, o = {}) {
    const m = new THREE.MeshStandardMaterial({
      color: c,
      roughness: .58,
      metalness: .035,
      ...o
    });
    m.userData.base = new THREE.Color(c);
    materials.push(m);
    return m;
  }
  const liverMat = mat(0xae5445, {
    transparent: true,
    opacity: .72,
    side: THREE.DoubleSide
  });
  const outline = mat(0xdb9f83, {
    emissive: 0x2a110a,
    emissiveIntensity: .3
  });
  const blood = mat(0x4f303e, {
    transparent: true,
    opacity: .58,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const cell = mat(0xc78972, {
    vertexColors: true,
    transparent: true,
    opacity: .83,
    side: THREE.DoubleSide
  });
  const nucleus = mat(0x766287);
  const membrane = mat(0xe5b190, {
    side: THREE.DoubleSide
  });
  const receptor = mat(0xacf2dc, {
    emissive: 0x284b32,
    emissiveIntensity: .35
  });
  const lipid = mat(0xf5b333, {
    roughness: .5
  });
  const apo = mat(0xf2ead3);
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
  // Radiate the anterior and posterior lobar surfaces from a shared contour.
  // The dome over the larger right lobe tapers into a thin left margin.
  const contour = liverShape.getSpacedPoints(160).slice(0,-1);
  const lg = new THREE.BufferGeometry(), positions = [], faces = [];
  const steps = 48;
  for(let j=0;j<=steps;j++) {
    const lat = (j/steps-.5)*Math.PI;
    for (let i=0;i<contour.length;i++) {
      const p = contour[i], k = j*contour.length+i, next = j*contour.length+(i+1)%contour.length;
      const x = (p.x+.73)*Math.cos(lat)-.73;
      const y = (p.y-.055)*Math.cos(lat)+.055;
      const thickness = .666-.097*x+.044*Math.cos(1.35*x+1.86*y);
      const fissure = .107*Math.exp(-(((x+.03+.13*y)/.13)**2));
      positions.push(x,y,Math.sin(lat)*(thickness-fissure)+.055*y);
      if(j<steps) faces.push(k,k+contour.length,next,next,k+contour.length,next+contour.length);
    }
  }
  lg.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  lg.setIndex(faces);
  lg.computeVertexNormals();
  const liver = new THREE.Mesh(lg,liverMat);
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
  const sites = [-1.62, -.54, .54, 1.62];
  const endothelial = mat(0xa57c8a, { side: THREE.DoubleSide, roughness: .74 });
  const endoNucleus = mat(0x76576c);
  const organelle = mat(0xc38668, { roughness: .74 });
  const crista = mat(0x83594e);
  const coat = mat(0x62998e, { roughness: .62 });
  const vesicleWall = mat(0x98c6b9, {
    transparent: true, opacity: .24, depthWrite: false, roughness: .64
  });
  const panels = [];

  function makeLDL(parent) {
    const g = new THREE.Group();
    parent.add(g);
    ball(g, 0, 0, 0, .162, lipid);
    // A single surface strand represents apoB-100. The scale is magnified.
    const points = [];
    for (let i = 0; i <= 38; i++) {
      const a = i * Math.PI * 2 / 38;
      const z = .118 * Math.sin(a+.64);
      const r = Math.sqrt(.174**2 - z*z);
      points.push([r * Math.cos(a), r * Math.sin(a), z]);
    }
    path(g, points, apo, .016);
    return g;
  }

  function makeReceptor(parent, x) {
    const g = new THREE.Group();
    g.position.set(x, -.22, .33);
    parent.add(g);
    path(g, [[.017,-.079,0],[0,.027,0],[-.028,.068,0],[-.092,.117,0],[-.128,.190,0]], receptor,.025);
    path(g, [[-.027,.068,0],[.056,.087,0],[.121,.158,0]], receptor,.023);
    for (const [a,b] of [[-.128,.19],[-.107,.14],[-.064,.103],[.081,.108],[.121,.158]]) {
      ball(g,a,b,0,.032,receptor,bead);
    }
    return g;
  }

  // An oblique cut through a fenestrated sinusoidal endothelial plate.
  // Four enlarged pores are aligned with the tracked particles. The small
  // groups of neighbouring pores and microvilli delineate the space of Disse.
  function sinusoid(parent) {
    const plate = new THREE.Shape();
    plate.moveTo(-2.15,-.34);
    plate.bezierCurveTo(-1,-.41,.65,-.34,2.15,-.39);
    plate.lineTo(2.15,.37);
    plate.bezierCurveTo(.72,.42,-1.12,.33,-2.15,.36);
    plate.closePath();
    function pore(x,y,r) {
      const hole = new THREE.Path();
      hole.absellipse(x,y,r,r*.96,0,Math.PI*2,true);
      plate.holes.push(hole);
    }
    sites.forEach(x=>pore(x,0,.259));
    for (const x of [-1.08,0,1.08]) {
      for (const sign of [-1,1]) {
        pore(x+sign*.193,.032,.06);
        pore(x+sign*.148,-.168,.079);
        pore(x+sign*.095,.215,.061);
      }
    }
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(plate,{
      depth:.045,curveSegments:12,bevelEnabled:true,bevelSegments:2,
      bevelThickness:.012,bevelSize:.012
    }),endothelial);
    mesh.rotation.x = -1.19;
    mesh.position.set(0,.397,.33);
    parent.add(mesh);
    for(const x of [-1.08,1.08]) {
      const nucleus = ball(parent,x,.473,.30,1,endoNucleus);
      nucleus.scale.set(.14,.058,.092);
    }
    // Keep the pit rims free of microvilli so each invagination can close.
    for(let k=0;k<46;k++) {
      const x = -2.12 + k*.094;
      if(sites.some(site=>Math.abs(x-site)<.29)) continue;
      const z = .14+.054*Math.sin(k*12), height = .15+.05*Math.cos(k*2.1);
      const tip = x+.042*Math.cos(13*k);
      path(parent,[[x,-.23,z],[x+.022*Math.sin(k),-.164,z+.019],[tip,-.22+height,z]],membrane,.024);
      ball(parent,tip,-.22+height,z,.024,membrane,bead);
    }
  }

  function cytoplasm(parent) {
    const nucleusBody = ball(parent,0,-1.175,.126,1,nucleus);
    nucleusBody.scale.set(.366,.284,.151);
    const envelope = ring(parent,0,-1.175,.125,.366,coat,.015);
    envelope.scale.y=.78;
    ball(parent,-.085,-1.132,.278,.078,endoNucleus);
    for (let i=0;i<4;i++) {
      const y = -1.44 + i*.072;
      path(parent,[[-1.58,y,.107],[-1.24,y+.057,.112],[-1.04,y+.021,.133],
        [-.77,y+.062,.123],[-.57,y-.05,.124]],coat,.019);
    }
    for (const [x,y,angle] of [[1.05,-1.29,.16],[-1.067,-.824,-.35],[1.07,-.72,.36],[-1.75,-1.24,-.56]]) {
      const mito = new THREE.Group();
      parent.add(mito);
      mito.position.set(x,y,.14);
      mito.rotation.z=angle;
      ball(mito,0,0,0,1,organelle).scale.set(.181,.084,.061);
      path(mito,[[-.127,-.014,.046],[-.085,.038,.05],[-.039,-.043,.055],
        [.017,.046,.057],[.06,-.035,.056],[.119,.02,.047]],crista,.009);
    }
  }

  function coatedVesicle(group) {
    const g = new THREE.Group();
    group.add(g);
    ball(g,0,0,0,.235,vesicleWall);
    ring(g,0,0,0,.235,membrane,.015);
    for(let i=0;i<14;i++) {
      const a = i*2*Math.PI/14;
      ball(g,.251*Math.cos(a),.251*Math.sin(a),.006,.026,coat,bead);
    }
    return g;
  }
  for (let side = 0; side < 2; side++) {
    const group = new THREE.Group();
    micro.add(group);
    plane(group,4.30,.86,0,.079,-.55,blood);
    plane(group,4.30,1.055,0,.934,-.623,blood);
    sinusoid(group);
    cytoplasm(group);
    // The sinusoidal edge of the cut surface is rebuilt with the pit, leaving
    // open space above the membrane instead of cutting into a solid block.

    const indices = [];
    for (let i=0;i<144;i++) {
      const a = i*2;
      indices.push(a,a+1,a+2,a+1,a+3,a+2);
    }
    const body = new THREE.PlaneGeometry(4.3,1.49,144,26);
    const colors = [];
    for(let j=0;j<=26;j++) for(let i=0;i<=144;i++) {
      const u=i/144, v=j/26;
      const granular = .069*Math.sin(i*13+j*4)*Math.cos(14*j-i*5);
      const broad = .078*Math.sin(u*12+v*2)+.059*Math.sin(u*19-v*7);
      const level = .66 + granular + broad + .27*Math.sin(Math.PI*v);
      colors.push(level,level*.97,level*.94);
    }
    body.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    const cellMesh = new THREE.Mesh(body,cell);
    group.add(cellMesh);
    const layers = [body,...[membrane,membrane].map(material=>{
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(145*6),3).setUsage(THREE.DynamicDrawUsage));
      geo.setIndex(indices);
      const mesh = new THREE.Mesh(geo,material);
      mesh.frustumCulled = false;
      group.add(mesh);
      return geo;
    })];
    path(group, [[-2.15,1.46,-.12],[-1.2,1.49,-.12],[0,1.47,-.12],[1.2,1.49,-.12],[2.15,1.46,-.12]],outline,.024);
    const receptors = sites.map(x => makeReceptor(group,x));
    const particles = Array.from({length:6},()=>makeLDL(group));
    const vesicles = sites.map(()=>coatedVesicle(group));
    const returning = sites.map(()=>ring(group,0,0,.33,.125,membrane,.012));
    panels.push({group,receptors,particles,vesicles,layers,returning});
  }

  // A second time scale: a longitudinal half-section with the back wall
  // intact. Local X turns into -Z. The arterial axis is horizontal (+X).
  const inset = new THREE.Group();
  root.add(inset);
  const lining = mat(0xe8a18b);
  const lumen = mat(0x663339, {side:THREE.DoubleSide});
  const intima = mat(0xbf806e);
  const elastic = mat(0xffcc91);
  const media = mat(0x9b4a52);
  const adventitia = mat(0xc49786);
  const erythrocyte = mat(0xba5140);
  const laminae = [[.30,.325,lining],[.325,.462,intima],[.462,.488,elastic],
    [.488,.609,media],[.609,.669,adventitia]];
  const length = 3.42;
  for (let side=0;side<2;side++) {
    const g = new THREE.Group();
    inset.add(g);
    const channel = new THREE.Mesh(new THREE.CylinderGeometry(.299,.299,length,48,1,true,Math.PI/2,Math.PI),lumen);
    channel.rotation.z = Math.PI/2;
    g.add(channel);
    for(const [r,R,material] of laminae) {
      const section = new THREE.Shape();
      section.absarc(0,0,R,-Math.PI/2,Math.PI/2,false);
      section.absarc(0,0,r,Math.PI/2,-Math.PI/2,true);
      section.closePath();
      const shell = new THREE.Mesh(new THREE.ExtrudeGeometry(section,{
        depth:length,curveSegments:36,bevelEnabled:false
      }),material);
      shell.rotation.y=Math.PI/2;
      shell.position.x=-length/2;
      g.add(shell);
    }
    // The cut lips show the smooth muscle layer outside the elastic lamina.
    for(const sign of [-1,1]) {
      for(let i=0;i<11;i++) {
        const spindle=ball(g,-1.55+i*.306,sign*(.549+.01*Math.sin(i*5)),.004,1,crista,bead);
        spindle.scale.set(.109,.019,.012);
        spindle.rotation.z=.093*Math.cos(i);
      }
    }
    for (let j=0;j<4;j++) {
      const flow = ball(g,0,.115*Math.sin(j*4),-.011,1,erythrocyte);
      flow.scale.set(.151,.060,.114);
      flow.rotation.z = .25*Math.sin(j*3.7);
      flow.userData.flowIndex = j;
    }
    // Retention is subendothelial, inside the intima. Both lumens stay patent.
    for (let j=0;j<12;j++) {
      const p = ball(g,[-.36,.43,-.89,-.17,.203,.68,-.56,-.04,.541,.837,-.707,.34][j],
        -.394+.017*Math.cos(17*j),-.005,.043,lipid,bead);
      p.userData.depositIndex = j;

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
    macro.visible = approach < .91;
    macro.scale.setScalar(1 + approach * .7);
    macro.position.set(.6 * approach, -.06 * approach, 0);
    micro.visible = !macro.visible;
    const late = smooth(.90, .96, phase);
    panels.forEach((p, side) => {
      p.group.scale.setScalar(narrow ? .9 : 1);
      p.group.position.set(narrow ? 0 : side ? 2.35 : -2.35, narrow ? (side ? -1.48 : 1.65) + late * .48 : late * .45, 0);
      const available = side === 0 || healthy ? 4 : 1;
      const bind = smooth(.395,.52,phase);
      const engulf = smooth(.56,.661,phase);
      const pinch = smooth(.653,.694,phase);
      const transfer = smooth(.661,.737,phase);
      const release = smooth(.726,.799,phase);
      const recycle = smooth(.736,.884,phase);
      const pit = engulf*(1-pinch);
      const [body,edge,upper] = p.layers.map(geo=>geo.attributes.position);
      for (let k=0;k<=144;k++) {
        const x = -2.15+4.3*k/144;
        let dip = 0;
        for (let i=0;i<available;i++) {
          const dist = (x-sites[i])/.244;
          dip += .43 * pit * Math.exp(-(dist**4));
        }
        const y = -.22-dip;
        for (let j=0;j<=26;j++) {
          const v = j/26;
          const z = .044 + .029*Math.sin(v*3.14)*Math.sin(4*x-2*v) - .28*(x/2.15)**8 - .12*v**6;
          const floor = -1.71+.56*(x/2.15)**8+.043*Math.sin(3*x);
          body.setXYZ(j*145+k,x,THREE.MathUtils.lerp(y,floor,v),z);
        }
        edge.setXYZ(k*2,x,y-.036,.161);
        edge.setXYZ(k*2+1,x,y+.013,.161);
        upper.setXYZ(k*2,x,y+.013,.161);
        upper.setXYZ(k*2+1,x,y+.013,-.41);
      }
      for(const geo of p.layers) {
        geo.attributes.position.needsUpdate = true;
        geo.computeVertexNormals();
      }
      const cargoY = .039 - .462*engulf - .305*transfer;
      p.receptors.forEach((r,i)=>{
        r.visible = i<available;
        // After cargo release the receptor returns laterally, independently
        // of the LDL that remains inside the hepatocyte.
        r.position.x = sites[i]+.226*Math.sin(Math.PI*recycle);
        r.position.y = THREE.MathUtils.lerp(cargoY-.259,-.22,recycle);
        const turn = Math.sin(Math.PI*recycle);
        r.rotation.z = -.81*turn;
        const carrier = p.returning[i];
        carrier.visible = i<available && recycle>0 && recycle<1;
        carrier.position.set(r.position.x+.121*Math.sin(.81*turn),r.position.y+.121*Math.cos(.81*turn),.33);
        carrier.scale.setScalar(smooth(0,.25,recycle)*(1-smooth(.72,1,recycle)));
      });
      p.particles.forEach((particle,i)=>{
        const x = (sites[i] ?? (i===4 ? -1.045 : 1.045)) - 1.17*(1-smooth(.25,.36,phase));
        const captured = i<available;
        const y = captured ? THREE.MathUtils.lerp(.976,cargoY,bind)-.257*release
          : .976+.086*Math.sin(phase*14+i*2);
        particle.visible = phase>=.25 && x>-2.2 && (!captured || release<1);
        particle.scale.setScalar(captured ? 1-smooth(.758,.799,phase) : 1);
        particle.position.set(x,y,.33);
        particle.rotation.z = captured ? -.73*bind : .73*Math.sin(phase*6+i);
      });
      p.vesicles.forEach((v,i)=>{
        v.visible = i<available && phase>.634 && release<1;
        // The clathrin coat is shed before ligand release in the endosome.
        for (let k=2;k<v.children.length;k++) v.children[k].visible = phase<.706;
        v.position.set(sites[i],cargoY-.257*release,.33);
        v.scale.setScalar(smooth(.634,.661,phase)*(1-smooth(.758,.799,phase)));
      });
    });
    inset.visible = late>.05;
    inset.scale.setScalar(late);
    inset.position.set(0,narrow?-3.48:-2.18,.1);
    inset.children.forEach((g,index)=>{
      g.rotation.y = .35;
      g.position.x = (index?1:-1)*(narrow?1.1:2.35);
      g.scale.set(narrow ? .57 : 1,narrow ? .81 : 1,1);
      g.children.forEach(v=>{
        if(v.userData.flowIndex!==undefined) {
          const u = ((phase-.9)*2.4+v.userData.flowIndex/4)%1;
          v.position.x = length*(u-.5);
          v.visible = u>.049 && u<.951;
        }
        if(v.userData.depositIndex!==undefined) {
          const i = v.userData.depositIndex;
          v.visible = i<(index===0||healthy ? 2:12);
          v.scale.setScalar(.044*smooth(.926+i*.004,.953+i*.004,phase));
        }
      });
    });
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
      anchor = inset.localToWorld(new THREE.Vector3(narrow ? 1.1 : 2.35, narrow ? -.32 : -.394, .01));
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
