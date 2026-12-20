import * as T from 'three';

// Original dissection in model coordinates. +Z anterior, patient's right on the left.
// Topography: Endotext NBK285554, NBK285564 and PMCID PMC3552675.
// The reference and the case share this anatomy. No fixed goitre or gland shrinkage.
const {sin,cos,pow,sqrt,abs,PI,exp} = Math;
const tau=2*PI;
const sat=x=>Math.max(0,Math.min(1,x));
const V=T.Vector3;
const lerp=(a,b,t)=>a+(b-a)*t;
const bell=x=>exp(-x*x);

// A mipmapped pigmentation field for each tissue. Fibres run with the muscle,
// small lobules sit under the thyroid capsule. No imported texture or scan.
function tissueMap(kind) {
  const side=128;
  let seed=24263;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const field=Float32Array.from({length:side*side},()=>random()-.5);
  const sample=(x,y,n)=>field[((x+n)%n)+side*((y+n)%n)];
  const noise=(x,y,n)=>{
    const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
    return lerp(lerp(sample(i,j,n),sample(i+1,j,n),a),
      lerp(sample(i,j+1,n),sample(i+1,j+1,n),a),b);
  };
  function lobule(u,v) {
    const n=10, x=u*n,y=v*n;
    let d1=2,d2=2;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++) {
      const i=Math.floor(x)+a,j=Math.floor(y)+b;
      const dx=i+.5+.84*sample(i,j,n)-x, dy=j+.5+.84*sample(j,i+3,n)-y;
      const d=dx*dx+dy*dy;
      if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;
    }
    return (1-sat(1.9*d1))*.18-.14*bell((d2-d1)*13);
  }
  const data=new Uint8Array(side*side*4);
  for(let y=0;y<side;y++)for(let x=0;x<side;x++) {
    const i=y*side+x,u=x/side,v=y/side;
    let tone=.80+.19*field[i]+.13*noise(u*24,v*24,24);
    if(kind==='gland')tone+=lobule(u,v)-.05+.19*noise(u*5,v*5,5);
    if(kind==='muscle'){
      const f=x+1.1*sin(v*tau+sin(tau*u));
      tone+=.24*noise(f,2*v,128)+.11*cos(f*tau*27/side);
    }
    data.fill(Math.round(255*sat(tone)),4*i,4*i+3);
    data[i*4+3]=255;
  }
  const map=new T.DataTexture(data,side,side);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

function surface(name,kind) {
  const xyz=[],colors=[],triangles=[],uv=[];
  const color=new T.Color();
  // A row interpolates around the circumference of a section. Tubular surfaces
  // share their seam vertices. Open sheets include both ends of the row.
  function grid(cols,rows,tint,point,closed=true) {
    const stride=closed?cols:cols+1,base=xyz.length/3;
    color.setHex(tint);
    for(let j=0;j<=rows;j++)for(let i=0;i<stride;i++) {
      const u=i/cols,v=j/rows;
      const [x,y,z,light=1,tx=x+z*.47,ty=y-z*.23]=point(u,v);
      xyz.push(x,y,z);
      colors.push(light*color.r,light*color.g,light*color.b);
      uv.push(tx,ty);
      if(j>0&&i<cols) {
        const a=base+(j-1)*stride+i,b=base+(j-1)*stride+(i+1)%stride;
        triangles.push(a,b,a+stride,b,b+stride,a+stride);
      }
    }
  }
  function mesh(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(triangles);
    g.computeVertexNormals();
    const map=kind?tissueMap(kind):null;
    const m=new T.MeshStandardMaterial({
      vertexColors:true,side:T.DoubleSide,map,
      roughness:kind==='gland'?.45:kind==='muscle'?.68:.56,
      bumpMap:kind==='gland'?map:null,bumpScale:.012
    });
    if(map)m.addEventListener('dispose',()=>map.dispose());
    const obj=new T.Mesh(g,m);
    obj.name=name;
    return obj;
  }
  return {grid,mesh};
}

function vessel(batch,points,r1,r2,color,segments=14,sides=7) {
  const curve=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
  const frames=curve.computeFrenetFrames(segments,false);
  const line=curve.getSpacedPoints(segments);
  batch.grid(sides,segments,color,(u,v)=>{
    const i=Math.round(v*segments);
    const d=lerp(r1,r2,v);
    const p=line[i].clone().addScaledVector(frames.normals[i],cos(tau*u)*d)
      .addScaledVector(frames.binormals[i],sin(tau*u)*d);
    return [p.x,p.y,p.z,1-.09*sin(11*v)];
  });
}

// y=0.22, 0.01, -0.20, ... The anterior arch of the cricoid is just
// above the first tracheal cartilage. The tracheal rings are open posteriorly.
function airway(m) {
  m.grid(32,14,0x8b8f88,(u,v)=>{
    const y=-2.02+v*2.5;
    return [.391*sin(tau*u),y,.115+.347*cos(tau*u),.78];
  });
  for(let i=0;i<11;i++) {
    const cy=.22-i*.213;
    m.grid(36,10,0xb0c3ba,(u,v)=>{
      const a=(u-.5)*5.1, b=tau*v;
      const r=.395+.041*cos(b)+.008*sin(i+3*a);
      const y=cy+sin(b)*(.075+.006*cos(a*3+i))+.012*sin(3*a+i);
      return [r*sin(a),y,.117+r*.89*cos(a),.92+.12*cos(a)-.12*sin(3*a+2*i)];
    },false);
  }
  // Cricothyroid membrane and the arch and posterior lamina of the cricoid.
  m.grid(32,12,0x9b8475,(u,v)=>[.435*sin(tau*u),.34+.68*v,.096+.402*cos(tau*u)]);
  m.grid(52,16,0xc8d3c6,(u,v)=>{
    const a=u*tau,b=v*tau,k=(1-cos(a))*.5;
    const r=.44+.059*cos(b)+.025*sin(b);
    return [r*sin(a),.475+.20*k+(.124+.18*k)*sin(b),.114+r*.93*cos(a),1.05];
  });
  // Folded laminae, midline prominence, superior notch and paired horns.
  const shield=(a,v)=>{
    const x=sin(1.53*a)*(.69+.13*v);
    const low=.821+.114*abs(a)-.148*bell((abs(a)-.73)*5);
    const high=1.67-.215*bell(a*6)-.144*abs(a)+.18*pow(abs(a),5);
    const z=.692-.355*abs(x)-.42*x*x-.273*pow(abs(a),6)+.037*v+.008*cos(a*21+v*7);
    return [x,lerp(low,high,v),z,.80+.18*sin(PI*v)+.12*cos(a*PI)];
  };
  m.grid(48,17,0xd0d5c3,(u,v)=>shield(2*u-1,v),false);
  m.grid(34,8,0xafaa97,(u,v)=>{
    const top=shield(u*2-1,1);
    return [top[0]*(1-.16*v),lerp(top[1],2.014,v),top[2]-.07-.08*v,.68+.065*sin(u*65)];
  },false);
  for (const v of [0,1]) {
    const p=Array.from({length:21},(_,i)=>shield(i/10-1,v).slice(0,3));
    vessel(m,p,.029,.029,0xe5e0cd,36);
  }
  for(const s of [-1,1]){
    vessel(m,[[s*.79,1.56,-.08],[s*.8,1.82,-.16],[s*.78,2,-.25]],.071,.039,0xc7cdc0);
    vessel(m,[[s*.69,.906,-.04],[s*.615,.731,-.07],[s*.46,.62,-.105]],.061,.051,0x9da5a1);
    const oblique=Array.from({length:11},(_,i)=>shield(s*(.583-.027*i),.866-.077*i).slice(0,3));
    vessel(m,oblique,.021,.01,0xe7dfce);
  }
}

// The two lobes hug the flanks of the airway and broaden below the upper poles.
// a=0 faces forward. The same parametric surface anchors the capsular branches.
function lobe(s,a,t) {
  const f=sin(PI*t);
  const h=t*2-1;
  const asym=s===1?-.068:.05;
  const y=-1.095+(2.16+asym)*t+.024*sin(a*3+2)*f;
  const w=pow(Math.max(0,f),.46)*(1-.25*h);
  const ridge=.015*sin(5*a+s*7*t)+.017*sin(a*7-15*t)+.018*cos(19*t+2*a);
  const r=sin(a),c=cos(a);
  const x=.836+.052*cos(5*t+1)+.034*t+.487*w*r+ridge*f*.84;
  const z=.278-.12*h+.53*w*c-.28*r*w+ridge*f;
  return [s*x,y,z];
}
function bridge(x,a) {
  const f=x/.702;
  return [x,-.092+.035*cos(5*x)+(.231+.073*f*f)*sin(a),
    .615+.115*cos(a)+.097*f*f+.014*sin(11*x+a)*cos(a)];
}
function thyroid(m) {
  for (const s of [-1,1]) {
    m.grid(70,60,0xe97c60,(u,v)=>{
      const a=u*tau;
      const [x,y,z]=lobe(s,a,v);
      const tone=.88+.12*cos(a)+.055*sin(21*v+3*cos(a))+.046*cos(u*tau*5+28*v)-.14*bell((v-.04)*12);
      return [x,y,z,tone,.83*x+.45*z,.86*y-.23*z];
    });
  }
  m.grid(30,40,0xda725b,(u,v)=>{
    const [x,y,z]=bridge((v*2-1)*.702,u*tau);
    return [x,y,z,.92+.062*cos(x*9+u*tau*3)];
  });
}

function circulation(m,s) {
  const blue=0x4978a5,artery=0xbd4842;
  const tube=(path,r,R,tint,n=20,sides=9)=>vessel(m,path.map(([x,y,z])=>[s*x,y,z]),r,R,tint,n,sides);
  const pos=(theta,t)=>{const [x,y,z]=lobe(s,theta,t);return [s*x,y,z];};
  // Carotid sheath is posterolateral to the thyroid. The internal jugular vein
  // lies lateral to the common carotid artery, beneath the reflected muscle.
  tube([[1.36,-2.01,.016],[1.485,-1,-.058],[1.46,.02,-.118],[1.356,1,.006],[1.287,1.672,.006]],.144,.127,artery,32,16);
  tube([[1.709,-2.01,.07],[1.766,-.91,.037],[1.76,0,.017],[1.636,1,.062],[1.594,2.02,.063]],.189,.178,blue,32,18);
  // The superior thyroid artery leaves the external carotid near the bifurcation.
  tube([[1.297,1.576,.006],[1.225,1.734,.105],[1.186,2.014,.167]],.099,.088,artery);
  tube([[1.297,1.576,.006],[1.366,1.736,-.045],[1.39,2.016,-.09]],.123,.111,artery);
  tube([[1.215,1.796,.126],[1.086,1.649,.183],[1.028,1.45,.24],[.899,1.236,.285],pos(.24,.967)],.056,.039,0xd45042);
  tube([[1.064,1.606,.192],[.91,1.622,.153],[.686,1.65,.085],[.54,1.7,.032]],.026,.015,0xd3584b);
  tube([[1.65,1.26,.054],[1.405,1.173,.228],[1.203,1.053,.286],pos(.64,.9)],.052,.027,blue);
  tube([[1.753,.084,.04],[1.502,.186,.224],pos(1.13,.524)],.055,.035,blue);
  tube([[1.67,-1.984,-.275],[1.52,-1.255,-.288],[1.43,-.607,-.328],[1.23,-.431,-.377],pos(2.15,.275)],.061,.036,artery);
  tube([[.31,-2.016,.598],[.302,-1.572,.576],[.433,-1.139,.612],pos(-.63,.069)],.051,.026,blue);
  const path=(t0,t1,a0,a1,bend,r,tint,root)=>{
    const points=Array.from({length:17},(_,i)=>{
      const v=i/16;
      const a=lerp(a0,a1,v)+sin(v*PI)*(bend+.038*sin(v*13)+s*.061);
      return pos(a,lerp(t0,t1,v));
    });
    if(root) points[0]=root;
    tube(points,r,.0024,tint,20,6);
    // Capsular twigs share the starting vertices of the larger vessels and
    // taper into parenchyma, rather than projecting off the face of the lobe.
    for(const k of [4,9,13]) {
      const v=k/16, q=(k===9?-1:1)*s;
      const a=lerp(a0,a1,v)+sin(v*PI)*(bend+.038*sin(v*13)+s*.061);
      const t=lerp(t0,t1,v);
      const branch=[points[k]];
      for(let j=1;j<=6;j++){
        const h=j/6;
        const p=pos(a+q*h*(.24+.086*sin(h*3+k)),t+.062*h*Math.sign(t1-t0));
        p[2]+=.002-h**7*.018;
        branch.push(p);
      }
      tube(branch,r*.39,.001,tint,7,5);
    }
    return points;
  };
  const anterior=path(.967,.294,.24,-.23,-.38,.039,0xd65140);
  path(.967,.562,.24,1.025,.064,.027,0xd45947);
  path(.904,.67,.06,-.68,-.045,.019,0xc84e46,anterior[1]);
  path(.798,.559,-.152,.39,.06,.02,0xd3503d,anterior[4]);
  const upper=path(.90,.443,.64,.055,.167,.028,blue);
  path(.729,.575,.59,.998,.061,.018,blue,upper[6]);
  path(.524,.294,1.13,.39,-.041,.036,blue);
  path(.524,.625,1.13,.709,-.041,.027,blue);
  path(.069,.369,-.63,.095,.188,.03,blue);
  path(.069,.207,-.63,-.883,-.077,.021,blue);
  const lower=path(.275,.17,2.15,.29,.18,.029,artery);
  path(.21,.322,.91,.38,-.18,.018,artery,lower[12]);
  const start=anterior[9];
  tube([start,[.51,.109,.804],[.362,.085,.749],[.226,.102,.723],[.10,.113,.695],[0,.115,.697]],.02,.011,artery,19,6);
  tube([[.306,-1.454,.59],[.163,-.981,.592],[.177,-.579,.552],[.077,-.295,.664]],.024,.019,blue);
}

// Tapered muscles with fibre-aligned UVs. Overlying strap muscles are retracted
// in this view to show the gland. The two muscles of each side are drawn together.
function muscles(m,s) {
  function band(fn,tint,lines=40) {
    m.grid(lines,22,tint,(u,v)=>{
      const [x,y,z,rx,rz,slope=0]=fn(v);
      const a=tau*u;
      return [s*(x+rx*sin(a)),y,z+rz*cos(a)+slope*sin(a),
        (.79+.19*cos(a))*(1-.22*pow(abs(2*v-1),6)),sin(a)*rx*1.3+.026*sin(6*v),v];
    });
  }
  band(v=>[1.78-.166*cos(v*PI),v*4.025-2.012,-.282,.266,.38,-.11],0x815054);
  band(v=>[.542+.246*sin(2.57*v),v*4.03-2.015,-.759,.555,.258],0x65363d);
  band(v=>[1.036+.084*sin(5*v),v*4.03-2.015,-.473,.781,.379],0x794444);
  band(v=>[1.48+.455*v+.089*sin(5*v),v*4.04-2.02,.267-.155*v,.344-.053*v,.325,-.108],0x9c544e);
  band(v=>[1.252+.649*v+.178*sin(PI*v),v*4.03-2.015,.47+.09*sin(PI*v),.241-.06*v,.192,-.06],0xb16b5e);
  // Infrahyoid straps have been drawn apart to either side of the gland.
  band(v=>[.783+.884*sin(v*PI*.95)+.173*v,v*4.032-2.016,.719+.049*sin(tau*v),.11+.042*v,.083,-.032],0xb97565,20);
  band(v=>[.569+.913*sin(v*PI*.93)+.281*v,v*4.032-2.016,.814-.055*v,.108+.038*v,.07,-.055],0xb86b59,20);
  // Paired cricothyroid muscles run obliquely toward the inferior thyroid lamina.
  band(v=>[.216+.197*v,.494+v*.37,.487-.045*v,(.163+.039*v)*(.81+.19*sin(v*PI)),.086,-.068],0x9b574f,24);
}

// A glass envelope evokes a short segment of neck. A central exposure grows
// continuously while the curved side walls remain visible after dissection.
function shell() {
  const m=surface('neck envelope');
  m.grid(80,24,0xffffff,(u,v)=>{
    const a=u*tau,y=4.06*v-2.03;
    const k=1+.013*y*y-.006*y;
    const x=2.288*k*sin(a);
    const z=-.02+1.292*Math.sign(cos(a))*pow(abs(cos(a)),.69)+.16*bell(2*x)*bell((y-.99)/.67);
    return [x,y,z];
  });
  const mesh=m.mesh();
  mesh.material.dispose();
  mesh.material=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    uniforms:{opening:{value:0},opacity:{value:1},grey:{value:0}},
    vertexShader:`
      varying vec3 p;
      varying vec3 n;
      void main() {
        p=position;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      varying vec3 p;
      varying vec3 n;
      uniform float opening,opacity,grey;
      void main() {
        float window=abs(p.x)-opening*(1.761-.076*p.y*p.y);
        if(p.z>0. && window<0.) discard;
        float edge=p.z>0.?smoothstep(0.,.06,opening)*(1.-smoothstep(.0,.014,abs(window))):0.;
        float rim=pow(1.-abs(normalize(n).z),2.);
        float glint=pow(max(0.,1.-abs(p.x*.27-p.y*.08-.31)),18.);
        float cut=smoothstep(2.006,2.03,abs(p.y));
        vec3 c=vec3(.008,.053,.084)+vec3(.10,.57,.55)*(.27*glint+.83*rim+.82*edge+.31*cut);
        c=mix(c,vec3(dot(c,vec3(.213,.715,.072))),grey);
        gl_FragColor=vec4(c,min(1.,opacity*(.63+.41*rim+.16*glint+.24*cut)+edge*.76));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  return mesh;
}

export function makeNeck() {
  const group=new T.Group();
  group.name='Anterior neck';
  const airwayTissue=surface('larynx and trachea','cartilage');
  const gland=surface('thyroid','gland');
  const muscle=surface('muscles','muscle');
  const vessels=surface('vessels');
  airway(airwayTissue);
  thyroid(gland);
  for(const side of [-1,1]) {
    muscles(muscle,side);
    circulation(vessels,side);
  }
  const envelope=shell();
  const tissues=[airwayTissue,muscle,gland,vessels].map(batch=>{
    const mesh=batch.mesh();
    group.add(mesh);
    const colours=mesh.geometry.attributes.color;
    return {mesh,colours,grey:null};
  });
  group.add(envelope);
  const targets={
    thyroid:new V(...bridge(0,0)),
    follicle:new V(...lobe(-1,.275,.438))
  };
  let monochrome=false;
  function update({open=1,glass=.6,mono=false}={}) {
    const u=envelope.material.uniforms;
    u.opening.value=sat(open);
    u.opacity.value=sat(glass);
    u.grey.value=mono?1:0;
    if(mono===monochrome)return;
    monochrome=mono;
    for(const obj of tissues) {
      if(mono&&!obj.grey){
        obj.grey=obj.colours.clone();
        const values=obj.grey.array;
        for(let i=0;i<values.length;i+=3) {
          const l=.213*values[i]+.715*values[i+1]+.072*values[i+2];
          values[i]=values[i+1]=values[i+2]=l;
        }
      }
      obj.mesh.geometry.setAttribute('color',mono?obj.grey:obj.colours);
    }
  }
  update({open:0});
  return {group,targets,update};
}
