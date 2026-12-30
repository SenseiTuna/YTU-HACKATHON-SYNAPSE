import type {Mechanism} from './types.ts';
import {
  BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4,
  Mesh, MeshStandardMaterial, SphereGeometry, Vector3,
} from 'three';

const {PI,sin,cos,abs,exp,hypot,round,pow} = Math;
const tau=2*PI;
type Point=[number,number,number];
type Paint=(u:number,v:number,end:number)=>Color;
type Shape=(u:number,v:number,end:number)=>Point;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const power=(v:number,e:number)=>Math.sign(v)*pow(abs(v),e);
const bell=(v:number)=>exp(-v*v);
const smooth=(t:number,from:number,to:number)=>{
  const u=Math.max(0,Math.min(1,(t-from)/(to-from)));
  return u*u*(3-2*u);
};
function randomStream() {
  let state=17043;
  return ()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
}

// All surfaces of a follicle share one indexed buffer. The endpoints share
// connectivity, so the intermediate pose is independent of seek direction.
function batch(dynamic=false) {
  const rest:number[]=[],late:number[]=[],rgb:number[]=[],stain:number[]=[],ix:number[]=[];
  function grid(cols:number,rows:number,shape:Shape,paint:Paint,closed=true) {
    const first=rest.length/3, stride=cols+(closed?0:1);
    for(let j=0;j<=rows;j++)for(let i=0;i<stride;i++){
      const u=i/cols,v=j/rows;
      rest.push(...shape(u,v,0)); rgb.push(...paint(u,v,0).toArray());
      if(dynamic){late.push(...shape(u,v,1));stain.push(...paint(u,v,1).toArray());}
      if(j===rows||i===cols)continue;
      const a=first+j*stride+i,b=first+j*stride+(i+1)%stride;
      ix.push(a,b,a+stride,b,b+stride,a+stride);
    }
  }
  function mesh(name:string,roughness=.62) {
    const g=new BufferGeometry();
    g.setIndex(ix);
    g.setAttribute('position',new Float32BufferAttribute(rest,3));
    g.setAttribute('color',new Float32BufferAttribute(rgb,3));
    g.computeVertexNormals();
    if(dynamic){
      const p=g.getAttribute('position'),n=g.getAttribute('normal');
      const end=new Float32BufferAttribute(late,3);
      g.setAttribute('position',end);g.deleteAttribute('normal');g.computeVertexNormals();
      g.morphAttributes.position=[end];
      g.morphAttributes.normal=[g.getAttribute('normal')];
      g.morphAttributes.color=[new Float32BufferAttribute(stain,3)];
      g.setAttribute('position',p);g.setAttribute('normal',n);
    }
    const m=new Mesh(g,new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness}));
    m.name=name;
    return m;
  }
  return {grid,mesh};
}
type Batch=ReturnType<typeof batch>;

// Centre, semiaxes, radial thickness of the single epithelial layer,
// residual radius and delay. A few follicles remain intact throughout.
const units = [
  [-.35,.09,1.034,.923,.209,.59,.035],
  [-1.64,1.09,.575,.51,.151,.78,.077],
  [.96,1.185,.696,.549,.16,.88,.15],
  [-2.108,-.157,.568,.683,.156,.96,.11],
  [1.66,-.033,.693,.643,.174,.33,0],
  [.39,-1.335,.625,.503,.152,1,.11],
  [-1.053,-1.246,.65,.502,.158,.17,.098],
  [-.364,1.514,.484,.397,.131,1,.1],
  [1.787,-1.127,.481,.412,.133,.88,.14],
];
const startingZ=(id:number)=>.164+.035*sin(id*1.85);
const damage=(id:number,t:number)=>smooth(t,.332+units[id][6],.838+units[id][6]);

function follicle(id:number) {
  const [cx,cy,rx,ry,thickness,remain]=units[id];
  const wet=batch(true),epithelium=batch(true);
  const avg=(rx+ry)/2,count=round(tau*(avg-thickness*.5)/thickness);
  const loss=1-remain;
  function at(u:number,r:number,z:number,end:number):Point {
    const a=u*tau;
    const injury=loss*end;
    const variation=.015*sin(3*a+id)+.023*cos(4*a-id)+.009*cos(7*a+id);
    const collapse=injury*(.15*sin(4*a-id)+.17*cos(3*a+id)+.06*sin(8*a));
    const radial=r*(1+variation+collapse);
    return [cx+rx*radial*cos(a)+.058*injury,cy+ry*radial*sin(a)-.044*injury,
      startingZ(id)+z+.016*r*cos(2*a+id)-.119*injury];
  }
  const lumen=(end:number)=>end?Math.max(.038,remain-thickness/avg*(1+loss*.3)):1-thickness/avg;
  // The colloid cap fills the cut lumen, with a shallow meniscus against
  // the apical cell border and a gently mottled intrafollicular store.
  wet.grid(56,14,(u,v,end)=>{
    const radial=1-v;
    const z=(.066*(1-radial**2)-.026*radial**12+.005*sin(42*u+3*v)*radial)*(1-end*loss);
    return at(u,(lumen(end)+.011)*radial,z,end);
  },(u,v,end)=>{
    const fleck=.048*sin(tau*4*u+9*v)*sin(tau*5*u-14*v);
    return new Color('#b66343').lerp(new Color('#f9be72'),.21+.46*smooth(v,0,.72)+fleck*(1-v))
      .lerp(new Color('#9c6257'),loss*end*.78);
  });
  // Curved posterior wall and the basement membrane at the section rim.
  epithelium.grid(44,10,(u,v,e)=>{
    const r=mix(1,remain,e),a=PI*(v-1)*.5;
    return at(u,r*cos(a),r*avg*.86*sin(a)-.072,e);
  },(_u,v)=>new Color('#914950').lerp(new Color('#c47a6f'),v));
  epithelium.grid(64,7,(u,v,e)=>{
    const r=mix(1,remain,e);
    return at(u,r*(1+.014*cos(tau*v)),r*.02*sin(tau*v)-.022,e);
  },(u,_v,e)=>new Color('#ebbc9c').lerp(new Color('#bb8678'),e*loss).multiplyScalar(.94+.05*sin(tau*u*26)));

  const preserved=Math.max(3,round(count*remain));
  for(let i=0;i<count;i++){
    const a=round(i*preserved/count),b=round((i+1)*preserved/count);
    // Surviving neighbours move together. Several sectors of the central
    // follicle also lose their epithelial covering near the infiltrate.
    const sector=id===0?bell((i-1)/2.1)+.82*bell((i-19)/1.9):id===4?bell((i-9)/3):0;
    const survival=Math.max(.025,(b-a)*(1-.95*sector));
    const position=(lateral:number,radial:number,z:number,e:number):Point=>{
      const fraction=e?survival:1;
      const u=e?((a+b)*.5+.505*lateral*fraction)/preserved:(i+.5+.505*lateral)/count;
      const inside=lumen(e),outside=e?remain:1;
      const r=mix(inside,outside,.5+radial*.5*fraction);
      return at(u,r,z*thickness*fraction*(1-.48*loss*e)-.072*(1-fraction)+.01*sin(i*2+id),e);
    };
    const tone=.88+.075*sin(i*6.68+id)+.039*cos(i*4);
    epithelium.grid(12,7,(u,v,e)=>{
      const altitude=(v-.5)*PI, span=power(cos(altitude),.42);
      return position(span*power(sin(tau*u),.39),span*power(cos(tau*u),.39),
        .5*power(sin(altitude),.41)-.42,e);
    },(u,v,e)=>new Color('#da9282').lerp(new Color('#f4c2a6'),.16+.46*v+.12*cos(tau*u))
      .lerp(new Color('#b76555'),loss*e).multiplyScalar(tone));
    const bias=.13+.09*sin(i*3+id);
    epithelium.grid(10,6,(u,v,e)=>{
      const angle=(v-.5)*PI;
      return position(.51*sin(tau*u)*cos(angle),bias+.465*cos(tau*u)*cos(angle),.10+.19*sin(angle),e);
    },(u,v,e)=>new Color('#804361').lerp(new Color('#4a2d50'),e*.51).multiplyScalar(.95+.12*sin(18*u)*sin(12*v)));
  }
  const wall=epithelium.mesh('follicular-epithelium-'+id);
  const colloid=wet.mesh('thyroglobulin-colloid-'+id,.32);
  return {wall,colloid,update(t:number) {
    const f=damage(id,t);
    wall.morphTargetInfluences![0]=f;
    colloid.morphTargetInfluences![0]=f;
  }};
}

// Connective tissue and capillaries occupy the spaces between the follicles.
function bed(root:Group) {
  const matrix=batch(), vessels=batch(), rand=randomStream();
  function outline(a:number) {
    return 1+.047*sin(a*5+.8)+.022*cos(a*7)+.017*sin(a*13)+.009*sin(a*31+.4);
  }
  const surface=(x:number,y:number)=>-.028+.028*sin(4*x+2*y)*cos(8*y-2*x)+.018*sin(17*x+11*y);
  matrix.grid(168,55,(u,v)=>{
    const a=tau*u;
    const r=outline(a)*(1-v);
    const x=3.12*r*cos(a),y=2.13*r*sin(a);
    return [x,y,surface(x,y)-.14*(1-v)**21];
  },(u,v)=>{
    const x=3.12*(1-v)*cos(tau*u),y=2.13*(1-v)*sin(tau*u);
    const mottling=.14*sin(11*x+3*y)*sin(6*y+4*x)+.075*cos(18*y-4*x);
    return new Color('#a56367').lerp(new Color('#eeb79b'),.32+mottling+rand()*.19);
  });
  matrix.grid(168,17,(u,v)=>{
    const a=tau*u,r=outline(a)*cos(PI*v/2);
    const x=3.12*r*cos(a),y=2.13*r*sin(a);
    return [x,y,-.168+(surface(x,y)+.028)*(1-v)-1.08*sin(PI*v/2)**.75];
  },(u,v)=>new Color('#b76c65').lerp(new Color('#693e49'),v).multiplyScalar(.95+.1*sin(92*u+6*v)));
  // Fine, gently curling stromal fibres and spindle nuclei. Keep them below
  // the exposed cells so that they appear as the injured tissue involutes.
  for(let i=0;i<270;i++){
    const angle=tau*rand(),distance=Math.sqrt(rand())*.92;
    const x=3.12*distance*cos(angle),y=2.13*distance*sin(angle);
    const axis=angle+1.1+rand(),dx=cos(axis),dy=sin(axis),length=.079+.15*rand();
    const fiber=i%5!==0;
    const pigment=new Color(fiber?'#e6b498':'#814c64').multiplyScalar(.83+.18*rand());
    matrix.grid(5,6,(u,v)=>{
      const along=(v-.5)*length*(fiber?1.65:.62);
      const r=sin(PI*v)*(fiber ? .009:.016);
      const side=r*cos(tau*u)+.027*sin(7*v+i)*(fiber?1:.28);
      const X=x+dx*along-dy*side,Y=y+dy*along+dx*side;
      return [X,Y,surface(X,Y)+.009+r*sin(tau*u)];
    },()=>pigment);
  }

  const channels:Point[][]=[
    [[-.315,-1.91,.017],[-.36,-1.47,.068],[-.294,-1.014,.114],[.246,-.726,.082],
      [.631,-.502,.077],[.813,-.18,.103],[.794,.315,.069],[.558,.652,.09],[.195,1.06,.06],[.186,1.73,.003]],
    [[.631,-.502,.077],[1.015,-.666,.073],[1.42,-.732,.085],[1.967,-.702,.106],[2.57,-.614,.02]],
    [[.794,.315,.069],[1.139,.566,.095],[1.687,.765,.064],[2.43,.987,.016]],
    [[-2.83,.48,.028],[-2.253,.574,.044],[-1.758,.533,.11],[-1.49,.283,.097],[-1.448,-.333,.084],[-1.757,-.795,.052],[-2.19,-1.05,.008]],
    [[-1.49,.283,.097],[-1.211,.721,.078],[-.879,1.044,.076],[-.951,1.616,.019]],
    [[-1.448,-.333,.084],[-1.188,-.594,.077],[-.84,-.782,.081],[-.294,-1.014,.114]],
  ];
  for(const [index,pts] of channels.entries()){
    const curve=new CatmullRomCurve3(pts.map(p=>new Vector3(...p)));
    const count=pts.length*8;
    const samples=curve.getSpacedPoints(count),frames=curve.computeFrenetFrames(count,false);
    const r=index===0 ? .062:index===3 ? .051:.039;
    vessels.grid(10,count,(u,v)=>{
      const k=round(v*count);
      const width=r*(1+.074*sin(v*23+index)+.035*cos(v*50));
      return samples[k].clone().addScaledVector(frames.normals[k],cos(tau*u)*width)
        .addScaledVector(frames.binormals[k],sin(tau*u)*width).toArray();
    },(u,v)=>new Color('#8c263f').lerp(new Color('#cb5e54'),.38+.13*sin(14*v+index)+.12*sin(2*PI*u)));
    for(let k=4;k<count-2;k+=8){
      const p=samples[k],dir=curve.getTangentAt(k/count);
      vessels.grid(7,5,(u,v)=>{
        const a=(v-.5)*PI;
        return [p.x+dir.x*.058*sin(a)-dir.y*.018*cos(a)*sin(tau*u),
          p.y+dir.y*.058*sin(a)+dir.x*.018*cos(a)*sin(tau*u),p.z+r+.011*cos(a)*cos(tau*u)];
      },()=>new Color('#78384c'));
    }
  }
  root.add(matrix.mesh('interfollicular-stroma'),vessels.mesh('perifollicular-capillaries',.45));
}

// Each lymphocyte has a dense nucleus occupying most of the cell and
// a thin rim of basophilic cytoplasm. All cells share one draw call.
function infiltrate(root:Group) {
  const cell=batch(),rand=randomStream();
  for(const nucleus of [false,true]){
    const r=nucleus ? .806:1;
    cell.grid(8,5,(u,v)=>{
      const a=(v-.5)*PI;
      return [r*cos(a)*cos(tau*u),r*cos(a)*sin(tau*u),r*sin(a)+(nucleus ? .51:0)];
    },(u,v)=>new Color(nucleus?'#412749':'#816796').multiplyScalar(.93+.13*cos(13*u+7*v)));
  }
  const proto=cell.mesh('lymphocyte');
  const seeds:{x:number;y:number;z:number;r:number;delay:number;source:Point}[]=[];
  function populate(cx:number,cy:number,spread:number,qty:number,start:number,source:Point){
    const target=seeds.length+qty;
    for(let pass=0;seeds.length<target&&pass<6000;pass++){
      const a=rand()*tau,radius=spread*Math.sqrt(rand());
      const x=cx+radius*cos(a),y=cy+.84*radius*sin(a);
      const r=.042+.023*rand();
      const z=.104+.106*rand()+.064*(1-radius/spread);
      if(hypot(x/3.12,y/2.13)>.919)continue;
      if(seeds.some(s=>hypot(x-s.x,y-s.y,.7*(z-s.z))<(s.r+r)*.96))continue;
      // Exclude the lumen even late in the process. Cells occupy space
      // relinquished by a follicle only after its wall has retracted.
      let delay=start+rand()*.148;
      let permitted=true;
      for(const [i,[fx,fy,rx,ry,,rest]] of units.entries()){
        const d=hypot((x-fx)/rx,(y-fy)/ry);
        if(d<rest+.146){permitted=false;break;}
        if(d<1.08) {
          const fraction=(1.08-d)/(1-rest);
          delay=Math.max(delay,.401+units[i][6]+.391*fraction);
        }
      }
      if(permitted)seeds.push({x,y,z,r,delay,source});
    }
  }
  populate(.82,.05,.66,77,.075,[.813,-.18,.103]);
  populate(-1.32,-.537,.494,47,.082,[-1.448,-.333,.084]);
  populate(1.791,-.32,.848,107,.21,[1.42,-.732,.085]);
  populate(-.942,-1.194,.719,79,.275,[-.84,-.782,.081]);
  populate(.034,.851,.454,32,.133,[.558,.652,.09]);
  populate(-.05,-.725,.487,33,.194,[.246,-.726,.082]);
  populate(1.96,.725,.455,29,.12,[1.687,.765,.064]);
  populate(-1.16,.692,.449,26,.156,[-1.211,.721,.078]);
  const cells=new InstancedMesh(proto.geometry,proto.material,seeds.length);
  cells.frustumCulled=false;cells.name='interstitial-lymphocytes';
  root.add(cells);
  const matrix=new Matrix4();
  return (t:number)=>{
    for(let i=0;i<seeds.length;i++){
      const p=seeds[i];
      const progress=smooth(t,p.delay,p.delay+.121);
      const r=p.r*(.00001+.99999*progress);
      // A short, staggered recruitment movement, never through a lumen.
      const lag=.15*(1-progress);
      matrix.makeScale(r,r*(1+.045*sin(i)),r*.92);
      matrix.setPosition(mix(p.x,p.source[0],lag),mix(p.y,p.source[1],lag),p.z-.076*(1-progress));
      cells.setMatrixAt(i,matrix);
    }
    cells.instanceMatrix.needsUpdate=true;
  };
}

// Small amber highlights track release across the basal (capillary-facing)
// surface. They are qualitative markers, distinct from the central colloid.
function secretion(root:Group) {
  const sites:[Point,Point,number][]=[
    [[.636,-.071,.194],[.811,-.123,.163],0],
    [[.573,.472,.207],[.71,.495,.142],0],
    [[-.498,-.802,.173],[-.373,-.961,.155],0],
    [[1.05,.231,.18],[.811,.202,.135],4],
    [[1.47,-.624,.186],[1.415,-.737,.127],4],
    [[-.527,-1.143,.179],[-.328,-1.247,.135],6],
    [[-1.552,.021,.18],[-1.466,.068,.152],3],
    [[.694,-.933,.212],[.755,-.61,.145],5],
    [[1.441,.818,.208],[1.535,.72,.117],2],
  ];
  const dots=new InstancedMesh(new SphereGeometry(1,10,7),
    new MeshStandardMaterial({color:'#ffdc84',roughness:.36}),sites.length*2);
  dots.name='hormone-release';dots.frustumCulled=false;root.add(dots);
  const matrix=new Matrix4();
  return (t:number)=>{
    for(let i=0;i<sites.length*2;i++){
      const [a,b,id]=sites[i>>1];
      const d=damage(id,t);
      const u=(t*3.75+i*.517)%1;
      const size=.037*(.00001+sin(PI*u)**.54)*(id===3||id===5||id===2?1-.27*d:1-.99999*d);
      matrix.makeScale(size,size,size);
      matrix.setPosition(mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)+.033*sin(PI*u));
      dots.setMatrixAt(i,matrix);
    }
    dots.instanceMatrix.needsUpdate=true;
  };
}

export const mechanism:Mechanism = {
  title:['Hashimoto tiroiditinde folikül kaybı','Follicle loss in Hashimoto thyroiditis'],
  kind:'change',
  note:[
    'Büyütülmüş doku kesitinde altın renkli izler hormon salımını simgeler. Süre ve parçacık sayısı temsildir. Hashimoto tiroiditinde bezin işlevi uzun süre normal kalabilir.',
    'In this magnified section, gold highlights represent hormone release. Timing and particle counts are illustrative. Thyroid function can remain normal for years in Hashimoto thyroiditis.',
  ],
  sources:[
    ['Endotext · Hashimoto’s Thyroiditis','https://www.ncbi.nlm.nih.gov/books/NBK285557/'],
    ['American Thyroid Association','https://www.thyroid.org/hashimotos-thyroiditis/'],
    ['University of Leeds · The Histology Guide','https://histology.leeds.ac.uk/home/glandular/thyroid/'],
  ],
  eye:[.045,-.234,1],center:[0,0,-.28],size:[6.78,4.62],
  steps:[
    {at:0,title:['Kolloid ve folikül epiteli','Colloid and follicular epithelium'],
      text:['Tek sıra epitel hücresi kolloidi çevreler. Burada depolanan tiroglobulin, tiroid hormonlarının yapımında kullanılır.',
        'A single layer of follicular cells surrounds the colloid. Thyroglobulin in the colloid is used to make thyroid hormones.'],
      point:[-.35,.09,.23]},
    {at:.305,title:['Lenfositler birikiyor','Lymphocytes accumulate'],
      text:['Küçük, koyu mor çekirdekli lenfositler foliküllerin arasına yerleşir. Bu erken evrede epitel halkaları hâlâ seçilir.',
        'Small lymphocytes with dark purple nuclei accumulate between follicles. At this early stage the epithelial rings are still distinct.'],
      point:[.878,.144,.218]},
    {at:.558,title:['Epitel hasarı','Epithelial injury'],
      text:['Otoimmün iltihap bazı foliküllerin duvarını bozar. Sağdaki folikül küçülürken komşularının bir kısmı korunur.',
        'Autoimmune inflammation damages the lining of some follicles. The follicle on the right shrinks while some neighbours remain intact.'],
      point:[1.501,.212,.081]},
    {at:.791,title:['İşlevsel doku azalıyor','Loss of functioning tissue'],
      text:['Ortadaki folikülün epitelinde boşluklar oluşur. Hasar gören hücrelerin yerinde lenfosit kümeleri belirginleşir.',
        'Gaps form in the central follicle’s lining. Lymphocyte clusters become prominent where follicular cells have been lost.'],
      point:[.261,.175,.089]},
    {at:1,title:['Hormon üretimi yetersiz','Insufficient hormone production'],
      text:['Sağlam hücreler hâlâ kılcal damarlara hormon verir. Bu örnekte toplam sentez azalır, serbest T4 düşer ve hipofiz daha fazla TSH salgılar.',
        'Surviving cells still release hormone into capillaries. In this example overall synthesis declines, free T4 falls and the pituitary releases more TSH.'],
      point:[-1.511,.043,.2]},
  ],
  build(root){
    bed(root);
    const follicles=units.map((_,i)=>follicle(i));
    for(const f of follicles)root.add(f.wall,f.colloid);
    const recruit=infiltrate(root),release=secretion(root);
    const update=(progress:number)=>{
      const t=Math.max(0,Math.min(1,progress));
      for(const f of follicles)f.update(t);
      recruit(t);release(t);
    };
    update(0);
    return update;
  },
};
