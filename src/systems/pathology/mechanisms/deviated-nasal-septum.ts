import * as T from 'three';
import type {Mechanism} from './types.ts';
import {
  type Host,type P,type XY,type Tick,stage,solid,mat,patch,bundle,cells,flex,
  seq,sin,cos,tau,group,rand,mix,rise,bell,play,add,
} from './shared/g02.ts';

// Frontal cut. +X is the subject's left, +Y cranial, +Z anterior.
// Approximate millimetres. A short slab exposes the different depths of
// the conchae. The superior pair starts farther posteriorly.
const sides=[-1,1];
const front=8.4,back=-10.4;
const ivory=0xe8c593,lining=0xd68271;
type Vessel=[P[],number];
const mirror=(outline:XY[],s:number):XY[]=>outline.map(([x,y])=>[x*s,y]);
const bilateral=(half:XY[]):XY[]=>[...half,...mirror(half,-1).reverse()];
const curve=(p:XY[])=>new T.CatmullRomCurve3(p.map(([x,y])=>new T.Vector3(x,y,0)),true,'catmullrom',.39);
const boundary=(p:XY[])=>{
  const c=curve(p);
  return seq(4*p.length,(_,u)=>{const a=c.getPoint(u);return new T.Vector2(a.x,a.y);});
};

// Air cells are through cavities in the paired ethmoid labyrinths. A
// second cut, very slightly wider on the face, exposes their osseous rim.
function walls(root:Host){
  const bone=mat(ivory,.61),coat=mat(lining,.5);
  solid(root,'Nasal floor and palatal mucoperiosteum',coat,bilateral([
    [.47,1.41],[2.72,.76],[7.66,.24],[12.04,.19],[15.57,.98],[17.46,3.25],
    [20.16,2.62],[21.69,-1.95],[20.33,-6.86],[16.38,-7.58],
    [11.96,-5.48],[6.29,-4.31],[1.19,-3.73],
  ]),front,front-back,.21);
  solid(root,'Hard palate and maxillary crest',bone,bilateral([
    [.36,1.265],[1.35,.146],[5.37,-.54],[11.02,-.93],[15.16,-.45],
    [17.83,2.21],[19.43,1.34],[20.63,-2.91],[19.3,-5.95],[16.83,-6.31],
    [12.61,-4.12],[7.86,-3.04],[1.55,-2.41],
  ]),8.55,18.98,.09);
  const outer:XY[]=[
    [18.33,-1.18],[15.24,1.05],[16.42,7.13],[16.08,12.78],[15.49,17.42],
    [14.84,22.75],[12.91,26.02],[12.12,30.99],[10.25,34.48],
    [8.75,38.35],[5.12,41.15],[4.35,44.1],[9.19,46.37],[16.44,46.92],
    [20.47,44.13],[20.13,37.9],[20.94,31.74],[19.11,27.51],[18.21,24.72],
    [18.76,20.21],[18.23,15.02],[18.92,7.67],[21.07,2.28],
  ];
  const airCells:XY[][]=[
    [[8.03,42.74],[10.22,40.39],[12.97,40.63],[13.75,43.8],[10.84,44.72]],
    [[14.37,43.6],[14.51,40.67],[16.45,38.83],[18.67,39.95],[18.53,43.58],[16.63,45.25]],
    [[11.23,38.84],[12.03,36.27],[14.07,34.52],[16.05,36.27],[14.3,39.74]],
    [[17.08,38.03],[16.31,34.81],[17.22,31.64],[19.19,32.49],[18.91,37.91]],
    [[13.59,32.49],[14.36,29.37],[15.98,28.09],[16.94,30.13],[15.11,33.91]],
  ];
  for(const s of sides){
    const wall=new T.Shape(boundary(mirror(outer,s)));
    const edges:Vessel[]=[];
    for(const [i,cell] of airCells.entries()){
      const c:XY[]=cell.map(([x,y],j)=>[x*s,y+.34*s*sin(i+j*.58)]);
      wall.holes.push(new T.Path(boundary(c)));
      edges.push([[...c,c[0]].map(([x,y])=>[x,y,8.52]),.142]);
    }
    const g=new T.ExtrudeGeometry(wall,{depth:18.79,bevelEnabled:true,bevelSize:.093,bevelThickness:.11,bevelSegments:3});
    g.translate(0,0,back);
    add(root,'Ethmoidal labyrinth and lateral wall',g,bone);
    bundle(root,'Ethmoidal cell lining',mat(0xc78267),edges,6);
    const wallLip:XY[]=[
      [15.08,.38],[14.84,2.18],[15.46,6.5],[15.01,13.77],[14.64,17.61],
      [13.89,22.17],[11.98,25.82],[11.23,30.64],[9.31,34.31],
      [7.97,37.97],[4.91,40.24],[3.57,42.31],[4.56,43.01],
      [6.29,41.42],[9.28,38.49],[10.97,34.59],[12.81,30.99],[13.56,26.13],
      [15.53,22.75],[16.33,17.13],[16.77,12.88],[17.01,6.67],[16.43,1.89],
    ];
    solid(root,'Lateral nasal mucosa',coat,mirror(wallLip,s),8.59,18.98,.16);
  }
  solid(root,'Nasal vault',coat,bilateral([
    [.77,40.28],[2.8,40.21],[5.84,40.05],[7.21,42.54],[5.16,45.46],[.82,44.27],
  ]),8.52,18.94,.16);
  solid(root,'Cribriform plate and crista galli',bone,bilateral([
    [.18,41.22],[2.97,41.46],[5.45,41.07],[7.2,43.11],[6.02,45.2],[3.59,44.01],
    [1.69,44.04],[1.04,47.49],[.38,48.36],
  ]),8.69,19.1,.092);
  const pores=cells(root,'Trabecular spaces',mat(0xbc865e,.7),142,new T.SphereGeometry(1,6,4));
  for(let i=0;i<142;i++){
    const s=i%2?1:-1,x=rand(i+90),r=.061+.123*rand(i+591);
    const a=i<92?16.34*x:17.42+.54*sin(11*x);
    const b=i<92?-.73-.125*a-.28*x+.54*(2*rand(3*i+38)-1):4.21+21.8*x;
    pores.place(i,[s*a,b,8.545],[1.25*r,.79*r,.074],.19*sin(i));
  }
}

// Continuous two-sided septum. Changing the centreline acts on its core,
// lining and vessels together, with the crest and the roof held in place.
const bow=(y:number,z:number)=>-4.88*rise(y,1.53,13.26)*(1-rise(y,13.26,33.8))*
  (.18+.82*rise(z,back,front));
const half=(y:number)=>1.53+.378*bell(y-13,7.21)+.152*bell(y-3,3.2);
const shift=(t:number)=>rise(t,0,.5);
const grow=(t:number)=>rise(t,.75,1);

function partition(root:Host):Tick{
  const ticks:Tick[]=[];
  // Rounded rectangular mucosal envelope swept vertically. The section
  // faces are split longitudinally so the edge follows the bend in depth.
  const profile:XY[]=[];
  for(const s of sides){
    const start=s>0?front-.36:back+.36,end=s>0?back+.36:front-.36;
    for(let i=0;i<=18;i++)profile.push([s,mix(start,end,i/18)]);
    const z=s>0?back:front;
    for(let i=1;i<=4;i++){
      const a=tau*i/16;
      profile.push([s*(.8+.2*cos(a)),z+s*.36*(1-sin(a))]);
    }
    profile.push([-.8*s,z]);
    for(let i=1;i<4;i++){
      const a=tau*i/16;
      profile.push([-s*(.8+.2*sin(a)),z+s*.36*(1-cos(a))]);
    }
  }
  const envelope=patch(root,'Septal mucosa',mat(0xd4796c,.43),profile.length,68,(u,v,k)=>{
    const [side,z]=profile[Math.round(u*profile.length)%profile.length];
    const y=mix(1.01,40.81,v);
    return [side*half(y)+k*bow(y,z),y,z];
  },[0,1]);
  ticks.push(envelope.seek);
  // The anterior cartilage narrows posteriorly between the ethmoid plate
  // descending from above and the vomer rising from below.
  for(const s of [1,-1]){
    const z=s===1?front+.027:back-.027;
    const borders=s===1?[1.12,5.48,26.13,41.61]:[1.12,18.25,18.25,41.61];
    for(let i=0;i<3;i++){
      if(borders[i]===borders[i+1])continue;
      const face=patch(root,['Vomer','Quadrangular septal cartilage','Perpendicular plate of ethmoid'][i],
        mat(i===1?0xc2d4c4:ivory,.52),8,36,(u,v,k)=>{
          const y=mix(borders[i]+.137*cos(3*u),borders[i+1]+.137*cos(3*u),v);
          const w=.699+.249*bell(y-10,9)+.166*bell(y-3,2)+.116*bell(y-39,4);
          return [(2*u-1)*w+k*bow(y,z),y,z+s*.041*sin(Math.PI*u)];
        },[0,1]);
      ticks.push(face.seek);
    }
  }
  const vessels:Vessel[]=[];
  for(const s of sides){
    for(let i=0;i<5;i++){
      const y=2.42+7.4*i+.7*rand(i+7*s);
      vessels.push([seq<P>(11,(j,u)=>{
        const h=y+.74*j;
        return [s*(half(h)-.547+.133*sin(7*u+i)+.077*cos(15*u)),h,front+.037];
      }),.064+.035*rand(11*i+s)]);
    }
  }
  const branches=bundle(root,'Septal submucosal vessels',mat(0x9e4248,.47),vessels,5);
  ticks.push(flex(branches,[0,1],(x,y,z,k)=>[x+bow(y,z)*k,y,z]));
  const seek=play(...ticks);
  return t=>seek(shift(t));
}

// The lower shelf is a separate bone. The two shorter scrolls above it
// are parts of the ethmoid. Each attachment starts on the lateral wall.
const shells:XY[][]=[
  [[16.16,16.68],[13.61,16.37],[10.86,15.45],[8.96,13.85],[7.69,11.41],
   [7.36,8.74],[7.89,6.42],[9.33,5.01],[11.19,4.71],[12.72,5.42],
   [13.29,7.11],[12.69,8.32],[11.58,9.12],[11.74,10.37],[13.11,12.52],[15.81,13.83]],
  [[12.01,31.48],[10.02,30.71],[8.43,29.41],[7.08,27.48],[6.26,24.84],
   [6.11,22.16],[6.91,19.73],[8.39,18.43],[10.05,18.66],[11.13,19.81],
   [11.24,21.45],[10.22,22.83],[9.88,24.33],[10.48,26.25],[12.36,27.98]],
  [[9.26,37.97],[7.91,37.14],[6.15,36.68],[4.83,35.33],[4.48,33.62],
   [4.81,32.26],[6.14,31.73],[7.31,32.36],[7.52,33.6],[8.1,34.57],[10.03,35.37]],
];
const plates:XY[][]=[
  [[16.49,15.93],[13.17,15.23],[10.93,13.6],[9.51,11.19],[9.04,8.82],
   [9.75,7.03],[11.33,6.43],[12.17,7.17],[11.79,7.84],[10.63,8.31],
   [10.27,9.69],[10.98,11.24],[12.74,13.41],[16.45,14.97]],
  [[12.24,30.47],[10.33,29.57],[8.66,27.13],[7.61,24.29],[7.55,21.94],
   [8.19,20.33],[9.5,20.01],[10.17,20.98],[9.23,21.83],[8.68,23.89],
   [9.41,26.29],[10.69,28.08],[12.29,29.36]],
  [[9.51,37.13],[7.31,36.21],[5.87,34.65],[5.65,33.47],[6.14,32.79],
   [6.64,33.26],[7.29,34.94],[9.61,36.11]],
];
const rootX=16.02,expansion=.463;
const broaden=(x:number,k:number)=>x+(x-rootX)*expansion*k;

function scrolls(root:Host):Tick{
  const movable=group(root,'Left inferior turbinate');
  const liningMat=mat(0xc76b60,.44),bone=mat(0xf2cfa0,.58),blood=mat(0x943b46,.48);
  const contours=mat(0xe9947b,.48);
  for(const s of sides)for(let i=0;i<3;i++){
    const parent=i===0&&s>0?movable:root;
    const label=(s<0?'Right ':'Left ')+['inferior','middle','superior'][i];
    const z=[8.66,6.47,-.74][i]+s*.1;
    const wall=solid(parent,label+' turbinate mucosa',liningMat,mirror(shells[i],s),z,z-back,.236);
    const core=solid(parent,label+' conchal lamella',bone,mirror(plates[i],s),z+.112,z-back,.072);
    // Flatten the scroll slightly towards its posterior attachment.
    for(const layer of [wall,core]){
      const p=layer.geometry.attributes.position;
      for(let k=0;k<p.count;k++){
        const f=rise(z-p.getZ(k),.62,z-back),d=p.getX(k)*s;
        p.setX(k,s*(d+.52*f*rise(14-d,0,6)));
        p.setY(k,p.getY(k)+.57*f);
      }
      layer.geometry.computeVertexNormals();
    }
    const rim=curve(mirror(shells[i],s));
    const cortex=curve(mirror(plates[i],s));
    const lines:Vessel[]=[],raised:Vessel[]=[];
    raised.push([seq<P>(52,j=>{
      const q=rim.getPoint(.037+.881*j/51);
      return [q.x,q.y,z-.025];
    }),.11]);
    // Submucosal vessels run around the lamella, within the cut edge.
    for(let branch=0;branch<5;branch++){
      const low=[.061,.152,.317,.464,.638][branch];
      const high=[.312,.31,.554,.609,.827][branch];
      const line=seq<P>(14,(j,u)=>{
        const f=mix(low,high,j/13),q=rim.getPoint(f),b=cortex.getPoint(f);
        const h=.31+.12*sin(u*9+branch+s)+.083*sin(u*16)+.19*(branch%2);
        return [mix(q.x,b.x,h),mix(q.y,b.y,h),z+.023];
      });
      lines.push([line,i===2 ? .054 : branch%2 ? .059 : .099]);
    }
    bundle(parent,label+' mucosal rim',contours,raised,5);
    bundle(parent,label+' venous plexus',blood,lines,5);
    const lacunae=cells(parent,label+' venous sinusoids',mat(0x884353,.48),i===2?9:19,new T.SphereGeometry(1,7,4));
    for(let j=0;j<lacunae.o.count;j++){
      const f=.117+.59*(j+.29*rand(j+5))/lacunae.o.count;
      const q=rim.getPoint(f),b=cortex.getPoint(f),a=.34+.33*rand(j+3),r=.079+.074*rand(j+141);
      lacunae.place(j,[mix(q.x,b.x,a),mix(q.y,b.y,a),z+.017],[r,1.31*r,.058],j);
    }
  }
  return t=>{
    const k=grow(t);
    movable.scale.x=1+expansion*k;
    movable.position.x=broaden(0,k);
  };
}

// The tracer tracks follow the remaining common passage, posteriorly
// between the septal lining and the scrolls. The traces are qualitative.
const ribbons=[
  [ 3.11, 2.33,.51],[3.15, 2.25,.74],[ 7.5, 4.68,.36],
  [ 10.27, 7.63,.59],[13.57,10.62,.49],[16.2,13.25,.67],
  [19.15,16.08,.35],[22.4,20.32,.56],[25.9,23.23,.43],
  [20.48,17.56,.71],[14.65,10.73,.19],[ 9.48, 5.94,.79],
] as const;
const view:P=[-.052,.078,1];
function airflow(root:Host):Tick{
  const traces=4,steps=64;
  const seed=new T.SphereGeometry(1,9,6);
  const p=seed.attributes.position;
  for(let i=0;i<p.count;i++){
    const k=.82+.35*p.getY(i);
    p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k);
  }
  seed.computeVertexNormals();
  const glint=mat(0x9ae0e5,.34);
  glint.emissive.setHex(0x194245);glint.emissiveIntensity=.37;
  const nose=sides.map(s=>cells(root,(s<0?'Right':'Left')+' inspiratory traces',glint,ribbons.length*traces,seed));
  // Precompute every track at rest, with a rightward bow and after
  // enlargement on the left. No ray casting or integration during seek.
  const tracks=sides.map(s=>ribbons.map(([exit,entry,lane],j)=>seq(steps+1,k=>{
    const f=k/steps,z=mix(8.6,-9.72,f),height=mix(entry,exit,f),y=height+view[1]*z;
    // Keep the projected path inside the overlap of the anterior and
    // posterior openings. Otherwise a near tracer can mask deeper mucosa.
    const position=(bend:number,large:number)=>{
      if(j<2)return s*(j===0?6.22+1.06*f:10.11+1.31*f);
      let inside=0;
      for(let q=0;q<=8;q++){
        const depth=mix(back,front,q/8),h=height+view[1]*depth;
        inside=Math.max(inside,half(h)+s*(bend*bow(h,depth)-view[0]*depth));
      }
      const lower=broaden(7.08+.77*rise(height,10.46,14.26),large);
      const rim=mix(lower,5.64,rise(height,17.99,20.75))-.22;
      const margin=Math.min(.7,.425*(rim-inside));
      const x=mix(inside+margin,rim-margin,lane+.096*sin(4*f+j));
      return s*x;
    };
    const x=position(0,0),bent=position(1,0);
    return {x:x+view[0]*z,y,z,drift:bent-x,growth:s<0?0:position(1,1)-bent};
  })));
  return t=>{
    const deviation=shift(t),asym=rise(t,.42,.75),enlarge=grow(t);
    for(let h=0;h<2;h++){
      const right=h===0,field=nose[h];
      const speed=2.17*t+(right?-.7:.47)*t*t;
      for(let j=0;j<ribbons.length;j++){
        const route=tracks[h][j];
        const extra=j>=9;
        const bypass=j===0||j===7||j===4||j===2;
        const fade=right?(bypass ? .18 : 1):0;
        const load=extra?(right?0:asym*(1-.55*enlarge)):1-fade*asym;
        for(let i=0;i<traces;i++){
          const index=j*traces+i;
          const f=((i+.59*rand(13*j+h+2))/traces+speed)%1;
          const k=Math.min(Math.floor(f*steps),steps-1),a=route[k],b=route[k+1],u=f*steps-k;
          const x=a.x+deviation*a.drift+enlarge*a.growth;
          const dx=b.x+deviation*b.drift+enlarge*b.growth-x;
          const r=(j<2 ? .35 : .443)*load*rise(f,0,.081)*(1-rise(f,.883,1))*
            (right?1-.39*deviation:1+.2*asym-.44*enlarge);
          field.place(index,[x+dx*u,mix(a.y,b.y,u),mix(a.z,b.z,u)],[r,2.93*r,r],[dx,b.y-a.y,b.z-a.z]);
        }
      }
    }
  };
}

function grain(root:Host){
  const n=128,px=new Uint8Array(4*n*n);
  for(let i=0;i<n*n;i++){
    const x=tau*(i%n)/n,y=tau*Math.floor(i/n)/n;
    const f=.54+.215*sin(3*x+2*y+cos(3*y))*cos(7*y+sin(x))+.11*sin(13*x+7*y)+.19*rand(i);
    px.set([210+43*f,182+72*f,177+73*f,255],4*i);
  }
  const texture=new T.DataTexture(px,n,n);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.generateMipmaps=true;texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.repeat.set(.082,.082);texture.needsUpdate=true;
  root.traverse(o=>{
    if(!(o instanceof T.Mesh&&o.geometry instanceof T.ExtrudeGeometry))return;
    o.material.map=texture;
    const p=o.geometry.attributes.position,c=o.geometry.attributes.color;
    o.material.vertexColors=true;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const f=.958+.038*sin(x*2.37+sin(y))*cos(y*1.28);
      const depth=rise(7.4-z,0,16);
      c.setXYZ(i,f-.23*depth,f-.35*depth,f-.33*depth);
    }
  });
}

export const mechanism:Mechanism={
  title:['Nazal septum deviasyonu','Deviated nasal septum'],kind:'change',
  note:[
    'Önden bakışta kişinin sağı ekranın solunda. Kesit yakın düzlemleri birleştirir. Hava izleri temsilîdir. Aşamalar olası görünümleri karşılaştırır, bir zaman çizelgesi sunmaz.',
    'Front view of a coronal section. The person’s right is on the left of the screen. Nearby depths are shown together. Airflow is illustrative. The comparison is not a timeline.',
  ],
  sources:[
    ['Mayo Clinic','https://www.mayoclinic.org/diseases-conditions/deviated-septum/symptoms-causes/syc-20351710'],
    ['The Neuroradiology Journal · Nasal anatomy on CT','https://pmc.ncbi.nlm.nih.gov/articles/PMC7416352/'],
    ['StatPearls · Anatomy of the nose','https://www.ncbi.nlm.nih.gov/books/NBK532870/'],
    ['PubMed · Contralateral turbinate hypertrophy on CT','https://pubmed.ncbi.nlm.nih.gov/26224225/'],
  ],
  steps:[
    stage(0,[.001420,16.703524,8.467980],'İki açık pasaj','Two open passages',
      'Ortadaki septum iki burun boşluğunu ayırır. Yan duvarlardaki kıvrımlı konkaların altında meatus adı verilen geçitler uzanır.',
      'The septum separates the two nasal cavities. Spaces called meatuses run below the curved turbinates of the lateral walls.'),
    stage(.25,[-2.43858,13.263524,8.46798],'Sağa kıvrılan septum','Rightward septal bow',
      'Bu örnekte kıkırdak bölüm kişinin sağına kıvrılır. Septum yukarıda burun çatısına, aşağıda sert damağın üzerindeki kemik kreste bağlı kalır.',
      'Here the cartilage bows to the person’s right. The septum remains attached to the nasal roof above and the bony crest of the hard palate below.'),
    stage(.5,[-6.390678,12.538318,8.391418],'Sağ pasaj daralır','Narrower right passage',
      'Septumun dışbükey yüzü sağ alt konkaya yaklaşır. Aradaki hava yolu daralırken sol tarafta daha geniş bir boşluk kalır.',
      'The convex side of the septum approaches the right inferior turbinate. The passage narrows here, leaving more room on the left.'),
    stage(.75,[3.252656,11.701295,4.995725],'Asimetrik hava geçişi','Uneven airflow',
      'Bu örnekte nefes alırken sağdan daha az, soldan daha fazla hava geçer. Her deviasyon tıkanıklık hissine yol açmaz.',
      'In this example, less air passes through the right side and more through the left during inspiration. Some people have no symptoms.'),
    stage(1,[5.38,9.12,8.76],'Sol alt konkada olası büyüme','Possible left inferior turbinate enlargement',
      'Daha geniş tarafta alt konkanın kemiği ve mukozası büyüyebilir. Bu kompansatuvar büyüme sol pasajın da bir kısmını daraltır.',
      'On the wider side, the bone and lining of the inferior turbinate may enlarge. This compensatory enlargement can reduce the extra space on the left.'),
  ],
  eye:view,center:[0,20.44,-.8],size:[49,59.96],
  build(root){
    walls(root);
    const seek=play(partition(root),scrolls(root),airflow(root));
    grain(root);
    return seek;
  },
};
