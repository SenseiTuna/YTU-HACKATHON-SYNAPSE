// Same cut-face coordinates for the lipid gaps and the water trajectories.
export const waterLanes=[-1.28,-.61,.06,.76,1.43];
export function barrierX(lane,row) {
  return waterLanes[lane]+.067*Math.sin(2.49*row+lane*1.41)+.026*Math.sin(4.7*row+.36*lane);
}
// A schematic cutaway: dimensions are visual proportions, not measured tissue thicknesses.
export function createTissue(T, group) {
  const root = new T.Group();
  group.add(root);
  const epidermis = new T.Group(), corneum = new T.Group(), dermis = new T.Group();
  const nerves = new T.Group(), inflammation = new T.Group();
  root.add(dermis, epidermis, corneum, nerves, inflammation);
  function material(color, extra) {
    const m = new T.MeshStandardMaterial(Object.assign({color, roughness: 0.87, metalness: 0.02}, extra || {}));
    return m;
  }
  const mDermis = material(0x876d66), mEpi = material(0xc29b8c), mCell = material(0xe0b6a2);
  const mNucleus = material(0x684e51), mCorn = material(0xe5cbb0), mFlake = material(0xf0d7b8, {side:T.DoubleSide});
  const mSide = material(0xdcc5aa), mCollagen=material(0xb69389);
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
  // A curved basal row follows the dermal papillae. Cell profiles flatten
  // progressively through the spinous and granular layers toward the surface.
  const nuclei=[],granules=[],vertices=[],faces=[],pigment=[];
  const levels=[0,.22,.46,.665,.823,.93,1];
  const cellY=(x,f)=>wave(x)*(1-f)+.34*f+.015*Math.sin(11*x+9*f)*Math.sin(Math.PI*f);
  const columns=[30,23,19,17,15,13];
  // Both lateral faces use the local height of the same basement membrane.
  for(const side of [-1,0,1])for(let row=0;row<6;row++){
    const span=side?1.8:4.8;
    const count=Math.round(columns[row]*span/4.8), width=span/count;
    const faceY=side?(_,f)=>cellY(2.4*side,f):cellY;
    const place=(x,y,z)=>side?[side*(2.4+z-.9),y,-side*x]:[x,y,z];
    const edge=i=>-span/2+width*(i+(i===0||i===count?0:.24*(rnd(i+row*37)-.5)+.21*(row%2)));
    for(let col=0;col<count;col++){
      const key=41*row+col,left=edge(col),right=edge(col+1), x=(left+right)*.5;
      const y0=levels[row],y1=levels[row+1],f=(y0+y1)/2;
      const y=faceY(x,f), rx=(right-left)*.487, ry=(y1-y0)*.486;
      const depth=.039+.042*rnd(key+7), n=16,b=vertices.length/3;
      // Rounded polygonal keratinocytes are batched into one indexed surface.
      for(let band=0;band<=5;band++){
        const u=band/5, radius=Math.sin(u*Math.PI*.5), z=.90+depth*Math.cos(u*Math.PI*.5);
        for(let i=0;i<n;i++){
          const a=i*Math.PI*2/n, power=v=>Math.sign(v)*Math.abs(v)**.57;
          const qx=x+rx*radius*power(Math.cos(a))+.012*radius*Math.sin(a+key);
          const qy=faceY(qx,f+ry*radius*power(Math.sin(a)));
          const tint=.76+.22*rnd(key+11)+.045*row-.08*radius**4;
          vertices.push(...place(qx,qy,z));pigment.push(tint,tint,tint);
          if(band<5){const j=b+band*n+i,k=b+band*n+(i+1)%n;faces.push(j,j+n,k,k,j+n,k+n);}
        }
      }
      if(row<6){
        const angle=Math.atan((faceY(x+.025,f)-faceY(x-.025,f))/.05);
        nuclei.push([...place(x,y,.905+depth),row===0?.032:.046,row===0?.047:row===5?.009:row===4?.016:.029,.010,0,side*Math.PI/2,angle]);
      }
      if(row>=4)for(let i=0;i<6;i++){
        const gx=x+rx*(rnd(key*18+i)*1.58-.79);
        granules.push([...place(gx,faceY(gx,f+ry*(rnd(key*11+i)-.5)),.911+depth),.009,.006,.005,0,side*Math.PI/2]);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(pigment,3));
  geometry.setIndex(faces);geometry.computeVertexNormals();mCell.vertexColors=true;
  const viable=new T.Mesh(geometry,mCell);viable.name='Basal, spinous and granular keratinocytes';epidermis.add(viable);
  instances(epidermis,mNucleus,nuclei);
  instances(epidermis,mNucleus,granules).name='Keratohyalin granules';
  // Front cut shows overlapping corneocytes. Water follows a tortuous route
  // through the intercellular space rather than rising through the plate centres.
  const lamella=(x,row,damaged)=>.343+row*.038+.004*Math.sin(x*9+row*.39)
    +(damaged?.008*Math.sin(x*12+row*.92):0);
  function stratify(damaged){
    const sheets=new T.Group();corneum.add(sheets);
    const xyz=[],idx=[],rgb=[];
    for(let row=0;row<7;row++){
      const stride=.347;
      for(let i=-1;i<15;i++){
        const k=i+row*48, x=-2.4+stride*(i+.5+.5*(row%2));
        const lo=Math.max(-2.4,x-.171),hi=Math.min(2.4,x+.171);
        if(lo>=hi)continue;
        const start=xyz.length/3;
        for(let j=0;j<=10;j++){
          const t=j/10,u=lo+(hi-lo)*t;
          const relief=(damaged?.010:.002)*Math.sin(6*t+k);
          const h=.014*(.84+.14*rnd(k+4))*(.21+.79*Math.sin(t*Math.PI)**.31);
          const y=(lamella(u,row,damaged)+lamella(u,row+1,damaged))*.5+relief*(damaged?.48:.23);
          for(let a=0;a<8;a++){
            const theta=a*Math.PI/4;
            xyz.push(u,y+h*Math.cos(theta),.911+.042*Math.sin(theta));
            const shade=.87+.12*rnd(k*38)+.048*Math.sin(8*t);
            rgb.push(shade,shade,shade);
            if(j<10){const h0=start+j*8+a,h1=start+j*8+(a+1)%8;idx.push(h0,h1,h0+8,h1,h1+8,h0+8);}
          }
        }
      }
    }
    const plates=new T.BufferGeometry();plates.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    plates.setAttribute('color',new T.Float32BufferAttribute(rgb,3));plates.setIndex(idx);plates.computeVertexNormals();
    mCorn.vertexColors=true;
    const mesh=new T.Mesh(plates,mCorn);mesh.name='Flattened anucleate corneocytes';sheets.add(mesh);
    return sheets;
  }
  const intactPlates=stratify(false), disruptedPlates=stratify(true);
  // Overlapping, irregular polygon plates form a continuous fine surface.
  // The same seeded layout is used in both views; disease changes their relief.
  // Batch all the static plates and raised edges of a surface together.
  function surfacePlate(vertices,indices,edges,x,z,w,d,k,damaged) {
    const base=vertices.length/3, count=7, y=0.615+0.007*rnd(k+31);
    vertices.push(x,y,z);
    const angle0=rnd(k+99)*0.6;
    for(let q=0;q<count;q++) {
      const a=angle0+q*Math.PI*2/count, irregular=0.87+rnd(k*13+q)*0.22;
      // One edge rises gently in the affected surface; adjacent plates overlap.
      const lift=damaged ? .026+.073*rnd(k) : .005;
      const raised=lift*Math.max(0,Math.sin(a+1.8*Math.sin(k)))**2;

      vertices.push(Math.max(-2.4,Math.min(2.4,x+Math.cos(a)*w*irregular)),y+raised,
        Math.max(-.9,Math.min(.9,z+Math.sin(a)*d*irregular)));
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
    instances(side,mSide,profiles);
  }
  // Thin lamellae run between plate rows; case introduces short discontinuities.
  const healthyLipids=new T.Group(), caseLipids=new T.Group(); corneum.add(healthyLipids,caseLipids);
  function line(parent, pts, mat, radius) {
    const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    const mesh=new T.Mesh(new T.TubeGeometry(curve,Math.max(8,pts.length*3),radius,5,false),mat); parent.add(mesh);
    return curve;
  }
  // Lipid lamellae seal the spaces between corneocytes. Discontinuities
  // wander around successive cells rather than forming a straight pore.
  for(let row=1;row<7;row++){
    for(const damaged of [false,true]){
      const parent=damaged?caseLipids:healthyLipids;
      const gaps=damaged?waterLanes.map((x,i)=>barrierX(i,row)):[];
      const lo=[-2.39,...gaps.map(x=>x+.057)];
      const hi=[...gaps.map(x=>x-.057),2.39];
      lo.forEach((a,i)=>{
        const n=Math.ceil((hi[i]-a)*19);
        const path=Array.from({length:n+1},(_,k)=>{
          const x=a+(hi[i]-a)*k/n;
          return [x,lamella(x,row,damaged),.954];
        });
        line(parent,path,mLipid,damaged?.0041:.0055);
      });
    }
  }
  // Fine collagen bundles in the papillary dermis follow the basal contour.
  for(let i=0;i<30;i++){
    const x0=-2.36+rnd(3*i)*3.88,y0=.10+.78*rnd(i*3+1);
    const pts=Array.from({length:13},(_,k)=>{
      const x=x0+.8*k/12;
      const y=wave(x)-.041;
      return [x,y+(-1.03-y)*y0+.021*Math.sin(i+1.37*k),.914];
    });
    line(dermis,pts,mCollagen,.004+.005*rnd(i*5));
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
  instances(inflammation,mNucleus,immune.map(([x,y])=>[x+.005,y,.978,.021,.019,.009]));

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
      mSide.color.copy(mCorn.color);
      mCollagen.color.copy(mDermis.color).multiplyScalar(1.64);
      mLipid.color.setHex(palette===colors.mono?0x535353:0x956737);
      mNerve.color.setHex(palette===colors.mono?0xf2f2f2:0xe7ce90);
      mInflam.color.setHex(palette===colors.mono?0xd2d2d2:0xce817c);
      let glass=typeof state.glass==='number'?state.glass:1;
      if(glass>1) glass/=100; glass=Math.max(0.35,Math.min(1,glass));
      // Retain visible anatomy at low shell opacity.
      [mDermis,mEpi].forEach(m=>{m.transparent=glass<0.99;m.opacity=0.68+0.32*glass;m.depthWrite=true;});
      const layer=state.layer||'all', t=typeof state.t==='number'?state.t:1;
      intactPlates.visible=!isCase;disruptedPlates.visible=isCase;
      healthySurface.visible=!isCase; caseSurface.visible=isCase;
      sideHealthy.visible=!isCase; sideCase.visible=isCase;
      healthyLipids.visible=!isCase; caseLipids.visible=isCase;
      nerves.visible=(layer==='all'||layer==='sensation');
      vessels.visible=(layer==='all'||layer==='inflammation');
      pulse.visible=isCase && t>=0.75 && nerves.visible;
      const progress=Math.max(0,Math.min(1,(t-0.75)/0.25));
      pulsePath.getPointAt(1-progress,pulse.position);
      inflammation.visible=isCase && t>=0.75 && (layer==='all'||layer==='inflammation');
      corneum.visible=layer!=='sensation' && layer!=='inflammation' || layer==='all';
      // Surface remains available in the other layers as anatomical context.
      if(layer==='sensation'||layer==='inflammation') corneum.visible=true;
    },
    anchor(id) { const p=anchors[id]||anchors.epidermis; return root.localToWorld(new T.Vector3(p[0],p[1],p[2])); }
  };
}
