import * as T from 'three';
import type { Mechanism } from './types.ts';
import { Fibres, type P, ease, grain, grains, rand, step, v } from './shared/g03.ts';
import { type Tick, type XY, ball, bundle, cord, flex, mat, patch, path, solid, tint } from './shared/g02.ts';

const {abs,cos,sin,PI,sqrt,hypot}=Math;
const mix=T.MathUtils.lerp;
const resistance=(t:number)=>ease(.025,.265,t);
const pressure=(t:number)=>ease(.258,.528,t);
const loss=(t:number)=>.36*ease(.51,.755,t)+.64*ease(.73,1,t);
const bell=(x:number,w:number)=>Math.exp(-((x/w)**2));

// Two enlarged dissections of the right eye, both with anterior upwards.
// Left: from the pupillary axis to the limbus. The iris root is fixed and
// the inner corneal surface never advances into the filtration angle.
function anterior(root:T.Group,ticks:Tick[]){
  function tissue(name:string,colour:number,outline:XY[],z:number,depth:number,roughness=.52){
    const body=solid(root,name,mat(colour,roughness),outline,z,depth,.019);
    const pos=body.geometry.attributes.position;
    const tones=new T.BufferAttribute(new Float32Array(pos.count*3),3);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),d=pos.getZ(i);
      const stria=.055*sin(37*y+4*sin(3*x)+d*6)+.044*sin(74*y-24*x+7*sin(3*x));
      const shade=.94+stria+.03*cos(53*x+37*d);
      tones.setXYZ(i,shade,shade,shade);
    }
    body.material.vertexColors=true;
    body.geometry.setAttribute('color',tones);
    return body;
  }
  const cornea=tissue('Corneal stroma',0x9dbec7,[
    [-8.09,3.12],[-8.07,3.83],[-6.91,3.77],[-5.05,3.38],[-3.57,2.74],[-2.51,2.04],
    [-2.29,1.46],[-2.69,1.5],[-3.75,2.12],[-5.13,2.69],[-6.54,3.01]],.01,1.6,.24);
  cornea.material.transparent=true;cornea.material.opacity=.82;cornea.material.depthWrite=false;
  cornea.material.forceSinglePass=true;
  const layers:[P[],number][]=[];
  for(let j=0;j<7;j++){
    const u=j/6;
    layers.push([[[-8.075,3.14+.62*u,.026],[-6.61,3.04+.62*u,.026],[-5.05,2.68+.636*u,.026],
      [-3.6,2.065+.59*u,.026],[-2.49,1.493+.54*u,.026]],j%6===0?.025:.009]);
  }
  bundle(root,'Corneal lamellae',mat(0xd5e3dd,.3),layers);

  tissue('Sclera and scleral spur',0xe1c9a3,[
    [-2.62,2.15],[-1.91,1.87],[-1.12,1.18],[-.51,.14],[-.31,-1.23],[-.27,-2.74],
    [-.73,-2.97],[-1.21,-1.62],[-1.52,-.43],[-2.09,.22],[-2.15,.44],[-1.52,.71],
    [-1.44,1.25],[-2.43,1.43]],-.015,1.38);
  tissue('Ciliary muscle',0xa2553e,[
    [-2.22,.34],[-1.68,.036],[-1.37,-.51],[-.72,-2.9],[-1.12,-2.7],
    [-1.79,-2.11],[-2.28,-1.23],[-2.59,-.59]],.008,1.17);
  const fibres:[P[],number][]=[];
  for(let j=0;j<10;j++){
    const a=j/9;
    fibres.push([[[-2.16-.26*a,.15-.45*a,.035],[-1.75-.48*a,-.45-.51*a,.035],
      [-1.28-.44*a,-1.64-.3*a,.035],[-.84-.23*a,-2.63,.035]],.014]);
  }
  bundle(root,'Meridional muscle bundles',mat(0xda8765),fibres);
  tissue('Ciliary processes',0x753f32,[
    [-2.25,.18],[-2.31,-.41],[-1.87,-1.38],[-1.29,-2.39],[-1.58,-2.27],
    [-2.23,-1.7],[-2.8,-1.91],[-2.94,-1.8],[-2.61,-1.49],[-3.19,-1.58],
    [-3.36,-1.44],[-2.84,-1.08],[-3.49,-1.13],[-3.57,-.91],[-3.02,-.56],
    [-3.27,-.49],[-3.18,-.28],[-2.58,-.23]],.033,.95);
  bundle(root,'Capillaries of the ciliary processes',mat(0xd4664e),[
    [[[-1.7,-1.91,.063],[-2.27,-1.39,.063],[-2.54,-.72,.063],[-3.14,-.4,.063]],.052],
    [[[-2.47,-.91,.064],[-2.93,-.78,.064],[-3.39,-.96,.064],[-2.99,-.96,.064]],.033],
    [[[-2.29,-1.33,.064],[-2.73,-1.29,.064],[-3.15,-1.44,.064]],.039],
  ]);
  const lens=tissue('Lens equator and anterior pole',0xb9cfbd,[
    [-8.1,.206],[-7.04,.14],[-5.68,-.19],[-4.71,-.73],[-4.24,-1.45],
    [-4.29,-2.03],[-4.89,-2.88],[-6.37,-3.65],[-8.07,-3.88]],-.01,1.63,.27);
  lens.material.transparent=true;lens.material.opacity=.89;lens.material.forceSinglePass=true;
  const lamellae:[P[],number][]=[],zonules:[P[],number][]=[];
  for(let j=0;j<12;j++){
    const s=.976-j*.062;
    lamellae.push([[[-8.05,-1.75+1.98*s,.013],[-8+1.91*s,-1.75+1.72*s,.013],
      [-8+3.24*s,-1.75+1.03*s,.013],[-8+3.8*s,-1.75,.013],
      [-8+3.07*s,-1.75-1.32*s,.013],[-8+1.44*s,-1.75-1.94*s,.013],[-8,-1.75-2.11*s,.013]],.011]);
    const u=j/11;
    zonules.push([[[-2.34-.69*u,-1.68+.42*u,-.065],[-3.68,-2.09+.87*u,-.058],
      [-4.79+.48*sin(u*PI),-2.81+2.14*u,-.04]],.021]);
  }
  bundle(root,'Lens fibres',mat(0xe4e5cc),lamellae);
  bundle(root,'Zonular fibres',mat(0xe2cca0),zonules);
  tissue('Iris pigment epithelium',0x442a22,[
    [-6.45,.86],[-6.34,.57],[-5.12,.397],[-3.49,-.013],[-2.48,-.249],
    [-2.14,.28],[-4.29,.41]],.005,1.08);
  tissue('Iris stroma',0x467e74,[
    [-6.39,.68],[-6.44,.95],[-6.21,1.12],[-5.57,.989],[-5.2,1.047],[-4.62,.898],
    [-3.79,.75],[-3.27,.65],[-2.65,.58],[-2.12,.348],[-2.45,-.149],[-3.56,.078],
    [-5.17,.487]],.044,1.04);
  ball(root,'Pupillary sphincter',mat(0x79543a),[-6.15,.849,.047],[.234,.179,.09]);
  const iris:[P[],number][]=[];
  for(let j=0;j<10;j++){
    const u=.052*j;
    iris.push([[[-6.05,.64+.77*u,.067],[-5.25,.52+u,.075],[-4.25,.33+u,.073],
      [-3.3,.141+u,.067],[-2.56,.019+.9*u,.065]],.012+rand(j)*.012]);
  }
  bundle(root,'Iris stromal strands',mat(0x94ab76),iris);

  // A back surface inside the open fluid space supplies depth and
  // illustrates the pressure change without distending the entire globe.
  const water=tissue('Aqueous humour',0x3a7b89,[
    [-8.06,.17],[-8.06,3.14],[-6.49,3.05],[-5.07,2.72],[-3.58,2.08],[-2.4,1.433],
    [-1.61,1.2],[-1.69,.53],[-2.18,.28],[-2.76,-.735],[-3.34,-1.182],[-4.43,-1.493],[-5.76,-.435]],-.81,.44,.24);
  const load=tint(water.material,0xbd7639);
  tissue('Trabecular spaces',0x5a5145,[
    [-2.52,1.48],[-1.45,1.32],[-1.39,.65],[-2.14,.34],[-2.33,.72]],-.084,.85);
  const beams=new Fibres();
  for(let j=0;j<7;j++){
    const u=j/6;
    beams.add([v(-2.46+.77*u,1.465,.022),v(-2.37+.77*u,1.1,.043),v(-2.25+.72*u,.74,.05),
      v(-2.18+.626*u,.362+.36*u,.02)],.042,.032,9,7);
  }
  for(let j=0;j<7;j++){
    const u=j/6;
    beams.add([v(-2.21-.207*u,.513+.865*u,.021),v(-1.91-.12*u,.66+.732*u,.032),
      v(-1.56-.069*u,.734+.54*u,.04)],.025,.023,8,7);
  }
  const mesh=beams.mesh(root,mat(0xe0bf81));
  mesh.name='Trabecular beams';
  const darken=tint(mesh.material,0xa2572b);
  const matrix=grains(root,48,0xd59351,9);
  matrix.name='Juxtacanalicular tissue';
  ball(root,'Schlemm canal lumen',mat(0x22455b,.35),[-1.418,.984,.027],[.248,.423,.071]);
  const circumference:P[]=Array.from({length:32},(_,i)=>[-1.418+.248*cos(i*PI/16),.984+.423*sin(i*PI/16),.062]);
  cord(root,'Schlemm canal wall',mat(0xe1c59c),circumference,.041,true);
  const out:P[]=[[-1.42,.983,.108],[-1.158,.865,.09],[-.952,.53,.091],[-.677,.189,.091],[-.449,-.177,.091]];
  const collector=cord(root,'Collector channel',mat(0x72aab5,.37),out,.092);
  const dim=tint(collector.material as T.MeshStandardMaterial,0x405e76);
  cord(root,'Episcleral vein',mat(0x74516a,.39),[[-.781,.52,.066],[-.5,-.021,.07],[-.306,-.7,.07],
    [-.207,-1.31,.052],[-.24,-2.39,.052]],.126);
  // A single continuous path: ciliary process, posterior chamber,
  // pupil, anterior chamber, trabecular spaces, canal and collector.
  const stream=path([[-3.27,-.621,.116],[-3.86,-.41,.117],[-5.22,.158,.125],[-6.37,.352,.133],
    [-6.987,.709,.138],[-7.014,1.527,.132],[-6.33,2.372,.114],[-5.12,2.283,.123],
    [-3.72,1.703,.115],[-2.698,1.061,.12],[-2.29,.939,.141],[-1.81,1.008,.178],
    ...out,[-.303,-.75,.2],[-.236,-1.6,.2]]);
  const beads=grains(root,51,0xc7f4f7,10);
  beads.name='Aqueous flow through the open angle';
  beads.material.emissive.setHex(0x235768);
  const len=stream.getLengths(360),entrance=len[200]/len[360],exit=len[240]/len[360];
  const tangent=v(),pt=v();
  ticks.push(t=>{
    const block=resistance(t);
    load(pressure(t));darken(block);dim(block);
    for(let i=0;i<48;i++){
      const u=rand(i+53),d=rand(i+119);
      const r=(.014+.049*block)*(.72+.34*rand(i+79));
      grain(matrix,i,pt.set(-1.706-.344*d-.058*u,.676+u*.632,.093),r,r*1.33,r);
    }
    matrix.instanceMatrix.needsUpdate=true;
    // Gradual reduction of downstream markers models increased resistance.
    // An open set of spaces remains patent throughout.
    for(let i=0;i<51;i++){
      const phase=(i/51+.869*t)%1;
      const u=phase-.048*block*ease(.65,.82,phase)*(1-ease(.824,1,phase));
      stream.getPointAt(u,pt);stream.getTangentAt(u,tangent);
      const downstream=ease(entrance,exit,u);
      const fade=(1-block*downstream*(i%4===0?.15:1))*ease(0,.023,u)*(1-ease(.966,1,u));
      const r=(.07+.014*cos(21*i))*Math.max(fade,.0001);
      pt.y+=.052*sin(i*2.71)*(1-downstream);
      grain(beads,i,pt,r,r*1.63,r,tangent);
    }
    beads.instanceMatrix.needsUpdate=true;
  });
}

const centre=4.14,extent=3.83;
const keys=[0,.25,.5,.625,.75,.875,1];
const loading=(t:number)=>.21*pressure(t)+.79*loss(t);
const radius=(x:number,z:number)=>hypot(x-centre,z);
const base=(r:number)=>.223+.042*r*r;
const lamina=(r:number,t:number)=>-.607-.935*loading(t)*(1-.72*ease(0,1.85,r));
const surface=(r:number,t:number)=>{
  const a=loss(t);
  const margin=.46+.955*a;
  const rim=.73+base(r)+.197*bell(r-1.57,.36)-(.21+.12*bell(r-1.54,.7))*a;
  const floor=.405-.22*pressure(t)-1.16*a+.104*r*r;
  return mix(floor,rim,ease(margin-.26,margin+.378,r));
};
const radial=(r:number,a:number,y:number):P=>[centre+r*cos(a),y,-r*sin(a)];

// Right: a meridian through the optic nerve head. The floor and the
// neuroretinal rim share one height function with the retinal vessels.
// No part of the disc is scaled bodily to simulate excavation.
function nerveHead(root:T.Group,ticks:Tick[]){
  const patchAt=(name:string,c:number,n:number,h:number,field:(u:number,w:number,t:number)=>P,dynamic=true)=>{
    const section=patch(root,name,mat(c),n,h,field,dynamic?keys:undefined);
    if(dynamic)ticks.push(section.seek);
    return section.o;
  };
  type Level=(r:number,t:number)=>number;
  function layer(name:string,c:number,r0:number,r1:number,y0:Level,y1:Level,dynamic=false){
    for(const a of [0,PI]){
      patchAt(name,c,74,6,(u,w,t)=>{
        const r=mix(r0,r1,u);
        return radial(r,a,mix(y0(r,t),y1(r,t),w));
      },dynamic);
    }
    patchAt(name,c,74,6,(u,w,t)=>radial(r1,PI*u,mix(y0(r1,t),y1(r1,t),w)),dynamic);
  }
  const deep:Level=r=>base(r)-1.68;
  const choroid:Level=r=>base(r)-.32;
  const scleralEdge:Level=r=>base(r)-.645;
  const pigmentLayer:Level=r=>base(r)-.183;
  const inner:Level=r=>base(r)+.41;
  layer('Peripapillary sclera',0xd9bd9f,1.87,extent,deep,scleralEdge);
  layer('Choroidal bed',0x783430,1.87,extent,scleralEdge,choroid);
  layer('Retinal pigment epithelium',0x522c29,1.87,extent,choroid,pigmentLayer);
  layer('Outer and inner retina',0xcb795b,1.87,extent,pigmentLayer,inner);
  layer('Retinal nerve fibre layer',0xf1ba73,1.87,extent,inner,surface,true);
  patchAt('Posterior sclera',0xd4b696,70,10,(u,w)=>{
    const r=mix(1.87,extent,w);
    return radial(r,u*PI,deep(r,0));
  },false);

  const lower:Level=()=>-4.08;
  const plate:Level=(r,t)=>lamina(r,t)-.311;
  layer('Retrolaminar nerve',0xc38c53,0,1.87,lower,plate,true);
  layer('Lamina cribrosa',0xe3c6a1,0,1.87,plate,lamina,true);
  layer('Prelaminar axon bundles',0xd78455,0,1.87,lamina,surface,true);
  patchAt('Distal optic nerve section',0xdcb579,64,12,(u,w)=>radial(w*1.87,PI*u,-4.08),false);
  for(const sign of [1,-1]){
    const sheaths:XY[]=[[1.8,-1.17],[2.17,-1.1],[2.11,-2.4],[2.05,-4.03],
      [1.84,-4.08],[1.824,-3.27],[1.814,-2.13]];
    solid(root,'Optic nerve sheath',mat(0xd4c1a7),sheaths.map(([x,y])=>[centre+x*sign,y]),.013,.38,.02);
  }
  // The visible half of the disc has a warm rim and paler cup floor.
  const roof=patchAt('Disc, cup and neuroretinal rim',0xffffff,97,77,(u,w,t)=>{
    const r=.0001+w*(extent-.0001);
    return radial(r,u*PI,surface(r,t));
  });
  const colours=roof.geometry.attributes.color,detail=colours.array.slice();
  const blush=new T.Color(0xe0966e),pale=new T.Color(0xf9ddad),fundus=new T.Color(0xae5335),temp=new T.Color();
  ticks.push(t=>{
    for(let j=0;j<=77;j++){
      const r=j*extent/77;
      temp.copy(pale).lerp(blush,ease(.32+.96*loss(t),.75+.92*loss(t),r))
        .lerp(fundus,ease(1.795,2.047,r));
      for(let i=0;i<=97;i++){
        const n=j*98+i,d=detail[n*3]*(.935+.046*sin(i*1.6+sin(j*.11)));
        colours.setXYZ(n,d*temp.r,d*temp.g,d*temp.b);
      }
    }
    colours.needsUpdate=true;
  });
  const bed:[P[],number][]=[],plexus:[P[],number][]=[];
  for(const sign of [-1,1]){
    for(let j=0;j<19;j++){
      const r=1.93+j*.101;
      for(let b=0;b<3;b++){
        const h=base(r)-.089+.159*b;
        bed.push([[[centre+sign*r,h,.015],[centre+sign*(r+.035),h+.047,.02],
          [centre+sign*(r+.022),h+.086,.018]],.023+.012*rand(j+3*b)]);
      }
      const y=base(r)-.473;
      plexus.push([[[centre+sign*r,y-.063,.008],[centre+sign*(r+.073),y+.03,.019],
        [centre+sign*(r+.062),y+.075,.012]],.038]);
    }
  }
  bundle(root,'Retinal cellular strata',mat(0xf2a780),bed);
  bundle(root,'Choroidal vessels',mat(0xbe5141),plexus);
  const plateLines:[P[],number][]=[];
  for(let j=-12;j<=12;j++){
    const x=j*.146;
    plateLines.push([[[centre+x,lamina(abs(x),0)-.046,.042],
      [centre+x+.021,-.754,.055],[centre+x-.028,-.899,.042]],.047]);
  }
  const pores=bundle(root,'Lamina pores',mat(0x986c4f),plateLines);
  ticks.push(flex(pores,keys,(x,y,z,t)=>[x,y+lamina(abs(x-centre),t)-lamina(0,0),z]));
  // Each surviving fascicle turns from the inner retina into the nerve.
  // Resample the upper contour as the cup grows rather than pulling a
  // straight chord across the excavation. Loss is accentuated at the poles.
  for(let k=0;k<4;k++){
    const lines:[P[],number][]=[];
    for(const sign of [-1,1])for(let j=0;j<4;j++){
      const i=j*4+k,f=i/16;
      const ax=.305+f*1.426;
      const points:P[]=[];
      for(let l=0;l<=32;l++){
        const u=l/32,r=mix(3.812,ax,u);
        const offset=.044+.235*f;
        const high=surface(r,0)-offset;
        const y=mix(high,lamina(ax,0)-.16,ease(.752,1,u));
        points.push([centre+sign*(r+.017*sin(21*u+i)),y,.042+.009*cos(i)]);
      }
      for(let l=1;l<=8;l++){
        const u=l/8;
        points.push([centre+sign*(ax+.041*sin(u*PI*2+i)-.043*u),mix(-.772,-4.056,u),.041]);
      }
      lines.push([points,.035+.012*rand(i)]);
    }
    const axons=bundle(root,'Cut retinal axons '+k,mat(k%2?0xf9c776:0xffda90,.43),lines,6);
    // Use a continuous deformation across the full depth of the section.
    // Thin selected bundles in place, preserving the integrity of the others.
    ticks.push(flex(axons,keys,(x,y,z,t)=>{
      const r=abs(x-centre),top=surface(r,0);
      const dz=surface(r,t)-top;
      const q=ease(-.77,top-.34,y);
      const shift=mix((lamina(r,t)-lamina(r,0))*ease(-4,-.79,y),dz,q);
      return [x,y+shift,z];
    }));
    axons.material.transparent=true;axons.material.depthWrite=false;
    axons.material.forceSinglePass=true;
    ticks.push(t=>{axons.material.opacity=k===0?1:1-ease(.55+.114*(k-1),.764+.112*(k-1),t)});
  }
  // Artery and vein rise near the disc centre, then branch over the rim.
  for(const s of [-1,1]){
    const vessels=new Fibres();
    const source=v(centre+s*.091,surface(.235,0)+.052,-.211);
    vessels.add([v(centre+s*.1,-4.04,.032),v(centre+s*.135,-1.91,.056),
      v(centre+s*.114,-.692,.063),v(centre+s*.09,.23,.062),source],.091,.068,42,10);
    function onDisc(r:number,a:number){
      return v(...radial(r,a,surface(r,0)+.048));
    }
    for(const side of [-1,1]){
      const angle=(r:number)=>side>0?.39+.18*sin(.95*r)+.105*s:PI-.38-.17*sin(.91*r)+.107*s;
      const trunk=[source];
      for(let i=0;i<=20;i++){
        const r=.352+3.38*i/20;
        trunk.push(onDisc(r,angle(r)));
      }
      vessels.add(trunk,.071,.033,64,9);
      for(let j=0;j<4;j++){
        const start=1.03+j*.54;
        const points=Array.from({length:15},(_,i)=>{
          const u=i/14,r=mix(start,3.71,u);
          return onDisc(r,angle(r)+(j%2?-.216:.446)*side*ease(-.12,1,u));
        });
        vessels.add(points,.041,.013,31,6);
      }
    }
    const tree=vessels.mesh(root,mat(s>0?0xa33429:0x682d47,.34));
    tree.name=s>0?'Central retinal artery':'Central retinal vein';
    ticks.push(flex(tree,keys,(x,y,z,t)=>{
      const r=radius(x,z);
      return [x,y+(surface(r,t)-surface(r,0))*ease(-4,.28,y),z];
    }));
  }
}

export const mechanism:Mechanism={
  title:['Primer açık açılı glokom','Primary open-angle glaucoma'],
  kind:'change',eye:[0,.54,1],center:[0,-.02,-.73],size:[16.9,9.3],
  note:['Sağ gözün ön bölümü solda, optik sinir başı sağda farklı ölçeklerde büyütüldü. Yalnızca trabeküler dışa akım gösteriliyor. Bu örnekte basınç yükselir. Normal göz içi basıncında da glokom gelişebilir.',
    'Two views of the right eye at different scales show the anterior segment on the left and the optic nerve head on the right. Only trabecular outflow is shown. Pressure rises in this example. Glaucoma can also occur at normal eye pressure.'],
  sources:[
    ['National Eye Institute · Glaucoma and eye pressure','https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/glaucoma/glaucoma-and-eye-pressure'],
    ['American Academy of Ophthalmology · EyeWiki','https://eyewiki.org/Primary_Open-Angle_Glaucoma'],
    ['Aqueous Humor Dynamics · A review','https://pmc.ncbi.nlm.nih.gov/articles/PMC3032230/'],
    ['American Ophthalmological Society · Optic nerve head','https://pmc.ncbi.nlm.nih.gov/articles/PMC1809896/'],
  ],
  steps:[
    step(0,[-6.477092,.503407,.121424],'Aköz hümörün yolu','Aqueous flow',
      'Siliyer çıkıntılardan salgılanan sıvı irisin arkasından göz bebeğine, oradan ön kamaraya geçer. İris ile kornea arasındaki açı açıktır.',
      'Fluid from the ciliary processes flows behind the iris and through the pupil into the anterior chamber. The angle between the iris and cornea is open.'),
    step(.25,[-2.111569,1.11358,.077083],'Açı açık, direnç artmış','Open angle, increased resistance',
      'Açı açık kalır. Trabeküler ağdan Schlemm kanalına geçiş zorlaşır. Açık renkli akım işaretlerinin daha azı toplayıcı kanala ulaşır.',
      'The angle remains open. Resistance to flow through the trabecular meshwork into Schlemm’s canal increases. Fewer pale flow markers reach the collector channel.'),
    step(.5,[-5.726,1.96,-.81],'Göz içi basıncı yükselir','Eye pressure rises',
      'Sıvı üretimi sürerken dışa akım zorlaşınca basınç yükselebilir. Ön kamaradaki sıcak renk basınç artışını simgeler.',
      'If fluid production continues while drainage is impaired, pressure can rise. The warmer colour in the anterior chamber represents this pressure increase.'),
    step(.75,[4.9,-1.044314,.088497],'Sinir lifleri zorlanır','Stress on nerve fibres',
      'Sağdaki kesitte liflerin geçtiği gözenekli destek tabakası geriye doğru eğilir. Retina gangliyon hücrelerinin aksonları zarar görebilir.',
      'In the right section the porous support plate, the lamina cribrosa, bows backwards. The axons of retinal ganglion cells passing through it can be injured.'),
    step(1,[5.778431,.671571,0],'Çanak genişler, rim incelir','Cup enlargement and rim thinning',
      'Sinir lifleri kayboldukça optik diskin merkezindeki çanak genişleyip derinleşir. Çanağın çevresindeki nöroretinal rim ve komşu sinir lifi tabakası incelir.',
      'As nerve fibres are lost, the central optic cup widens and deepens. The surrounding neuroretinal rim and adjacent retinal nerve fibre layer become thinner.'),
  ],
  build(root){
    const ticks:Tick[]=[];
    anterior(root,ticks);
    nerveHead(root,ticks);
    return t=>{for(const update of ticks)update(t)};
  },
};
