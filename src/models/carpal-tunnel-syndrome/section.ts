import * as THREE from 'three';

// Distal transverse view: palmar is +Y and radial (thumb) is left.
type Point = [number, number, number];
const mat = (color: string, roughness = .72) => new THREE.MeshStandardMaterial({ color, roughness, metalness: .08 });
const bone = mat('#9eb9bb'), boneCut = mat('#c1d1c9'), marrow = mat('#749895');
const tendon = mat('#a9c5be'), tendonCut = mat('#d4dcd0'), fiber = mat('#7caaa5');
const nerveMat = mat('#dfc98d'), fascicle = mat('#907b58'), ligamentMat = mat('#a8b8bc');
const vesselMat = mat('#ad777f');

function disc(x:number,y:number,z:number,rx:number,ry:number,material:THREE.Material, name:string) {
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 32), material);
  mesh.position.set(x,y,z); mesh.scale.set(rx,ry,1); mesh.name=name; return mesh;
}
function extrusion(points:[number,number][], depth:number, material:THREE.Material, name:string) {
  const shape = new THREE.Shape(); shape.moveTo(...points[0]);
  points.slice(1).forEach(p=>shape.lineTo(...p)); shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2,curveSegments:16}), material);
  mesh.position.z=-depth/2; mesh.name=name; return mesh;
}
function ovalColumn(x:number,y:number,rx:number,ry:number,depth:number,material:THREE.Material,name:string) {
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(1,1,depth,32,1),material);
  mesh.rotation.x=Math.PI/2; mesh.scale.set(rx,1,ry); mesh.position.set(x,y,0); mesh.name=name; return mesh;
}
function nerveGeometry(diseased:boolean) {
  const vertices:number[]=[], indices:number[]=[];
  const n=32, rows=40;
  for(let j=0;j<=rows;j++) {
    const z=-.95+1.37*j/rows;
    // Compression is centered beneath the retinaculum and tapers into continuous nerve.
    const constriction=Math.exp(-Math.pow((z-.42)/.55,4));
    const rx=diseased ? .25+.12*constriction : .25;
    const ry=diseased ? .135-.075*constriction : .135;
    for(let i=0;i<=n;i++) { const a=2*Math.PI*i/n; vertices.push(-.23+rx*Math.cos(a),(diseased?.48:.405)+ry*Math.sin(a),z); }
  }
  for(let j=0;j<rows;j++) for(let i=0;i<n;i++) {const a=j*(n+1)+i,b=a+n+1;indices.push(a,a+1,b,b,a+1,b+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return g;
}

export function createSection(diseased:boolean):{group:THREE.Group,update(t:number):void} {
  const group=new THREE.Group(); group.name='carpal-tunnel-transverse-section';
  // Individual carpal bones form a fixed, concave dorsal and lateral arch.
  const bones: [number,number,number,number,number][] = [
    [-1.25,-.32,.34,.52,-.22],[-.93,-.76,.43,.28,-.32],[-.43,-.91,.40,.22,-.09],
    [.04,-.96,.39,.22,.05],[.51,-.89,.40,.25,.22],[.96,-.70,.35,.31,.33],[1.26,-.31,.28,.42,.25]
  ];
  bones.forEach(([x,y,rx,ry,angle],i)=>{
    const pts:[number,number][]=[];
    for(let j=0;j<12;j++){const a=j*Math.PI/6, r=1+.09*Math.sin(j*2.3+i);const px=rx*r*Math.cos(a),py=ry*r*Math.sin(a);pts.push([x+px*Math.cos(angle)-py*Math.sin(angle),y+px*Math.sin(angle)+py*Math.cos(angle)]);}
    group.add(extrusion(pts,.72,bone,`carpal-bone-${i+1}`));
    const cut=disc(x,y,.392,rx*.79,ry*.77,boneCut,`carpal-bone-cut-${i+1}`);cut.rotation.z=angle;group.add(cut);
    for(let k=0;k<10;k++){const a=k*2.4+i, r=.18+.055*(k%4);const px=x+Math.cos(a)*rx*r,py=y+Math.sin(a)*ry*r;group.add(disc(px,py,.397,.018,.009,marrow,'trabecular-bone'));}
  });
  // Bony palmar projections connect the arch to both retinacular attachments.
  group.add(extrusion([[-1.52,-.25],[-1.48,.28],[-1.36,.57],[-1.19,.56],[-1.13,.28],[-1.17,-.25]],.72,bone,'radial-carpal-attachment'));
  group.add(extrusion([[1.12,-.26],[1.12,.30],[1.18,.53],[1.34,.55],[1.45,.20],[1.44,-.26]],.72,bone,'ulnar-carpal-attachment'));
  // Four superficialis, four profundus and one flexor pollicis longus.
  const tendons: [number,number,number,number][] = [
    [-.88,.05,.16,.18],[-.47,-.04,.17,.17],[-.03,-.08,.18,.17],[.43,-.04,.17,.18],
    [-.72,-.39,.17,.18],[-.27,-.45,.17,.17],[.18,-.46,.17,.17],[.65,-.36,.17,.18],
    [-1.03,-.35,.145,.17]
  ];
  tendons.forEach(([x,y,rx,ry],i)=>{
    if(diseased) group.add(ovalColumn(x,y,rx*1.17,ry*1.17,.76,marrow,`crowded-tendon-sheath-${i+1}`));
    group.add(ovalColumn(x,y,rx,ry,.78,tendon,`flexor-tendon-${i+1}`));
    group.add(disc(x,y,.395,rx*.91,ry*.91,tendonCut,`flexor-tendon-cut-${i+1}`));
    for(let k=0;k<7;k++){const a=k*Math.PI*2/7, r=k===0?0:.54;group.add(disc(x+rx*r*Math.cos(a),y+ry*r*Math.sin(a),.401,.018,.016,fiber,`tendon-fascicle-${i+1}`));}
  });
  // Thick, fibrous roof spans the bony attachments; the median nerve is immediately deep to it.
  const roof:[number,number][]=[[-1.34,.49],[-1.13,.58],[-.80,.64],[-.40,.67],[0,.68],[.43,.66],[.84,.61],[1.18,.50],[1.25,.64],[.87,.75],[.43,.80],[0,.82],[-.42,.81],[-.84,.77],[-1.18,.70],[-1.38,.64]];
  group.add(extrusion(roof,.82,ligamentMat,'flexor-retinaculum'));
  for(let j=0;j<4;j++){
    const y=.66+j*.025;const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-1.12,y-.05,.433),new THREE.Vector3(-.5,y+.02,.433),new THREE.Vector3(.2,y+.03,.433),new THREE.Vector3(.8,y-.015,.433),new THREE.Vector3(1.12,y-.07,.433)]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve,32,.008,5,false),boneCut));
  }
  const geometry = nerveGeometry(false);
  if (diseased) geometry.morphAttributes.position = [nerveGeometry(true).getAttribute('position')];
  const median=new THREE.Mesh(geometry,nerveMat);median.name='median-nerve-continuous';group.add(median);
  // An end-face marking is set at the midsection so flattening is visible from +Z.
  const nrx=diseased?.37:.25, nry=diseased?.060:.135;
  const ny=diseased?.48:.405;
  group.add(disc(-.23,ny,.43,nrx,nry,nerveMat,'median-nerve-cross-section'));
  for(let k=0;k<9;k++){
    const a=k*2.399, r=k===0?0:.54+(k%2)*.18;
    group.add(disc(-.23+nrx*r*Math.cos(a),ny+nry*r*Math.sin(a),.436,diseased?.030:.022,diseased?.012:.022,fascicle,'median-nerve-fascicle'));
  }
  // Guyon's canal: ulnar nerve and artery lie outside the tunnel, on its ulnar/palmar side.
  group.add(ovalColumn(1.39,.58,.135,.115,.78,nerveMat,'ulnar-nerve-outside-tunnel'));
  group.add(disc(1.39,.58,.397,.12,.10,fascicle,'ulnar-nerve-cut'));
  group.add(ovalColumn(1.66,.53,.105,.105,.78,vesselMat,'ulnar-artery-outside-tunnel'));
  group.add(disc(1.66,.53,.397,.073,.073,marrow,'ulnar-artery-lumen'));
  const pulse=new THREE.Mesh(new THREE.RingGeometry(.86,1,40),new THREE.MeshBasicMaterial({color:'#efffe6',transparent:true,opacity:.9,side:THREE.DoubleSide,depthTest:false}));
  pulse.name='schematic-median-nerve-transmission-pulse';group.add(pulse);
  const face = group.getObjectByName('median-nerve-cross-section')!;
  const bundles = group.children.filter(part => part.name === 'median-nerve-fascicle');
  return {group,update(t:number){
    if (diseased) {
      const shape = THREE.MathUtils.smoothstep(t, .21, .40);
      median.morphTargetInfluences![0] = shape;
      const xRadius = THREE.MathUtils.lerp(.25, nrx, shape);
      const yRadius = THREE.MathUtils.lerp(.135, nry, shape);
      const center = THREE.MathUtils.lerp(.405, ny, shape);
      face.scale.set(xRadius, yRadius, 1);
      face.position.y = center;
      bundles.forEach((part, i) => {
        const r = i === 0 ? 0 : .54 + (i % 2) * .18;
        part.position.set(-.23 + xRadius*r*Math.cos(i*2.399), center + yRadius*r*Math.sin(i*2.399), .436);
        part.scale.set(THREE.MathUtils.lerp(.022,.030,shape), THREE.MathUtils.lerp(.022,.012,shape), 1);
      });
    }
    // The expanding outline marks signal arrival at this transverse plane.
    const arrival=diseased?.59:.52;
    const glow=Math.max(0,1-Math.abs(t-arrival)/.065);
    pulse.position.set(-.23,ny,.46);
    pulse.scale.set(nrx*(1+.35*glow),nry*(1+.35*glow),1);
    (pulse.material as THREE.MeshBasicMaterial).opacity=glow;
    pulse.visible=glow>0;
  }};
}
export function sectionAnchors(diseased:boolean,t:number):Point[] {
  const center = diseased ? THREE.MathUtils.lerp(.405, .48, THREE.MathUtils.smoothstep(t, .21, .40)) : .405;
  return [[-.23,center,.43],[.38,.74,.43],[.08,-.95,.40],[-.32,-.47,.40],[1.39,.58,.40]];
}
