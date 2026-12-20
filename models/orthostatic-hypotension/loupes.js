// Circular magnifications of the calf venous bed and cerebral arterial bed.
// The two viewports share the whole-body clock, projection, and response.
export function createVascularLoupes(T, renderer) {
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(0, 1, 1, 0, .01, 1000);
  camera.position.z = 400;
  scene.add(new T.AmbientLight(0xffffff, 1.15));
  const key = new T.DirectionalLight(0xffefe5, 2.4);
  key.position.set(-2, 3, 7);
  scene.add(key);
  const ink = (color) => new T.MeshBasicMaterial({color, side:T.DoubleSide});
  const tissue = (color) => new T.MeshStandardMaterial({color, roughness:.65, side:T.DoubleSide});
  const outline = ink(0x7ea8b0), backdrop = ink(0x0d1a24);
  const blood = tissue(0xe47773), veinWall = tissue(0x8497bf), innerWall = tissue(0x465d89);
  const cortex = tissue(0x778888), resting = tissue(0x536b71), perfused = tissue(0xe7a8a0);
  const guideMaterial = new T.LineBasicMaterial({color:0x789a9e, transparent:true, opacity:.85});
  const vector = (x,y,z=0) => new T.Vector3(x,y,z);
  function mesh(group, geometry, material, x=0, y=0, z=0) {
    const item = new T.Mesh(geometry,material);
    group.add(item); item.position.set(x,y,z); return item;
  }
  function stroke(group, points, width, material) {
    const path=new T.CatmullRomCurve3(points.map(p=>vector(...p)));
    return {mesh:mesh(group,new T.TubeGeometry(path,18,width,6,false),material),path};
  }
  function loupe() {
    const g = new T.Group();
    scene.add(g);
    mesh(g,new T.CircleGeometry(1,72),backdrop,0,0,-.5);
    mesh(g,new T.RingGeometry(.977,1,72),outline,0,0,-.48);
    const line=new T.Line(new T.BufferGeometry().setFromPoints([vector(0,0),vector(0,0)]),guideMaterial);
    line.frustumCulled=false;scene.add(line);
    const pin=mesh(scene,new T.RingGeometry(2,3.4,24),outline);
    return {g,line,pin};
  }
  const calf=loupe(), brain=loupe();
  // A biconcave section revolved around the short axis provides the central depression
  // visible in edge and oblique views, including in monochrome.
  const cellProfile=[[0,.12],[.36,.14],[.62,.28],[.82,.34],[.97,.24],[1,0],[.97,-.24],[.82,-.34],[.62,-.28],[.36,-.14],[0,-.12]];
  const cellGeometry=new T.LatheGeometry(cellProfile.map(p=>new T.Vector2(...p)),20);
  const bed=new T.Group(); calf.g.add(bed);
  const wallShape=new T.PlaneGeometry(2,1.43,20,18);
  const pos=wallShape.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), y=pos.getY(i);
    pos.setXYZ(i,x*(1-.09*y*y),y,-.15-.18*Math.sqrt(Math.max(0,1-x*x)));
  }
  wallShape.computeVertexNormals();
  mesh(bed,wallShape,innerWall);
  for(const side of [-1,1]){
    const rim=stroke(bed,[[side*.95,-.72,-.1],[side,0,-.1],[side*.95,.72,-.1]],.065,veinWall);
    rim.mesh.scale.z=.55;
  }
  const cells=[];
  // Equal concentration at equal lumen width. Swollen beds have a larger capacity.
  for(let row=0;row<4;row++)for(let lane=0;lane<5;lane++){
    const item=mesh(calf.g,cellGeometry,blood);
    item.scale.setScalar(.115);
    cells.push({item,lane,row});
  }
  const hemiShape=new T.Shape();
  hemiShape.moveTo(-.78,-.12);
  hemiShape.bezierCurveTo(-.9,.33,-.54,.65,-.12,.65);
  hemiShape.bezierCurveTo(.30,.75,.81,.46,.83,.05);
  hemiShape.bezierCurveTo(.86,-.23,.60,-.43,.34,-.43);
  hemiShape.bezierCurveTo(.15,-.65,-.07,-.56,-.17,-.42);
  hemiShape.bezierCurveTo(-.45,-.51,-.72,-.39,-.78,-.12);
  mesh(brain.g,new T.ExtrudeGeometry(hemiShape,{depth:.11,bevelEnabled:true,bevelSegments:2,bevelSize:.035,bevelThickness:.035}),cortex,0,0,-.3);
  const groove=tissue(0x53676d);
  for(let i=0;i<5;i++){
    const x=-.57+i*.25, y=.40+.1*Math.sin(i);
    stroke(brain.g,[[x,y,-.09],[x+.09,y-.13,-.09],[x+.05,y-.25,-.09],[x+.11,y-.32,-.09]],.016,groove);
  }
  const branchPaths=[
    [[-.12,-.77],[-.13,-.49],[-.04,-.24],[.02,-.02]],
    [[.02,-.02],[-.15,.05],[-.36,.14],[-.60,.21]],
    [[-.36,.14],[-.39,.30],[-.50,.43]],
    [[.02,-.02],[.11,.16],[.07,.35],[.13,.54]],
    [[.11,.16],[.33,.30],[.49,.42]],
    [[.02,-.02],[.33,.01],[.56,.08],[.70,.18]],
    [[.33,.01],[.45,-.16],[.56,-.20]]
  ];
  const paths=branchPaths.map((pts,i)=>{
    const points=pts.map(([x,y])=>[x,y,.07]);
    stroke(brain.g,points,i===0?.06:.036,resting);
    const active=stroke(brain.g,points,i===0?.045:.028,perfused);
    active.mesh.position.z=.034;
    const cell=mesh(brain.g,cellGeometry,blood);
    cell.scale.setScalar(i===0?.08:.057);
    return {active,cell};
  });
  // Match each daughter to the arc-length position of the shared branch point.
  const feeder = [null,null,[1,2],null,[3,1],null,[5,1]].map(link=>{
    if(!link)return null;
    const [parent,knot]=link, lengths=paths[parent].active.path.getLengths(300);
    return {parent,at:lengths[knot*100]/lengths[300]};
  });
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
  function place(lens, anchor, x, y, radius, height) {
    // Coordinates are CSS pixels. The guide ends at the real projected body surface.
    const ay=height-anchor.y, ax=anchor.x;
    lens.g.position.set(x,y,0);lens.g.scale.setScalar(radius);
    const dx=ax-x,dy=ay-y,d=Math.max(1,Math.hypot(dx,dy));
    const a=lens.line.geometry.attributes.position;
    a.setXYZ(0,ax,ay,-2);a.setXYZ(1,x+radius*dx/d,y+radius*dy/d,-2);a.needsUpdate=true;
    lens.pin.position.set(ax,ay,1);
  }
  return function drawInsets({t,mode,w,h,project,flow,distance,pooling}) {
    if(t<=.43)return;
    const a=project('calf'), b=project('brain');
    if(!a||!b)return;
    const fade=smooth(.43,.54,t);
    const r=Math.min(w*.175,h*.183)*fade;
    if(r<3)return;
    camera.left=0;camera.right=w;camera.bottom=0;camera.top=h;camera.updateProjectionMatrix();
    place(calf,a,w*.22,h*.32,r,h);
    place(brain,b,w*.78,h*.73,r,h);
    const half=.24+.42*pooling;
    bed.scale.x=half;
    cells.forEach(({item,lane,row})=>{
      const xn=(lane-2)*Math.min(.216,half-.136);
      item.visible=Math.abs(lane-2)*.216<half-.075;
      const phase=(distance*2.5+row/4+(lane%2)*.09)%1;
      item.position.set(xn+.015*Math.sin(phase*6+lane),-.65+1.30*phase,.04);
      item.rotation.set(.61+.22*Math.sin(phase*6+row),0,(lane-2)*.22);
    });
    const filled=[];
    paths.forEach(({active,cell},i)=>{
      // No isolated perfused segment beyond the visible front of its feeder.
      const link=feeder[i];
      const demand=i===0?1:clamp((flow-.13)*1.45-(i%3)*.065,.12,1);
      const extent=link?clamp((filled[link.parent]-link.at)/(1-link.at)):demand;
      const total=active.mesh.geometry.index.count, n=Math.floor(total*extent/36)*36;
      filled[i]=n/total;
      active.mesh.geometry.setDrawRange(0,n);
      const u=(distance*(i===0?3.1:2.2)+i*.21)%1;
      cell.visible=u<filled[i];
      cell.position.copy(active.path.getPointAt(u));cell.position.z=.16;
      cell.rotation.set(.67,0,u*1.8);
    });
    renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,camera);renderer.autoClear=true;
  };
}
