import * as THREE from 'three';

export function createEye(canvas) {
    const R = new THREE.WebGLRenderer({canvas:canvas,alpha:true,antialias:true});
    R.setPixelRatio(Math.min(devicePixelRatio||1,2)); R.setClearColor(0x000000,0);
    const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(27,1,.1,100);
    camera.position.set(-.15,2.15,9.3); camera.lookAt(0,0,0);
    scene.add(new THREE.HemisphereLight(0xc2ffef,0x192043,2.2));
    const light=new THREE.DirectionalLight(0xe0faff,2.5);light.position.set(-3,5,6);scene.add(light);
    const root=new THREE.Group(); scene.add(root);
    const anatomy=new THREE.Group(), rays=new THREE.Group();root.add(anatomy,rays);
    const mat=(c,op=1)=>new THREE.MeshPhysicalMaterial({color:c,transparent:op<1,opacity:op,roughness:.28,metalness:.12,side:THREE.DoubleSide,depthWrite:op===1});
    const colors={globe:0x81c9c2,retina:0x9f89db,cornea:0x99e9ee,lens:0x7ee2d3};
    const materials={globe:mat(colors.globe,.25),retina:mat(colors.retina,.85),cornea:mat(colors.cornea,.48),lens:mat(colors.lens,.62),iris:mat(0x46a6b3,.95), corrective:mat(0x8de1ff,.42), rim:mat(0xa6e0d5,.95), vessel:mat(0xd4b4ec,.9)};
    materials.retina.roughness=.82;
    let meshes={}, lastMode='', width=0, height=0;
    // Horizontal section. Posterior is +X, nasal is -Y. Only the posterior
    // wall moves in the axial comparison, so the limbus stays put.
    const center=-.09, limbus=.80, edge=Math.PI-Math.asin(limbus/1.38);
    const sag=center+1.62*Math.cos(edge)+1.79;
    const curvature=(limbus**2+sag**2)/(2*sag);
    const dome=r=>-1.79+curvature-Math.sqrt(curvature**2-r**2);
    function surface(profile,start,end){
      const positions=[],indices=[],nx=64,na=48;
      for(let i=0;i<=nx;i++){
        const [x,r]=profile(start+(end-start)*i/nx);
        for(let j=0;j<=na;j++){
          const a=Math.PI*j/na;
          positions.push(x,r*Math.cos(a),-r*Math.sin(a));
        }
      }
      for(let i=0;i<nx;i++)for(let j=0;j<na;j++){let a=i*(na+1)+j,b=a+na+1;indices.push(a,b,a+1,b,b+1,a+1);}
      let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
    }
    function add(g,m,key,x=0){let o=new THREE.Mesh(g,m);o.position.x=x;anatomy.add(o);if(key)meshes[key]=o;return o;}
    function build(mode){
      while(anatomy.children.length){let o=anatomy.children.pop();o.parent=null;o.geometry.dispose();}
      meshes={};
      const rx=mode==='healthy'?1.62:2.28;
      const wall=u=>[center+(u<Math.PI/2?rx:1.62)*Math.cos(u),1.38*Math.sin(u)];
      const retina=u=>[center+(u<Math.PI/2?rx-.06:1.56)*Math.cos(u),1.31*Math.sin(u)];
      add(surface(wall,0,edge),materials.globe,'globe');
      add(surface(retina,0,2.075),materials.retina,'retina');
      // The cornea meets the sclera at the limbus, anterior to the iris.
      add(surface(r=>[dome(r),r],limbus,0),materials.cornea,'cornea');
      const lens=add(new THREE.SphereGeometry(1,48,32),materials.lens,'lens');
      lens.position.set(-.99,0,0);lens.scale.set(.22,.59,.59);
      const iris=add(new THREE.RingGeometry(.54,.96,64,1,-Math.PI/2,Math.PI),materials.iris);
      iris.rotation.y=Math.PI/2;iris.position.x=-1.24;
      function tube(points,radius,material){
        return add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),64,radius,12,false),material);
      }
      for(const sign of [-1,1]){
        const pts=Array.from({length:65},(_,i)=>{
          const [x,r]=wall(edge*i/64);
          return new THREE.Vector3(x,sign*r,0);
        });
        tube(pts,.018,materials.rim);
        tube(Array.from({length:33},(_,i)=>{
          const r=limbus*i/32;
          return new THREE.Vector3(dome(r),sign*r,0);
        }),.012,materials.cornea);
      }
      // The nerve and vascular arcades share a nasal disc, clear of the focal spot.
      const disc=-.285;
      const fundus=(a,b)=>new THREE.Vector3(center+(rx-.065)*Math.cos(a)*Math.cos(b),
        1.305*Math.sin(a),-1.305*Math.cos(a)*Math.sin(b));
      const origin=fundus(disc,.048);
      tube([origin,origin.clone().add(new THREE.Vector3(.20,-.07,-.01)),
        origin.clone().add(new THREE.Vector3(.57,-.22,-.05))],.146,materials.globe);
      const head=add(new THREE.SphereGeometry(1,32,16),materials.rim);
      head.position.copy(origin);head.scale.set(.058,.125,.114);
      for(const sign of [-1,1]) for(const k of [0,1]){
        const pts=Array.from({length:41},(_,i)=>{
          const t=i/40;
          const sweep=(sign>0?.94:.49)-.21*k;
          return fundus(disc+sign*sweep*Math.sin(2.31*t),.048+t*(1.15+.30*k));
        });
        tube(pts,.012,materials.vessel);
      }
      if(mode==='corrected'){
        // Thin in the center and thicker at the edge: a biconcave lens in section.
        const radius=.76, half=r=>.025+.13*(r/radius)**2;
        for(const side of [-1,1]){
          add(surface(r=>[-2.12+side*half(r),r],0,radius),materials.corrective);
        }
        add(surface(x=>[-2.12+x,radius],-half(radius),half(radius)),materials.corrective);
        // The exposed section joins both refracting faces into a single lens.
        const section=new THREE.Shape();
        section.moveTo(-half(radius),-radius);
        section.quadraticCurveTo(.105,0,-half(radius),radius);
        section.lineTo(half(radius),radius);
        section.quadraticCurveTo(-.105,0,half(radius),-radius);
        section.closePath();
        add(new THREE.ShapeGeometry(section,32),materials.corrective,null,-2.12);
      }
    }
    // Five light paths, each with up to five straight segments. Reuse the
    // buffers on every frame, including while scrubbing or changing lenses.
    const lightPaths=new THREE.InstancedMesh(
      new THREE.CylinderGeometry(.009,.009,1,6),
      new THREE.MeshBasicMaterial(),25
    );
    lightPaths.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    lightPaths.frustumCulled=false;
    const segment=new THREE.Object3D();
    const focalSpot=new THREE.Mesh(new THREE.SphereGeometry(.045,16,12),new THREE.MeshBasicMaterial());
    const retinalSpot=new THREE.Mesh(new THREE.RingGeometry(.65,1,32),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
    retinalSpot.rotation.y=Math.PI/2;
    rays.add(lightPaths,focalSpot,retinalSpot);
    function clearRays(){
      lightPaths.dispose();
      for (const part of rays.children) { part.geometry.dispose();part.material.dispose(); }
    }
    function drawRays(mode,t,color){
      let count=0;
      lightPaths.material.color.setHex(color?0xbaffd5:0xffffff);
      const focus=mode==='corrected'?2.13:1.47,ret=mode==='healthy'?1.47:2.13;
      // The opening approach occupies the first fifth; the light then advances through the eye.
      let end=t<.2?-3.05:t<.55?-3.05+(t-.2)/.35*2.06:t<.85?-.99+(t-.55)/.30*2.46:1.47+Math.min(1,(t-.85)/.15)*.66;
      // First-order optics in illustrative scene units. A ray has height and slope.
      const cornealPower = .20;
      const lensPower = 1 / 2.46 - cornealPower / (1 - .69 * cornealPower);
      function trace(height, slope) {
        const corneaHeight = height + .44 * slope;
        const refractedSlope = slope - cornealPower * corneaHeight;
        const lensHeight = corneaHeight + .69 * refractedSlope;
        const exitSlope = refractedSlope - lensPower * lensHeight;
        return {corneaHeight, lensHeight, retinalHeight:lensHeight + (ret + .99) * exitSlope};
      }
      const parallel = trace(1, 0).retinalHeight;
      const correction = mode === 'corrected' ? -parallel / (trace(1, 1).retinalHeight - parallel) : 0;
      [-.48,-.24,0,.24,.48].forEach(h=>{
        const ray = trace(h, h * correction);
        // Draw the paraxial bend on the curved surface instead of the reference plane.
        let xCor=dome(h);
        for(let i=0;i<5;i++)xCor=dome(h+(xCor+2.12)*h*correction);
        let points=[[-3.05,h],[-2.12,h],[xCor,h+(xCor+2.12)*h*correction],[-.99,ray.lensHeight],[focus,0]];
        if(ret>focus+1e-6) points.push([ret,ray.retinalHeight]);
        for(let j=1;j<points.length;j++){
          const [x,y]=points[j-1], [nextX,nextY]=points[j];
          const dx=Math.min(end,nextX)-x;
          if(dx<=0)break;
          const dy=dx*(nextY-y)/(nextX-x);
          segment.position.set(x+dx/2,y+dy/2,.12);
          segment.rotation.z=Math.atan2(dy,dx)-Math.PI/2;
          segment.scale.y=Math.hypot(dx,dy);
          segment.updateMatrix();
          lightPaths.setMatrixAt(count++,segment.matrix);
        }
      });
      lightPaths.count=count;
      lightPaths.instanceMatrix.needsUpdate=true;
      focalSpot.visible=end>=focus-.01;
      focalSpot.position.set(focus,0,.12);
      retinalSpot.visible=end>=ret-.015;
      retinalSpot.position.set(ret-.02,0,.13);
      retinalSpot.scale.setScalar(mode==='case'?.08:.035);
      retinalSpot.material.color.setHex(color?0xcaffdd:0xffffff);
    }

    return {draw:function(opts){opts=opts||{};let mode=opts.mode||'case',color=opts.color!==false;if(mode!==lastMode){build(mode);lastMode=mode;}
      Object.keys(colors).forEach(k=>{materials[k].color.setHex(color?colors[k]:0xbbbbbb);materials[k].emissive.setHex(opts.structure===k?0x2c5550:0);});
      materials.iris.color.setHex(color?0x46a6b3:0xaaaaaa);materials.corrective.color.setHex(color?0x8de1ff:0xbbbbbb);materials.rim.color.setHex(color?0xa6e0d5:0xdddddd);materials.vessel.color.setHex(color?0xd4b4ec:0xcccccc);
      materials.globe.opacity=.08+.42*(opts.glass==null?.5:opts.glass);
      canvas.style.filter=color?'none':'grayscale(1)';
      drawRays(mode,opts.t==null?1:opts.t,color);
      const w=canvas.clientWidth||600,h=canvas.clientHeight||400;
      if (w!==width || h!==height) {
        width=w; height=h;
        R.setSize(w,h,false);
        camera.aspect=w/h;
        camera.position.z=9.3*Math.max(1,1.05/camera.aspect);
        camera.lookAt(0,0,0);
        camera.updateProjectionMatrix();
      }
      root.rotation.y=opts.yaw||0;root.scale.setScalar((opts.zoom||1)*(.82+.18*Math.min(1,(opts.t==null?1:opts.t)/.2))); root.position.y=-(opts.pan||0)*.008;
      R.render(scene,camera);
      let m=meshes[opts.structure],v; if(!m)return null;const rx=mode==='healthy'?1.62:2.28;
      const anchors={
        retina:[center+(rx-.06)*Math.cos(.43),1.31*Math.sin(.43),0],
        globe:[center+rx*Math.cos(.86),1.38*Math.sin(.86),0],
        cornea:[dome(.38),.38,0],lens:[-.99,.52,0]
      };
      v=new THREE.Vector3(...anchors[opts.structure]);root.localToWorld(v);v.project(camera);return {x:(v.x+1)*w/2,y:(1-v.y)*h/2};
    },dispose:function(){
      clearRays();
      anatomy.children.forEach(o=>o.geometry.dispose());
      Object.values(materials).forEach(m=>m.dispose());
      R.dispose();
    }};
}
