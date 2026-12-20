import * as T from 'three';

// Illustrative axial section near L3, seen from below. Anterior = +Y, patient right = -X.
// These are model coordinates, not segmented patient data or clinical measurements.
const tau = 2 * Math.PI;
const {cos, sin, abs, pow, sqrt} = Math;
const shift = ([x,y], [a,b], t) => [x+(a-x)*t, y+(b-y)*t];
const sample = (n, fn) => Array.from({length:n}, (_,i) => fn(i/n, i));
const cache = new Map();
function pigment(value) {
  if (!cache.has(value)) cache.set(value, new T.Color(value));
  return cache.get(value);
}

// Mipmapped, object-space detail so that the fine grain survives a close-up
// without aliasing in a small atlas pane. Created once per specimen, no download.
function texture() {
  const n=128, pixels=new Uint8Array(n*n*4);
  let seed=7788;
  const field=Float32Array.from({length:n*n},()=>{
    seed=Math.imul(1664525,seed)+1013904223>>>0;
    return seed/4294967296-.5;
  });
  const value=(x,y)=>field[(x%n)+(y%n)*n];
  const mix=(a,b,f)=>a+f*(b-a);
  const noise=(x,y,k)=>{
    const a=Math.floor(x/k),b=Math.floor(y/k),u=x/k-a,v=y/k-b;
    return mix(mix(value(a,b),value(a+1,b),u),mix(value(a,b+1),value(a+1,b+1),u),v);
  };
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    const i=(y*n+x)*4;
    const f=93*value(x,y)+87*noise(x,y,2)+63*noise(x,y,4)+55*noise(x,y,16);
    pixels[i]=pixels[i+1]=pixels[i+2]=T.MathUtils.clamp(201+f,0,255);
    pixels[i+3]=255;
  }
  const map=new T.DataTexture(pixels,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// Index neighbouring rings together. One draw call per independently highlighted tissue.
function batch(name) {
  const positions = [], colors = [], indices = [];
  function vertex([x,y], z, tint, light=1) {
    const c = pigment(tint);
    colors.push(c.r*light,c.g*light,c.b*light);
    positions.push(x,y,z);
    return positions.length/3 - 1;
  }
  function sweep(rows, closed=true) {
    let prev;
    for (const [points,z,c,luminance] of rows) {
      const ids = points.map((p,i) => vertex(p,
        typeof z === 'number' ? z : z(i),
        c, typeof luminance === 'function' ? luminance(i) : luminance));
      if (prev) {
        for (let i=0; i<ids.length - (closed ? 0 : 1); i++) {
          const j = (i+1)%ids.length;
          indices.push(prev[i],prev[j],ids[i],ids[i],prev[j],ids[j]);
        }
      }
      prev = ids;
    }
    return prev;
  }
  function cap(ids, center, z, color, k) {
    const id = vertex(center,z,color,k);
    for (let i=0; i<ids.length; i++) indices.push(ids[i],ids[(i+1)%ids.length],id);
  }
  function finish(map=null) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    if (map) {
      const uv=new Float32Array(positions.length*2/3);
      for(let i=0,j=0;i<positions.length;i+=3) {
        uv[j++]=positions[i]*.91 + positions[i+2]*.43;
        uv[j++]=positions[i+1]*.85 + positions[i]*.18 + positions[i+2]*.66;
      }
      geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    }
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const material = new T.MeshStandardMaterial({
      map, vertexColors:true, roughness:0.55, metalness:0.03, side:T.DoubleSide
    });
    const mesh = new T.Mesh(geo,material);
    mesh.name = name;
    return mesh;
  }
  return {sweep,cap,finish};
}

function contour(anchors,n=36) {
  const curve = new T.CatmullRomCurve3(anchors.map(([x,y]) => new T.Vector3(x,y,0)),true);
  return sample(n,t => {
    const p = curve.getPoint(t);
    return [p.x,p.y];
  });
}
function inset(pts,center,r) {return pts.map(p => shift(center,p,r));}
function oval(cx,cy,rx,ry,rotation=0,distort=0,n=32) {
  return sample(n,t => {
    const a=t*tau, s=1+distort*(.59*sin(3*a+.5)+.33*cos(4*a-1)+.17*sin(7*a));
    const x=rx*cos(a)*s, y=ry*sin(a)*s;
    return [cx+x*cos(rotation)-y*sin(rotation),cy+x*sin(rotation)+y*cos(rotation)];
  });
}
// Fine septa, fascial edges and small cut vessels. The tapered profile catches grazing light.
function strand(mesh,points,z,radius,color) {
  const offset = points.map(([x,y],i) => {
    const [a,b]=points[Math.max(0,i-1)], [c,d]=points[Math.min(i+1,points.length-1)];
    const s=radius*(1-.57*i/points.length)/(Math.hypot(c-a,d-b)||1);
    return [(d-b)*s,(a-c)*s];
  });
  const side = u => points.map(([x,y],i) => [x+offset[i][0]*u,y+offset[i][1]*u]);
  mesh.sweep([[side(1),z,color,.54],[points,z+radius*.83,color,1.2],[side(-1),z,color,.72]],false);
}

// Local Voronoi tessellation in tissue coordinates. Vary septal boundaries without
// breaking the compartment outline, including at the seam around the abdomen.
function lobules(mesh,cols,rows,location,z,tint,random,wrap=false) {
  const seeds=sample(rows,(_,j)=>sample(cols,(_,i)=>[i+.17+.66*random(),j+.17+.66*random()]));
  for (let j=0; j<rows; j++) for (let i=0; i<cols; i++) {
    const [x,y]=seeds[j][i];
    const left=wrap?i-2:Math.max(0,i-2), right=wrap?i+2:Math.min(i+2,cols);
    const bottom=Math.max(j-2,0),top=Math.min(j+2,rows);
    let polygon=[[left,bottom],[right,bottom],[right,top],[left,top]];
    for (let b=bottom;b<Math.min(j+3,rows);b++) for (let a=i-2;a<=i+2;a++) {
      if ((a===i && b===j) || (!wrap && (a<0 || a>=cols))) continue;
      const k=(a+cols)%cols, [px,py]=seeds[b][k];
      const dx=px+a-k-x,dy=py-y, half=.5*(dx*dx+dy*dy);
      const next=[];
      let p=polygon[polygon.length-1], dp=(p[0]-x)*dx+(p[1]-y)*dy-half;
      for (const q of polygon) {
        const dq=(q[0]-x)*dx+(q[1]-y)*dy-half;
        if ((dp<0)!==(dq<0)) next.push(shift(p,q,dp/(dp-dq)));
        if (dq<0) next.push(q);
        p=q;dp=dq;
      }
      polygon=next;
    }
    const center=location(x/cols,y/rows);
    // Slightly round the cut faces toward the middle of each shared septum.
    const points=[];
    for (let i=0;i<polygon.length;i++) {
      const a=polygon[i],b=polygon[(i+1)%polygon.length];
      const [u,v]=shift(a,b,.5);
      points.push(location(a[0]/cols,a[1]/rows),location(u/cols,v/rows));
    }
    const k=.62+.58*random(),h=.014+.021*random();
    const ids=mesh.sweep([
      [inset(points,center,.999),z,tint,k*.59],
      [points.map((p,i)=>shift(center,p,i%2?.84:.65)),z+h*.73,tint,k],
    ]);
    mesh.cap(ids,center,z+h,tint,1.21*k);
  }
}

const curvePower = t => Math.sign(t)*pow(abs(t),.92);
// Same skin profile for both specimens. Only structures internal to it differ.
function skin(u) {
  const x=curvePower(cos(tau*u)), y=curvePower(sin(tau*u));
  return [2.70*x*(1-.037*y),1.92*y+(y<0?.20:-.048)*Math.exp(-39*x*x)];
}

function wall(u,v) {
  const x=curvePower(cos(tau*u)), y=curvePower(sin(tau*u));
  return [(2.09+v*.31)*x*(1-.035*y),y*(1.395+.302*v+(y<0?(.21-.24*v)*y*y:0))+
    (y<0?.12:-.033)*Math.exp(-33*x*x)];
}

function abdominalWall(base,sat,v,random) {
  const rim=sample(128,skin);
  const stretch = (x,y) => rim.map(([a,b]) => [a*x,b*y]);
  const fascia = sample(128,u=>wall(u,v));
  const inner = (x,y) => fascia.map(([a,b])=>[a*x,b*y]);
  base.cap(base.sweep([[stretch(.976,.968).reverse(),-.504,0x143a47]]),[0,0],-.504,0x0c1d2c);
  base.sweep([
    [stretch(.976,.968),-.504,0x143a47],
    [stretch(.998,.997),-.466,0x70abb2],
    [stretch(1.004,1.007),-.19,0x326873],
    [rim,.22,0x214453],
    [rim,.346,0x588e9a],
    [stretch(.998,.995),.382,0xb5e6e1],
    [stretch(.989,.985),.386,0xf8cfb0],
    [stretch(.982,.976),.378,0xc79081],
    [stretch(.981,.975),.342,0x805561],
  ]);
  const outside=stretch(.981,.975);
  sat.sweep([[outside,.34,0x274f58],[fascia,.34,0x20494f]]);
  lobules(sat,119,v?2:4,(u,t)=>{
    const [x,y]=skin(u);
    // Longitude runs counterclockwise, so radial tissue coordinates point inward.
    return shift([x*.981,y*.975],wall(u,v),t);
  },.341,0x43b8b0,random,true);
  // Fine connective partitions run between the dermis and the muscular wall.
  const satAt = (u,t) => {
    const [x,y]=skin(u);
    return shift([x*.981,y*.975],wall(u,v),t);
  };
  for (let i=0;i<35;i++){
    const u=(i+.6*random())/35;
    const line=sample(9,t=>satAt(u+.004*sin(t*5+4*u)+.004*t,t*1.1));
    strand(sat,line,.372,.005,0xa9d8c7);
    strand(sat,[line[6],satAt(u-.004,.45),satAt(u-.009,.28)],.373,.0035,0xa9d8c7);
  }
  strand(sat,sample(130,t=>satAt(.025+.45*t,.48+.04*sin(31*t))),.375,.006,0xb4f5d9);
  const linea = inner(.995,.992);
  const field=base.sweep([
    [fascia,.341,0x2c383e],[linea,.385,0xe2bfab],
    [inner(.978,.972),.38,0xad7468],[inner(.844,.765),.35,0x50333e],
    [inner(.62,.55),.324,0x382936]
  ]);
  base.cap(field,[0,0],.324,0x412a39);
  // Laterally the external oblique, internal oblique and transversus are
  // distinct arcs. The recti stop at the linea alba on each side.
  for (const sign of [-1,1]) {
    const arc = (a,d) => {
      const [x,y]=wall(a/tau,v);
      return [sign*(x-d*cos(a)),y-d*sin(a)];
    };
    const layers = [
      [-.91,1.18,.015,.091,0xb75a57],
      [-.81,1.25,.097,.207,0xa64b50],
      [-.66,1.30,.215,.27,0xbd6357],
      [1.055,1.554,.032,.208,0xb4544a]
    ];
    for (const [from,to,out,inside,color] of layers) {
      const mid=(out+inside)/2, width=(inside-out)/2;
      const profile = (t,r) => {
        const a=from+(to-from)*t, w=pow(Math.max(0,sin(Math.PI*t)),.24);
        return arc(a,mid+width*w*r);
      };
      const row=r=>sample(48,(_,i)=>profile(.001+i*.998/47,r));
      const cross=[
        [row(-1),.375,0xf0cab2],[row(-.9),.398,color,.68],
        [row(-.21),.416,color,i=>.87+.33*sin(9.3*i)],
        [row(.53),.41,color,i=>1+.28*cos(11.4*i)],
        [row(.95),.399,color,.71],[row(1),.38,0xd9b0a1]
      ];
      base.sweep(sign<0?cross.reverse():cross,false);
      const count=inside>.2 && from>0 ? 14 : 23;
      for (let i=1; i<count; i++) {
        const t=(i+.4*random())/count;
        strand(base,[profile(t,-.63),profile(t-.009,0),profile(t+.003,.66)],
          .414, .0035,0xd58d75);
      }
    }
    strand(base,sample(39,t=>arc(-.63+2.21*t,t>.75?.22:.272)),.385,.012,0xf5d2ae);
    const back=arc(-.75,.14);
    strand(base,[back,[(1.41+.2*v)*sign,-.837],[.82*sign,-.836]],.421,.015,0xe1bc9e);
  }
  const front=wall(.25,v)[1];
  strand(base,[[0,front],[0,front-.09],[0,front-.21]],.411,.021,0xeed9bd);
}

// Posterior wall and paravertebral muscles. The reflected bellies use the same
// vertebral landmarks in both sections. Pale septa mark separate fascicles.
function muscle(m,points,center,color,random) {
  const outline=contour(points);
  const rim=r=>inset(outline,center,r);
  const z=.413;
  const ids=m.sweep([
    [rim(1.06),.373,0x4b3138],[rim(1),.403,0xdfae97],
    [rim(.925),z,color,.69],[rim(.64),z+.014,color,()=>.91+random()*.45],
    [rim(.38),z+.014,color,()=>.73+random()*.52]
  ]);
  m.cap(ids,center,z+.013,color);
  for (let i=0;i<outline.length;i+=2) {
    const end=shift(center,outline[i],.89);
    const joint=shift(center,outline[(i+4)%outline.length],.44);
    const middle=shift(joint,end,.57);
    const fork=shift(joint,outline[(i+1)%outline.length],.6);
    strand(m,[joint,middle,end],z+.014,.003+random()*.006,0xcd8f7e);
    strand(m,[fork,middle],z+.014,.004,0xc57d69);
  }
}

function bone(m,anchors,cx,cy,trabeculae=false) {
  const outline=contour(anchors,48), center=[cx,cy];
  const r=k=>inset(outline,center,k);
  const a=m.sweep([
    [r(1.03),.398,0x614149],[r(1),.439,0xc7ab93],
    [r(.955),.452,0xfff1d3],[r(.89),.45,0xe9c89c],
    [r(.86),.444,0xb89374],[r(.62),.443,0xe1b884]
  ]);
  m.cap(a,center,.443,0xd8bb93);
  if (!trabeculae) return;
  for (let j=0;j<8;j++) {
    const line=sample(23,t=>[cx+.33*(2*t-1)+.014*sin(72*t+5*j),cy+.175*(j/3.5-1)+.021*sin(111*t+5*j)]);
    for (const [x,y] of line) {
      if (pow((x-cx)/.35,2)+pow((y-cy)/.20,2)>1) continue;
      const points=oval(x,y,.012,.009,sin(x*75+y*31),.25,6);
      m.cap(m.sweep([[points,.445,0xc2946e]]),[x,y],.448,0x8d5f49);
    }
  }
}

function spine(m,v,random) {
  for (const side of [-1,1]) {
    const half = points=>points.map(([x,y])=>[side*x,y]);
    const back=contour(half([[.8,-.877],[.83,-1.34],[1.25+.15*v,-1.18],[1.55+.23*v,-.853],
      [1.6+.23*v,-.623],[1.22,-.54],[.987,-.586]]));
    const center=[side*1.2,-.86];
    m.cap(m.sweep([[back,.358,0x6b4041],[inset(back,center,.87),.374,0x986254]]),center,.374,0xc28769);
    const panel=(pts,x,y,tint)=>muscle(m,half(pts),[side*x,y],tint,random);
    panel([[.27,-1.41],[.58,-1.51],[.99,-1.36],[1.17,-1.2],[.95,-.9],[.75,-.84],[.31,-1.07]],.69,-1.18,0x99444e);
    panel([[.04,-1.45],[.31,-1.46],[.6,-1.16],[.38,-.94],[.1,-1.05]],.30,-1.2,0xad5054);
    panel([[.76,-.87],[1.14,-1.11],[1.55+.15*v,-.88],[1.42+.1*v,-.723],[1,-.695]],1.16,-.88,0xb76057);
    panel([[.40,-.61],[.5,-.89],[.87,-.79],[.995,-.54],[.867,-.24],[.63,-.16],[.47,-.3]],.67,-.51,0xb65852);
    bone(m,half([[.22,-.75],[.3,-.71],[.38,-.82],[.84,-.88],[.91,-.95],[.52,-.95],
      [.34,-1.07],[.08,-1.19],[.015,-1.05],[.22,-.94]]),side*.31,-.92);
    bone(m,half([[.215,-.97],[.342,-.99],[.36,-1.076],[.22,-1.117],[.158,-1.05]]),side*.25,-1.04);
  }
  bone(m,[[0,-1.46],[.07,-1.37],[.093,-1.18],[.145,-1.07],[-.14,-1.07],[-.08,-1.25],[-.065,-1.42]],0,-1.22);
  const canal=contour([[0,-1.074],[.207,-.91],[.185,-.79],[-.19,-.79],[-.211,-.925]]);
  m.cap(m.sweep([[canal,.45,0xceb196],[inset(canal,[0,-.91],.83),.426,0x6a565d]]),[0,-.91],.422,0x342639);
  for (let i=0;i<11;i++) {
    const x=.099*cos(i*2.4)*sqrt(i/11),y=-.906+.065*sin(i*2.4)*sqrt(i/11);
    m.cap(m.sweep([[oval(x,y,.014,.016,0,.12,8),.435,0xddbe93]]),[x,y],.451,0xf0dcc2);
  }
  bone(m,[[.445,-.65],[.362,-.425],[.14,-.32],[-.18,-.33],[-.401,-.476],
    [-.423,-.67],[-.24,-.84],[0,-.805],[.28,-.83]],0,-.59,true);
}

function lumen(m,cx,cy,rx,ry,angle,folds,phase,kind) {
  const colon=kind==='colon', vessel=kind==='vein'||kind==='artery', artery=kind==='artery';
  const n=vessel?32:56;
  const z=vessel?.478:.442;
  const wallColor=vessel?(artery?0xd53f44:0x4069a1):(colon?0xbd6e5f:0xdf9379);
  const edge=vessel?(artery?0xff8b74:0x77cad9):0xf3b69b;
  const shade=vessel?(artery?0x871f32:0x224e77):0x753543;
  const d=vessel?(artery?.014:.13):(colon?.165:.116);
  const section = (s,roughness=0) => sample(n,t=>{
    const a=t*tau;
    const r=s+d*(.44*cos(a*2-phase)+.74*sin(a*3+phase)+.35*cos(4*a+phase))
      +roughness*(.64*cos(folds*a+phase)+.44*sin((folds+2)*a+phase));
    const x=rx*cos(a)*r,y=ry*(sin(a)*r+(vessel?0:.18)*sin(phase)*cos(2*a));
    return [cx+x*cos(angle)-y*sin(angle),cy+x*sin(angle)+y*cos(angle)];
  });
  const inside=vessel?(artery?.72:.854):(colon?.67:.58);
  const folded=vessel?0:(colon?.18:.22);
  const ridge=i=>z+.009*cos(phase+tau*i*folds/n);
  const ring=m.sweep([
    [section(1.105),.37,0x533440,.56],[section(1.027),z-.022,shade],
    [section(.98),z-.004,edge],[section(.905),z+.004,wallColor],
    [section(inside+.06,folded*.49),vessel?z:ridge,wallColor,1.05],
    [section(inside,folded),z+.003,edge],
    [section(inside-.038,folded),z-.015,shade],
    [section(inside-.075,folded*.8),.406,shade,.38],
  ]);
  m.cap(ring,[cx,cy],.405,vessel?shade:0x47223b,.39);
}

function viscera(base,visceral,omentum,v,random) {
  // Mesenteric tissue fills the spaces between bowel profiles. The folded
  // greater omentum lies anterior to them beneath the rectus sheath.
  const wid=1.78+.31*v;
  const lower=(x)=>-.35-.38*abs(x)+.036*pow(x,8)+.035*sin(15*x+.6);
  const upper=(x)=> (1.141+.292*v)*sqrt(Math.max(0,1-.77*x*x));
  const folds=(x)=>.031*sin(11*x)+.0165*sin(25*x+1);
  const apron=(x)=>.947*sqrt(Math.max(0,1-.77*x*x))+folds(x);
  const mesentery=(u,t)=>{
    const x=2*u-1;
    return [x*wid,lower(x)*(1-t)+apron(x)*t];
  };
  const omental=(u,t)=>{
    const x=2*u-1;
    return [x*wid,apron(x)*(1-t)+upper(x)*t];
  };
  for (const [part,map,rowsN,tint] of [[visceral,mesentery,10,0xefaa46],[omentum,omental,2+2*v,0xf6ba51]]) {
    part.sweep([[sample(81,t=>map(t*1.0125,0)),.349,tint,.52],
      [sample(81,t=>map(t*1.0125,1)),.349,tint,.42]],false);
    lobules(part,30+4*v,rowsN,map,.351,tint,random);
  }
  strand(omentum,sample(80,t=>omental(t,.026)),.385,.011,0xffd68e);
  for (let i=0;i<7;i++) {
    const t=.088+.128*i;
    strand(omentum,sample(12,k=>omental(t+.012*sin(4*k+i),.08+.86*k)),.385,.009,0xb25738);
  }
  const trunk=[.03,.045];
  for (const [x,y] of [[-.72,.308],[-.17,.61],[.49,.68],[.73,.265],[1.19,.012],[-.87,-.077]]) {
    const branch=sample(12,t=>shift(trunk,[x,y+.038*sin(11*t)],t));
    strand(visceral,branch,.388,.017,0xbe5234);
    strand(visceral,branch.map(([a,b])=>[a-.026,b+.02]),.388,.012,0x774953);
    strand(visceral,[branch[6],shift(branch[6],[x-.125,y+.14],.71),[x-.125,y+.14]],.388,.008,0xbe5234);
  }
  // Asymmetric axial bowel profiles, with thinner folded lumina in the small bowel.
  const bowel=[
    [-1.408-.27*v,-.078,.316,.407,-.68,5,.66,'colon'],
    [1.467+.29*v,-.095,.305,.331,.45,5,1.7,'colon'],
    [-.882-.221*v,.583,.495,.203,.18,8,1.6],
    [-.12-.08*v,.698,.228,.18,.6,7,1],
    [.274+.025*v,.616,.165,.213,-.25,8,-.5],
    [.957+.243*v,.526,.459,.213,-.23,9,-1.19],
    [-.835-.19*v,.123,.192,.219,.51,7,2],
    [-.433-.116*v,.171,.182,.259,-.38,7,-2.5],
    [.858+.18*v,.064,.315,.173,.15,7,2.78],
    [.485+.117*v,.278,.146,.166,.65,7,.48],
  ];
  for(const args of bowel) lumen(base,...args);
  // IVC on the patient's right, aorta on the left, anterior to the vertebral body.
  lumen(base,-.208,-.186,.167,.099,-.29,0,1,'vein');
  lumen(base,.133,-.172,.129,.127,0,0,1,'artery');
  lumen(base,-.076,.036,.059,.055,-.33,0,2,'vein');
  lumen(base,.052,.053,.052,.054,0,0,1,'artery');
}

// Section window. The anterior edge retreats toward the back to reveal the cut;
// opacity can still be adjusted after opening on the lateral glass envelope.
function glassShell() {
  const m=batch('cutaneous-envelope');
  const rings=sample(26,t=>{
    const r=1.012-.999*t;
    const path=sample(128,u=>skin(u).map(x=>x*r));
    return [path,.493+.052*(1-r*r),0xffffff];
  });
  const outer=rings[0][0];
  const id=m.sweep([[outer,-.493,0xffffff],[outer,.398,0xffffff],...rings]);
  m.cap(id,[0,0],.545,0xffffff);
  const cover=m.finish();
  cover.material.dispose();
  cover.material = new T.ShaderMaterial({
    transparent:true, depthWrite:false, side:T.DoubleSide, forceSinglePass:true,
    uniforms:{amount:{value:.62},slice:{value:0},gray:{value:0}},
    vertexShader:`
      varying vec3 p;
      void main() {
        p = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }
    `,
    fragmentShader:`
      uniform float amount, slice, gray;
      varying vec3 p;
      void main() {
        float opening = p.y - mix(2.04,-2.04,slice);
        bool lid = p.z > .491;
        if (lid && opening > .02) discard;
        float h = length(p.xy/vec2(2.72,1.94));
        float rim = smoothstep(.88,1.01,h);
        float band = lid ? 1. - smoothstep(0.,.019,abs(opening)) : 0.;
        float soft = .08*pow(max(0.,1.-abs(p.x*.13+p.y*.36-.29)),12.);
        vec3 tint = mix(vec3(.004,.02,.029),vec3(.035,.195,.213),.32*rim+.085*p.y);
        tint += (soft+.19*rim*rim+band)*vec3(.26,.92,.9);
        tint = mix(tint,vec3(dot(tint,vec3(.213,.715,.072))),gray);
        gl_FragColor = vec4(tint, min(1., amount*(lid ? 1.22 : .69) + band*.94));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  return cover;
}

function desaturate(attr) {
  const data=attr.array.slice();
  for (let i=0;i<data.length;i+=3) {
    data[i]=data[i+1]=data[i+2]=.213*data[i]+.715*data[i+1]+.072*data[i+2];
  }
  return new T.BufferAttribute(data,3);
}

export function makeAbdomen(variant=0) {
  const v=variant===1?1:0;
  let seed=31853;
  const random=()=> ((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const group=new T.Group();
  group.name='abdomen-'+v;
  const base=batch('anatomy'),subcutaneous=batch('subcutaneous');
  const visceral=batch('visceral'),omentum=batch('omentum');
  abdominalWall(base,subcutaneous,v,random);
  viscera(base,visceral,omentum,v,random);
  spine(base,v,random);
  const detail=texture();
  const tissues=[base,subcutaneous,visceral,omentum].map(b=>{
    const mesh=b.finish(detail);
    if(b===base) mesh.material.addEventListener('dispose',()=>detail.dispose());
    group.add(mesh);
    return {mesh,colour:mesh.geometry.attributes.color,gray:null};
  });
  const shell=glassShell();
  group.add(shell);
  const targets={
    subcutaneous:new T.Vector3(-2.36-.145*v,.162,.38),
    visceral:new T.Vector3(.063,.377,.388),
    omentum:new T.Vector3(.62,1+.133*v,.39)
  };
  let lastMono=false,lastDepot;
  function update({open=1,glass=.6,depot=null,mono=false}={}) {
    const u=shell.material.uniforms;
    u.amount.value=glass;
    u.slice.value=open;
    u.gray.value=mono?1:0;
    if(lastMono===mono && lastDepot===depot) return;
    for (const tissue of tissues) {
      const {mesh,colour}=tissue;
      const name=mesh.name;
      if (lastMono!==mono) {
        if (mono) tissue.gray??=desaturate(colour);
        mesh.geometry.setAttribute('color',mono?tissue.gray:colour);
      }
      const light=!depot ? 1 : depot===name ? 1.25
        : depot==='visceral' && name==='omentum' ? 1.06
        : name==='anatomy' ? .83 : .59;
      mesh.material.color.setScalar(light*1.21);
    }
    lastMono=mono;
    lastDepot=depot;
  }
  update({open:0});
  return {group,targets,update};
}
