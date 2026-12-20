// A schematic cutaway: dimensions are visual proportions, not measured tissue thicknesses.
export function createTissue(T, group) {
  const root = new T.Group();
  group.add(root);
  const epidermis = new T.Group(), corneum = new T.Group(), dermis = new T.Group();
  const nerves = new T.Group(), inflammation = new T.Group();
  root.add(dermis, epidermis, corneum, nerves, inflammation);
  const mats = [];
  function material(color, extra) {
    const m = new T.MeshStandardMaterial(Object.assign({color, roughness: 0.87, metalness: 0.02}, extra || {}));
    mats.push(m); return m;
  }
  const mDermis = material(0x876d66), mEpi = material(0xc29b8c), mCell = material(0xe0b6a2);
  const mNucleus = material(0x684e51), mCorn = material(0xe5cbb0), mFlake = material(0xf0d7b8, {side:T.DoubleSide});
  const mLipid = material(0x6f6860), mNerve = material(0xe0cc95), mInflam = material(0xc7827e);
  const ball = new T.SphereGeometry(1, 12, 8);
  const temp = new T.Object3D();
  function instances(parent, mat, items) {
    const mesh = new T.InstancedMesh(ball, mat, items.length);
    items.forEach((p, i) => {
      temp.position.set(p[0], p[1], p[2]); temp.scale.set(p[3], p[4], p[5]);
      temp.rotation.set(p[6] || 0, p[7] || 0, p[8] || 0); temp.updateMatrix(); mesh.setMatrixAt(i, temp.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true; parent.add(mesh); return mesh;
  }
  function wave(x) { return -0.52 + 0.095 * Math.cos(x * 5.2) + 0.025 * Math.sin(x * 10.4); }
  // The wavy junction is a continuous solid, with the anterior face at z = 0.9.
  function section(lower, upper, mat, parent) {
    const shape = new T.Shape(); shape.moveTo(-2.4, lower(-2.4));
    for (let i=1;i<=80;i++) { const x=-2.4+4.8*i/80; shape.lineTo(x,lower(x)); }
    for (let i=80;i>=0;i--) { const x=-2.4+4.8*i/80; shape.lineTo(x,upper(x)); }
    shape.closePath();
    const geom = new T.ExtrudeGeometry(shape,{depth:1.8,bevelEnabled:false,curveSegments:2}); geom.translate(0,0,-0.9);
    const mesh = new T.Mesh(geom,mat); parent.add(mesh); return mesh;
  }
  section(() => -1.1, wave, mDermis, dermis);
  section(wave, () => 0.34, mEpi, epidermis);
  section(() => 0.34, () => 0.61, mEpi, corneum);
  // Deterministic small variation prevents a tiled, manufactured appearance.
  function rnd(n) { const v=Math.sin(n*127.1+12.32)*43758.5453; return v-Math.floor(v); }
  const cells=[], nuclei=[];
  for (let row=0; row<5; row++) {
    const y=-0.42+row*0.15;
    for(let col=0; col<15; col++) {
      const x=-2.25+col*0.32+(row%2)*0.16;
      if(x>2.3 || y<wave(x)+0.04) continue;
      const k=row*31+col, sx=0.158*(0.92+rnd(k)*0.12), sy=(row===0?0.094:0.075)*(0.92+rnd(k+15)*0.12);
      // Cut-facing cell profiles and shallow relief make the arrangement legible.
      cells.push([x,y,0.903,sx,sy,0.055,0,0,(rnd(k+2)-0.5)*0.12]);
      nuclei.push([x+(rnd(k+8)-0.5)*0.035,y,0.96,0.035,0.025,0.012]);
    }
  }
  instances(epidermis,mCell,cells); instances(epidermis,mNucleus,nuclei);
  // Exposed surface profiles are many overlapping, anucleate flattened plates.
  const plates=[];
  for(let row=0;row<7;row++) for(let col=0;col<14;col++) {
    let x=-2.28+col*0.36+(row%2)*0.18; if(x>2.33) continue;
    const k=row*43+col, y=0.36+row*0.037;
    plates.push([x,y,0.916,0.183*(0.91+rnd(k)*0.15),0.014+0.002*rnd(k+10),0.025,0,0,(rnd(k+4)-0.5)*0.025]);
  }
  instances(corneum,mCorn,plates);
  // Overlapping, irregular polygon plates form a continuous fine surface.
  // The same seeded layout is used in both views; disease changes their relief.
  // Batch all the static plates and raised edges of a surface together.
  function surfacePlate(vertices,indices,edges,x,z,w,d,k,damaged) {
    const base=vertices.length/3, count=7, y=0.616+0.004*rnd(k+31);
    vertices.push(x,y,z);
    const angle0=rnd(k+99)*0.6;
    for(let q=0;q<count;q++) {
      const a=angle0+q*Math.PI*2/count, irregular=0.87+rnd(k*13+q)*0.22;
      // One edge rises gently in the affected surface; adjacent plates overlap.
      const raised=damaged && q>=1 && q<=3 ? (0.025+0.035*rnd(k+q*7)) : 0;
      vertices.push(x+Math.cos(a)*w*irregular,y+raised,z+Math.sin(a)*d*irregular);
    }
    for(let q=1;q<=count;q++) indices.push(base,base+q,base+q%count+1);
    // A short, darker edge catches light and remains legible without color.
    if(damaged && k%3===0) {
      edges.push(...vertices.slice((base+2)*3,(base+4)*3));
    }
  }
  function surface(damaged) {
    const vertices=[], indices=[], edges=[];
    for(let iz=0;iz<7;iz++) for(let ix=0;ix<16;ix++) {
      const k=iz*31+ix, x=-2.28+ix*0.30+(iz%2)*0.15,z=-0.81+iz*0.27;
      if(x>2.31) continue;
      surfacePlate(vertices,indices,edges,x,z,0.185,0.165,k,damaged);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,mFlake);
    if (edges.length) {
      const outline=new T.BufferGeometry();
      outline.setAttribute('position',new T.Float32BufferAttribute(edges,3));
      mesh.add(new T.LineSegments(outline,new T.LineBasicMaterial({color:0x8d776e})));
    }
    corneum.add(mesh);
    return mesh;
  }
  const healthySurface=surface(false),caseSurface=surface(true);
  // The right cut face exposes the same staggered shallow plates in depth.
  const sideHealthy=new T.Group(), sideCase=new T.Group(); corneum.add(sideHealthy,sideCase);
  function sideLayer(parent, row, damaged, profiles) {
    const y=0.36+row*0.037;
    for(let j=0;j<8;j++) {
      const z=-0.86+j*0.225+(row%2)*0.10; if(z>0.88) continue;
      const k=row*13+j, h=0.012+(damaged?0.004*rnd(k):0);
      profiles.push([2.402,y+(damaged?(rnd(k+4)-0.5)*0.008:0),z,0.015,h,0.118]);
    }
    for(let j=0;j<(damaged?5:1);j++) {
      const z0=damaged?-0.88+j*0.36:-0.88, z1=damaged?Math.min(0.88,z0+0.32):0.88;
      const points=[]; for(let k=0;k<=6;k++){let z=z0+(z1-z0)*k/6;points.push(new T.Vector3(2.419,y+0.019+(damaged?0.004:0.002)*Math.sin(z*15+row),z));}
      const curve=new T.CatmullRomCurve3(points);
      parent.add(new T.Mesh(new T.TubeGeometry(curve,18,0.0028,5,false),mLipid));
    }
  }
  for(const side of [sideHealthy,sideCase]){
    const profiles=[];
    for(let row=0;row<7;row++)sideLayer(side,row,side===sideCase,profiles);
    instances(side,mCorn,profiles);
  }
  // Thin lamellae run between plate rows; case introduces short discontinuities.
  const healthyLipids=new T.Group(), caseLipids=new T.Group(); corneum.add(healthyLipids,caseLipids);
  function line(parent, pts, mat, radius) {
    const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    const mesh=new T.Mesh(new T.TubeGeometry(curve,Math.max(8,pts.length*3),radius,5,false),mat); parent.add(mesh);
    return curve;
  }
  for(let r=0;r<6;r++) {
    const y=0.379+r*0.037;
    const whole=[]; for(let i=0;i<=48;i++){const x=-2.38+i*4.76/48; whole.push([x,y+0.003*Math.sin(x*13+r),0.948]);}
    line(healthyLipids,whole,mLipid,0.0028);
    for(let s=0;s<7;s++) {
      const start=-2.38+s*0.68, end=Math.min(2.38,start+0.62+(s%3)*0.01), pts=[];
      for(let i=0;i<=7;i++){const x=start+(end-start)*i/7; pts.push([x,y+0.006*Math.sin(x*13+r*2),0.949]);}
      line(caseLipids,pts,mLipid,0.0028);
    }
  }
  // Sensory fibres and separate immune-cell profiles are independent overlays.
  let pulsePath;
  for(let j=0;j<4;j++) {
    const x=-1.75+j*1.14;
    const fibre=line(nerves,[[x,-1.02,0.955],[x+0.12,-0.81,0.955],[x+0.04,-0.59,0.955],[x+0.13,-0.37,0.955]],mNerve,0.012);
    if(j===0)pulsePath=fibre;
    line(nerves,[[x+0.04,-0.59,0.956],[x-0.08,-0.46,0.956],[x-0.1,-0.32,0.956]],mNerve,0.007);
  }
  // A fine vascular loop is present in both views; immune cells are a separate overlay.
  const vessels=new T.Group(); root.add(vessels);
  for(let j=0;j<4;j++) {
    const x=-1.95+j*1.1;
    line(vessels,[[x,-1.02,0.95],[x+0.12,-0.87,0.95],[x+0.15,-0.72,0.95],[x+0.23,-0.69,0.95],[x+0.29,-0.79,0.95],[x+0.32,-1.02,0.95]],mInflam,0.011);
  }
  const pulse=new T.Mesh(ball,mNerve); pulse.scale.set(0.03,0.03,0.018); nerves.add(pulse);
  const immune=[]; for(let i=0;i<18;i++){let x=-2.18+rnd(i+92)*4.36,y=-0.98+rnd(i+132)*0.35; immune.push([x,y,0.96,0.038,0.038,0.018]);}
  instances(inflammation,mInflam,immune);
  const colors={
    light:[0xa27d6d,0xc8a08e,0xe6c1ad,0x6c4d4c,0xead2bb,0xf1ddc7],
    medium:[0x806358,0x987366,0xc29b87,0x513c3c,0xd1af96,0xe2c4a9],
    deep:[0x59443f,0x6f514b,0x9b7669,0x352c30,0xb38d79,0xcba991],
    mono:[0x696969,0x929292,0xbdbdbd,0x4b4b4b,0xd6d6d6,0xeeeeee]
  };
  const anchors={epidermis:[-1.55,-0.04,0.96],corneum:[-1.4,0.53,0.96],keratinocytes:[0.55,-0.14,0.97],lipids:[1.15,0.46,0.97]};
  return {
    update(state) {
      state=state||{};
      const isCase=state.mode!=='healthy' && state.mode!=='control';
      const tone=colors[state.tone]||colors.light, palette=(state.color===false || state.color==='mono' || state.color==='off')?colors.mono:tone;
      [mDermis,mEpi,mCell,mNucleus,mCorn,mFlake].forEach((m,i)=>m.color.setHex(palette[i]));
      mLipid.color.setHex(palette===colors.mono?0x535353:0x695f59);
      mNerve.color.setHex(palette===colors.mono?0xf2f2f2:0xe7ce90);
      mInflam.color.setHex(palette===colors.mono?0xd2d2d2:0xce817c);
      let glass=typeof state.glass==='number'?state.glass:1;
      if(glass>1) glass/=100; glass=Math.max(0.35,Math.min(1,glass));
      // Retain visible anatomy at low shell opacity.
      [mDermis,mEpi].forEach(m=>{m.transparent=glass<0.99;m.opacity=0.68+0.32*glass;m.depthWrite=true;});
      const layer=state.layer||'all', t=typeof state.t==='number'?state.t:1;
      healthySurface.visible=!isCase; caseSurface.visible=isCase;
      sideHealthy.visible=!isCase; sideCase.visible=isCase;
      healthyLipids.visible=!isCase; caseLipids.visible=isCase;
      nerves.visible=(layer==='all'||layer==='sensation');
      vessels.visible=(layer==='all'||layer==='inflammation');
      pulse.visible=isCase && t>=0.75 && nerves.visible;
      const progress=Math.max(0,Math.min(1,(t-0.75)/0.25));
      pulsePath.getPointAt(progress,pulse.position);
      inflammation.visible=isCase && t>=0.75 && (layer==='all'||layer==='inflammation');
      corneum.visible=layer!=='sensation' && layer!=='inflammation' || layer==='all';
      // Surface remains available in the other layers as anatomical context.
      if(layer==='sensation'||layer==='inflammation') corneum.visible=true;
    },
    anchor(id) { const p=anchors[id]||anchors.epidermis; return root.localToWorld(new T.Vector3(p[0],p[1],p[2])); }
  };
}
