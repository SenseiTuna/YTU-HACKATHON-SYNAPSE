// Patient's flexed arm. The same antecubital sampling site stays attached to the arm.
export function createElbow(T,parent){
  const group=new T.Group();parent.add(group);
  const surface=new T.MeshStandardMaterial({color:0xc59779,roughness:.78});
  const crease=new T.MeshStandardMaterial({color:0x8b6555,roughness:.88});
  const nail=new T.MeshStandardMaterial({color:0xba9486,roughness:.46});
  const scales=new T.MeshStandardMaterial({color:0xd2ba9b,roughness:.93,side:T.DoubleSide});
  const marker=new T.MeshBasicMaterial({color:0xb3e5d4});
  function strand(points,radius,material){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const mesh=new T.Mesh(new T.TubeGeometry(curve,24,radius,7,false),material);group.add(mesh);return mesh;
  }
  const sphere=new T.SphereGeometry(1,26,18);
  function lobe(x,y,z,sx,sy,sz,material,roll=0){
    const mesh=new T.Mesh(sphere,material);mesh.position.set(x,y,z);
    mesh.scale.set(sx,sy,sz);mesh.rotation.z=roll;group.add(mesh);return mesh;
  }
  // Continuous tapered surface, including the brachial and forearm muscle bellies.
  const axis=new T.CatmullRomCurve3([[-2.65,.63,0],[-2.18,.46,.01],[-1.45,.22,.04],[-.70,-.10,.025],[-.18,-.32,0],[.16,-.31,0],[.57,-.11,.01],[1.20,.28,.04],[1.86,.64,.035]].map(p=>new T.Vector3(...p)));
  const widths=[.39,.52,.49,.38,.31,.32,.42,.30,.17],depths=[.42,.55,.47,.39,.34,.32,.35,.25,.17];
  const pos=[],idx=[],n=96,m=48;
  const interpolate=(values,u)=>{const k=Math.min(values.length-2,Math.floor(u*(values.length-1)));const f=u*(values.length-1)-k;return values[k]*(1-f)+values[k+1]*f};
  for(let i=0;i<=n;i++){
    const u=i/n,c=axis.getPoint(u),v=axis.getTangent(u);const len=Math.hypot(v.x,v.y);
    for(let j=0;j<=m;j++){
      const a=j/m*2*Math.PI,s=Math.sin(a),q=Math.cos(a);
      const width=interpolate(widths,u),depth=interpolate(depths,u);
      pos.push(c.x-v.y/len*s*width,c.y+v.x/len*s*width,c.z+q*depth);
      if(i<n&&j<m){const k=i*(m+1)+j;idx.push(k,k+1,k+m+1,k+1,k+m+2,k+m+1);}
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
  surface.side=T.DoubleSide;group.add(new T.Mesh(geo,surface));
  lobe(-2.65,.63,0,.24,.392,.42,surface,-.20);
  lobe(2.11,.79,.045,.41,.235,.13,surface,.47);
  // Fingers sweep out from the palm at different lengths; the thumb branches below.
  for(let i=0;i<4;i++){
    const y=.85+i*.063, x=2.33-i*.036;
    const len=[.37,.51,.55,.45][i];const a=.24+i*.09;
    const cx=x+Math.cos(a)*len*.45,cy=y+Math.sin(a)*len*.45;
    lobe(cx,cy,.04-i*.022,len*.66,.056-i*.002,.060,surface,a);
    lobe(x+Math.cos(a)*len*.95,y+Math.sin(a)*len*.95,.081-i*.022,.067,.034,.013,nail,a);
  }
  lobe(2.16,.59,.12,.25,.078,.077,surface,-.45);
  const site=new T.Vector3(-.04,-.23,.355);
  for(const dy of [-.040,.025]){
    strand([[-.31,-.18+dy,.312],[-.15,-.226+dy,.353],[.01,-.243+dy,.347],[.20,-.207+dy,.319]],.0085,crease);
  }
  const flakes=new T.InstancedMesh(new T.SphereGeometry(1,10,6),scales,43);
  const flake=new T.Object3D();
  for(let i=0;i<flakes.count;i++){
    const angle=i*2.39996,r=Math.sqrt((i+.5)/flakes.count);
    const x=site.x+Math.cos(angle)*r*.30,y=site.y+Math.sin(angle)*r*.13;
    const z=.350-.030*r*r;
    flake.position.set(x,y,z);
    flake.scale.set(.022+(i%4)*.007,.006+(i%3)*.003,.008);
    flake.rotation.z=.55*Math.sin(i*3);
    flake.updateMatrix();
    flakes.setMatrixAt(i,flake.matrix);
  }
  group.add(flakes);
  // Four crop corners orient the user without relying on a color-coded lesion.
  for(const sx of [-1,1])for(const sy of [-1,1]){
    const x=site.x+sx*.39,y=site.y+sy*.23;
    strand([[x-sx*.105,y,.40],[x,y,.40],[x,y-sy*.09,.40]],.0105,marker);
  }
  const colors={light:[0xffcfb4,0xad7f6d,0xdfad98,0xebcbb2],medium:[0xc69776,0x805d50,0xc59783,0xd9b899],deep:[0x79523f,0x553c35,0x9d766a,0xb29988]};
  return {group,site,update(state){
    const col=colors[state.tone]||colors.medium;
    [surface,crease,nail,scales].forEach((m,i)=>m.color.setHex(col[i]));
    flakes.visible=state.mode==='case';
  }};
};
