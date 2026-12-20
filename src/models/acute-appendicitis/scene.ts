import * as THREE from 'three';

type Point = [number, number, number];
export const focus: Point = [0.62, -0.94, 0];
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ramp = (t: number, a: number, b: number) => { const x = clamp((t-a)/(b-a)); return x*x*(3-2*x); };

// The cavity is one continuous shape: ileum -> caecum -> appendix. Its outline
// and the wall are independent, so luminal dilatation and wall edema read separately.
function outline(outer: boolean, dilation: number, edema: number): THREE.Shape {
  const s = new THREE.Shape();
  const w = outer ? .28 + dilation*.17 + edema*.10 : .12 + dilation*.17;
  if (outer) {
    s.moveTo(-1.2, 1.62); s.bezierCurveTo(-1.28,1.45,-1.32,1.31,-1.25,1.16);
    s.bezierCurveTo(-1.37,.99,-1.35,.80,-1.27,.67); s.bezierCurveTo(-1.38,.47,-1.34,.26,-1.26,.14);
    s.bezierCurveTo(-1.34,-.07,-1.34,-.29,-1.25,-.46);
    s.bezierCurveTo(-1.21,-.99,-.93,-1.08,-.58,-1.07);
    s.bezierCurveTo(-.36,-1.07,-.18,-1.01,-.03,-.91);
    s.bezierCurveTo(.24,-.92-w*.25,.72,-1.26-w,1.08,-1.23-w);
    s.bezierCurveTo(1.26,-1.23-w,1.31,-1.13-w*.65,1.29,-1.13);
    s.bezierCurveTo(1.27,-1.06+w*.4,1.18,-1.03+w,1.06,-1.04+w);
    s.bezierCurveTo(.68,-1.02+w,.38,-.66+w*.55,.23,-.59);
    s.bezierCurveTo(.32,-.40,.34,-.09,.34,.25);
    s.bezierCurveTo(.75,.23,1.35,.23,1.84,.25);
    s.lineTo(1.84,.90); s.bezierCurveTo(1.30,.91,.77,.91,.34,.90);
    s.lineTo(.34,1.62); s.lineTo(-1.2,1.62);
  } else {
    s.moveTo(-.98,1.57); s.bezierCurveTo(-1.04,1.02,-1.06,.25,-1.01,-.46);
    s.bezierCurveTo(-.98,-.77,-.81,-.84,-.59,-.84);
    s.bezierCurveTo(-.37,-.84,-.23,-.83,-.09,-.84);
    s.bezierCurveTo(.25,-.85-w*.25,.72,-1.18-w,1.08,-1.14-w);
    s.bezierCurveTo(1.17,-1.14-w,1.19,-1.12-w*.5,1.18,-1.12);
    s.bezierCurveTo(1.17,-1.10+w*.5,1.14,-1.10+w,1.06,-1.11+w);
    s.bezierCurveTo(.72,-1.09+w,.33,-.66+w*.45,.06,-.60+w*.35);
    s.bezierCurveTo(.12,-.47,.12,-.10,.12,.43);
    s.bezierCurveTo(.55,.43,1.30,.43,1.82,.43);
    s.lineTo(1.82,.72); s.bezierCurveTo(1.24,.72,.55,.72,.12,.72);
    s.lineTo(.12,1.57); s.lineTo(-.98,1.57);
  }
  s.closePath(); return s;
}
// A gentle bend of the terminal ileum is shared by the cut face and its transit path.
function ilealBend(x: number) {
  return 0.23 * Math.sin(Math.PI * clamp((x - 0.34) / 1.5));
}
function shapeBowel(geometry: THREE.BufferGeometry) {
  const positions = geometry.getAttribute('position');
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i);
    if (x > 0.34 && y > 0.15) positions.setY(i, y + ilealBend(x));
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}
// Build a recessed, curved mucosal surface across the entire connected cut.
function lumenSurface(profile: THREE.Shape, dilation: number) {
  const flat = new THREE.ShapeGeometry(profile, 20);
  const vertices = flat.getAttribute('position');
  const faces = flat.getIndex()!;
  const positions: number[] = [], normals: number[] = [], colors: number[] = [];
  const triangles: number[] = [];
  const base = new THREE.Color(0x488787);
  const grid = 5;
  function surface(x: number, y: number) {
    const branch = ramp(x, -.16, .25);
    const width = .12 + dilation * .17;
    const lateral = y > 0 ? (y - .575) / .148 : (y + .72 + .37*x) / width;
    const cecal = ((x + .45) / .59) ** 2 + .52 * Math.max(0,-y-.18) ** 2;
    const side = THREE.MathUtils.lerp(cecal, lateral*lateral, branch);
    // Rounded trough at the cut margins, shallow semilunar folds inside the cecum.
    const creases = .022 * (1 - branch) * Math.cos(y*12 + 2.7*x);
    return -.22 + .155 * Math.min(1,side) + creases;
  }
  for (let f=0; f<faces.count; f+=3) {
    const a=faces.getX(f), b=faces.getX(f+1), c=faces.getX(f+2);
    const row: number[][] = [];
    for (let j=0; j<=grid; j++) {
      row[j]=[];
      for (let i=0; i<=grid-j; i++) {
        const u=i/grid, v=j/grid, w=1-u-v;
        const x=w*vertices.getX(a)+u*vertices.getX(b)+v*vertices.getX(c);
        const y=w*vertices.getY(a)+u*vertices.getY(b)+v*vertices.getY(c);
        const z=surface(x,y);
        row[j][i]=positions.length/3;
        positions.push(x, y+(y>.15 ? ilealBend(x) : 0), z);
        const nx=(surface(x-.004,y)-surface(x+.004,y))/.008;
        const ny=(surface(x,y-.004)-surface(x,y+.004))/.008;
        const norm=Math.hypot(nx,ny,1);
        normals.push(nx/norm, ny/norm, 1/norm);
        const tone=.64+1.7*(z+.22);
        colors.push(base.r*tone,base.g*tone,base.b*tone);
      }
    }
    for(let j=0;j<grid;j++) for(let i=0;i<grid-j;i++) {
      triangles.push(row[j][i],row[j][i+1],row[j+1][i]);
      if(i<grid-j-1) triangles.push(row[j][i+1],row[j+1][i+1],row[j+1][i]);
    }
  }
  flat.dispose();
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(triangles);
  return g;
}
function cavityPath(s: THREE.Shape): THREE.Path {
  const p = new THREE.Path(); p.curves = s.curves; p.autoClose = true; return p;
}
function line(points: Point[], color: number, opacity = 1) {
  const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(path, 36, .012, 7, false),
    new THREE.MeshBasicMaterial({color, transparent: opacity < 1, opacity}));
}

export function createSpecimen(diseased: boolean) {
  const group = new THREE.Group(); group.name = "specimen";
  const wallMaterial = new THREE.MeshStandardMaterial({color: 0xffffff, vertexColors:true, roughness: .38, metalness: .15, side: THREE.DoubleSide});
  const lumenMaterial = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .68, side: THREE.DoubleSide});
  const wall = new THREE.Mesh(new THREE.BufferGeometry(), wallMaterial); wall.name="bowel-wall"; wall.position.z = .09; group.add(wall);
  const cavity = new THREE.Mesh(new THREE.BufferGeometry(), lumenMaterial); cavity.name="connected-lumen-floor"; cavity.position.z = 0; group.add(cavity);
  // Irregular parietal peritoneal sheet, kept behind the recessed lumen.
  const sheet = new THREE.Shape(); sheet.moveTo(-1.53,1.53); sheet.bezierCurveTo(-1.76,.65,-1.7,-.82,-1.27,-1.42);
  sheet.bezierCurveTo(-.62,-1.75,.42,-1.69,1.52,-1.45); sheet.bezierCurveTo(1.72,-.68,1.64,.12,1.67,.97);
  sheet.bezierCurveTo(.87,1.33,-.51,1.72,-1.53,1.53); sheet.closePath();
  const membrane = new THREE.Mesh(new THREE.ShapeGeometry(sheet,32), new THREE.MeshBasicMaterial({color:0x87a5c0, transparent:true, opacity:.11, side:THREE.DoubleSide, depthWrite:false}));
  membrane.name="parietal-peritoneum"; membrane.position.z=-.32; group.add(membrane);
  const meso = new THREE.Shape(); meso.moveTo(-.08,-.7); meso.quadraticCurveTo(.48,-.63,1.10,-.96); meso.quadraticCurveTo(.63,-.35,.05,-.42); meso.closePath();
  const mesentery = new THREE.Mesh(new THREE.ShapeGeometry(meso,24),new THREE.MeshBasicMaterial({color:0x9cc8a2,transparent:true,opacity:.34,side:THREE.DoubleSide,depthWrite:false})); mesentery.name="mesoappendix"; mesentery.position.z=-.01; group.add(mesentery);
  // Short ridges emphasize the pouches along the caecal wall in oblique views.
  for (const y of [-.35,.12,.57,1.03]) {
    group.add(line([[-1.28,y-.045,.04],[-1.20,y,.105],[-1.10,y+.015,.12]],0xb0f1dd,.65));
  }
  // The lips sit at the ileal ostium, above the separate appendiceal orifice.
  group.add(line([[.32,.42,-.07],[.13,.45,-.04],[.05,.48,-.07]],0x81b9a8,.82));
  group.add(line([[.31,.74,-.07],[.13,.71,-.04],[.04,.68,-.07]],0x81b9a8,.82));
  const fat = new THREE.Group(); fat.name="adjacent-fat"; group.add(fat);
  const fatMat = new THREE.MeshStandardMaterial({color:0xb7c892, roughness:.65, transparent:true, opacity:.65});
  for(let i=0;i<11;i++) { const a = i*2.4; const m = new THREE.Mesh(new THREE.SphereGeometry(.08+(i%3)*.017,12,8),fatMat); m.position.set(.35+i*.077, -.39-.12*Math.sin(i*.7), -.035+.015*Math.cos(a)); m.scale.set(1.35,.8,.65); fat.add(m); }
  const strands = new THREE.Group(); strands.name="inflammatory-strands"; group.add(strands);
  for(let i=0;i<7;i++) { const x=.38+i*.12, y=-.50-i*.018; strands.add(line([[x,y,.12],[x+.04,y+.11,.07],[x+.10,y+.18,.01]],0xffa286,.75)); }
  const stone = new THREE.Mesh(new THREE.IcosahedronGeometry(.145,1),new THREE.MeshStandardMaterial({color:0xe7d6aa,roughness:.92,flatShading:true}));
  stone.name="fecalith"; stone.position.set(.12,-.737,.09); stone.scale.set(1.15,1,.5); group.add(stone);
  const secretion = new THREE.Group(); group.add(secretion);
  const pool = new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshStandardMaterial({color:0x98dbed,roughness:.25,emissive:0x1d4352,side:THREE.DoubleSide})); pool.name="pooled-secretion"; pool.position.z=-.11; group.add(pool);
  const drainage = new THREE.Group(); drainage.name="appendix-drainage"; group.add(drainage);
  const drainageDots: THREE.Mesh[] = [];
  for(let i=0;i<3;i++) { const d=new THREE.Mesh(new THREE.SphereGeometry(.046,12,8),new THREE.MeshBasicMaterial({color:0xb3edff})); d.position.z=-.06; drainage.add(d); drainageDots.push(d); }
  const droplets: THREE.Mesh[] = [];
  for(let i=0;i<7;i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.055,12,8),new THREE.MeshStandardMaterial({color:0xa8dcf1,roughness:.25,emissive:0x284a5e})); m.position.set(.29+i*.115,-.84-i*.045,.15); m.scale.set(1,.8,.45); secretion.add(m); droplets.push(m); }
  const flow = new THREE.Group(); flow.name="ileum-flow"; group.add(flow);
  const arrows: THREE.Mesh[] = [];
  for(let i=0;i<4;i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(.06,.14,5),new THREE.MeshBasicMaterial({color:0xe1fff4})); m.rotation.z=Math.PI/2; m.position.z=-.07; flow.add(m); arrows.push(m); }
  const transit = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.75,.575+ilealBend(1.75),-.065),
    new THREE.Vector3(1.03,.575+ilealBend(1.03),-.065),
    new THREE.Vector3(.25,.575,-.065), new THREE.Vector3(-.30,.62,-.065),
    new THREE.Vector3(-.46,.97,-.065), new THREE.Vector3(-.44,1.47,-.065)
  ]);
  const arrowAxis = new THREE.Vector3(0,1,0);
  const drainPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.12,-1.12,-.07),new THREE.Vector3(.74,-1.04,-.07),
    new THREE.Vector3(.32,-.86,-.07),new THREE.Vector3(.02,-.73,-.07),
    new THREE.Vector3(-.37,-.54,-.07)
  ]);
  let lastKey = '', previousDilation = -1, poolFill = -1, poolDilation = -1;
  function update(t: number) {
    t=clamp(t); const block=diseased ? ramp(t,.14,.20) : 0;
    const fluid=diseased ? ramp(t,.32,.43) : 0;
    const dilation=diseased ? ramp(t,.52,.62) : 0;
    const edema=diseased ? ramp(t,.70,.80) : 0;
    const contact=diseased ? ramp(t,.87,.95) : 0;
    const key=`${Math.round(dilation*50)}:${Math.round(edema*50)}`;
    if (key!==lastKey) {
      lastKey=key; const d=Math.round(dilation*50)/50, e=Math.round(edema*50)/50;
      const outer=outline(true,d,e), inner=outline(false,d,e);
      outer.holes.push(cavityPath(inner));
      wall.geometry.dispose();
      wall.geometry=shapeBowel(new THREE.ExtrudeGeometry(outer,{depth:.22,bevelEnabled:true,bevelThickness:.055,bevelSize:.035,bevelSegments:3,curveSegments:32}));
      const pos=wall.geometry.getAttribute('position'); const colors:number[]=[];
      const healthy=new THREE.Color(0x77d7bd), inflamed=new THREE.Color(0xd7857d);
      const c = new THREE.Color();
      for(let i=0;i<pos.count;i++) {
        const x=pos.getX(i), y=pos.getY(i);
        const branch=clamp((x+.12)/.27)*clamp((-.46-y)/.24);
        c.copy(healthy).lerp(inflamed,e*branch); colors.push(c.r,c.g,c.b);
      }
      wall.geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      // Its front edge is at +.09; the recessed floor is behind the shell.
      wall.position.z=-.185;
      if (d!==previousDilation) {
        previousDilation=d;
        cavity.geometry.dispose();
        cavity.geometry=lumenSurface(inner,d);
      }
    }

    stone.visible=block>.01; stone.scale.set(1.15*block,block,.5);
    secretion.visible=fluid>.01; pool.visible=fluid>.01; drainage.visible=block<.08;
    if (fluid>.01 && (fluid !== poolFill || dilation !== poolDilation)) {
      poolFill = fluid;
      poolDilation = dilation;
      // Fill advances from the rounded blind tip toward the plug; its curved
      // proximal edge is the meniscus, distinct from the discrete droplets.
      const start=1.12-fluid*.76, end=1.12; const liquid=new THREE.Shape();
      const y=(x:number)=>-.73-.36*x; const r=.065+dilation*.085;
      liquid.moveTo(start,y(start)-r); liquid.quadraticCurveTo(start-.025,y(start),start,y(start)+r);
      liquid.lineTo(end,y(end)+r); liquid.quadraticCurveTo(end+.08,y(end),end,y(end)-r); liquid.closePath();
      pool.geometry.dispose(); pool.geometry=new THREE.ShapeGeometry(liquid,16);
    }
    drainageDots.forEach((m,i)=>{const p=(t*3.2+i/3)%1; m.position.copy(drainPath.getPointAt(p));});
    droplets.forEach((m,i)=>{ const size=fluid*(.7+.3*Math.sin(t*10+i)); m.scale.set(size,size*.8,.45*size); });
    strands.visible=contact>.01; strands.scale.setScalar(Math.max(.001,contact)); strands.position.set((1-contact)*.75,(1-contact)*-.95,0);
    fatMat.color.setRGB(.72+contact*.18,.78-contact*.12,.57-contact*.09);
    arrows.forEach((marker, i) => {
      const u=(t*2.1+i/arrows.length)%1;
      marker.position.copy(transit.getPointAt(u));
      marker.quaternion.setFromUnitVectors(arrowAxis,transit.getTangentAt(u));
    });
  }
  update(0); return {group,update};
}

// Anchor order: caecum, appendix, mesoappendix, parietal peritoneum, terminal ileum.
export function anchors(_diseased: boolean, _t: number): Point[] {
  return [[-.86,-.25,.1],[.65,-1.05,.1],[.57,-.64,.02],[-1.42,.05,-.18],[1.25,.575+ilealBend(1.25),.07]];
}
