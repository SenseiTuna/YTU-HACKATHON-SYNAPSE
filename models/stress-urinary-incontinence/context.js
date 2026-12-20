// Context in the midsagittal section. Anterior is on the left.
// Neighbours stay fixed so movement of the bladder outlet has a visible reference.
export function createPelvicContext(T, root) {
  const group = new T.Group();
  root.add(group);
  const shell = new T.MeshStandardMaterial({color:0x557e84, roughness:.87, transparent:true, opacity:.17, side:T.DoubleSide,depthWrite:false});
  const cortex = new T.MeshStandardMaterial({color:0x78999e,roughness:.79});
  const marrow = new T.MeshStandardMaterial({color:0x465e69,roughness:.85});
  const uterine = new T.MeshStandardMaterial({color:0x8d839f,roughness:.74});
  const endometrium = new T.MeshStandardMaterial({color:0xc3aeb9,roughness:.74});
  const rim = new T.MeshStandardMaterial({color:0x6e9897,roughness:.62});
  const curl = pts => new T.CatmullRomCurve3(pts.map(([x,y,z])=>new T.Vector3(x,y,z)));
  function stroke(points,radius,material,parent=group) {
    const mesh=new T.Mesh(new T.TubeGeometry(curl(points),32,radius,7,false),material);
    parent.add(mesh);return mesh;
  }
  function section(start,curves,material,depth,z,bevel=.04) {
    const shape=new T.Shape();shape.moveTo(...start);
    for (const controls of curves) shape.bezierCurveTo(...controls);
    shape.closePath();
    const mesh=new T.Mesh(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:3,bevelSize:bevel,bevelThickness:bevel,curveSegments:18}),material);
    mesh.position.z=z;group.add(mesh);return mesh;
  }
  // Oblique far surface of the lower abdominal wall, sacral hollow and perineum.
  section([-1.38,1.56],[
    [-1.48,.97,-1.62,.55,-1.60,.01],[-1.55,-.69,-1.40,-1.06,-1.03,-1.34],
    [-.75,-1.54,-.45,-1.51,-.10,-1.51],[.28,-1.51,.63,-1.65,1.02,-1.60],
    [1.50,-1.54,1.76,-1.15,1.80,-.63],[1.88,.04,1.81,1.08,1.52,1.59],
    [1.14,1.46,.64,1.43,.11,1.50],[-.51,1.59,-1.05,1.62,-1.38,1.56]
  ],shell,.32,-.86);
  stroke([[-1.39,1.56,-.49],[-1.48,.89,-.48],[-1.57,.05,-.47],[-1.41,-.70,-.47],[-1.20,-1.03,-.47]],.025,rim);
  // Sectioned sacrum with its inward curvature and tapered coccyx.
  section([1.20,1.40],[
    [1.34,1.58,1.50,1.55,1.59,1.39],[1.83,.87,1.83,.22,1.61,-.36],
    [1.50,-.65,1.38,-.77,1.25,-.91],[1.21,-.96,1.16,-.90,1.18,-.83],
    [1.42,-.37,1.52,.10,1.41,.63],[1.37,.91,1.22,1.19,1.20,1.40]
  ],cortex,.20,-.41);
  for(let i=0;i<4;i++){
    const y=1.18-i*.36,x=[1.39,1.50,1.55,1.53][i];
    stroke([[x-.035,y-.08,-.14],[x+.07,y-.045,-.14],[x+.15,y-.005,-.14]],.015,marrow);
  }
  stroke([[1.24,-.86,-.27],[1.20,-.98,-.26],[1.13,-1.07,-.25]],.044,cortex);
  // Uterine fundus and the narrowing cervix join the upper vaginal canal.
  section([.35,.03],[
    [.33,.26,.45,.42,.37,.67],[.32,.86,.13,.99,.17,1.13],
    [.23,1.31,.53,1.36,.69,1.20],[.88,1.04,.86,.76,.75,.55],
    [.62,.34,.58,.14,.51,-.02],[.47,-.08,.37,-.07,.35,.03]
  ],uterine,.17,-.43);
  stroke([[.42,.02,-.19],[.51,.35,-.19],[.55,.68,-.19],[.44,.95,-.19],[.33,1.09,-.19]],.022,endometrium);
  // Shared pressure pulse. Arrow shape and direction survive desaturation.
  const marks = new T.Group();root.add(marks);
  const markMat=new T.MeshBasicMaterial({color:0xe1ebe8,transparent:true,opacity:.85,depthWrite:false});
  for(let i=-1;i<=1;i++) {
    const x=-.24+i*.33;
    stroke([[x,1.90,.38],[x,1.78,.38],[x,1.62,.38]],.019,markMat,marks);
    const tip=new T.Mesh(new T.ConeGeometry(.072,.115,16),markMat);
    tip.position.set(x,1.58,.38);tip.rotation.z=Math.PI;marks.add(tip);
  }
  return {update({load,glass}) {
    shell.opacity=.08+.23*glass;
    marks.visible=load>.015;
    markMat.opacity=Math.min(.95,load*1.4);
    marks.position.y=.06-.20*load;
  }};
};
