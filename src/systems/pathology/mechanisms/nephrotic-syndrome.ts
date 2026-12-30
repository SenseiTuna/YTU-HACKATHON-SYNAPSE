import type { Mechanism } from './types.ts';
import type { Group } from 'three';
import { Tissue, cells, E, L, PI, tau, cos, sin, rand, fract, type P } from './shared/g05.ts';

// The y coordinate is measured from the middle of a continuous curved GBM.
// Blood runs along x below it. Ultrafiltrate leaves in the +y direction.
const step=.48, span=6.5*step, rear=-1.27, face=.89;
const arch=(x:number,z:number)=>.13-.039*x*x-.054*z*z+.029*sin(x*3+.7*z)+.014*sin(5*z-2*x);
const point=(x:number,h:number,z:number):P=>[x,arch(x,z)+h,z];
const across=(u:number)=>L(-span,span,u);
const square=(v:number)=>Math.sign(v)*Math.pow(Math.abs(v),.63);

// Staggered dissection planes expose the top of the endothelium in front
// of the GBM. Each fenestra has a lumen, inner wall and two rounded rims.
function capillary(root:Group){
  const endo=new Tissue(),matrix=new Tissue(),lining=new Tissue();
  for(let col=-6;col<=6;col++)for(let row=0;row<5;row++){
    const seed=col*5+row,x=col*step,z=rear+.54*(row+.5);
    const stagger=row===4||row<2||col%2===0;
    const mx=stagger ? .077*(rand(seed+13)-.5) : 0,mz=stagger ? .096*(rand(seed+23)-.5) : 0;
    const segments=row===4 ? 24 : 16;
    const radius=.118+.019*rand(seed+2);
    const tile=(u:number,f:number,h:number,r=radius)=>{
      const a=tau*u,dx=cos(a),dz=sin(a),outer=1/Math.max(Math.abs(dx),Math.abs(dz));
      const d=r*(1+.059*sin(3*a+seed)+.026*cos(5*a));
      return point(x+mx*(1-f)+dx*L(d,.24*outer,f),h,z+mz*(1-f)+dz*L(.93*d,.27*outer,f));
    };
    for(const side of [-1,1]){
      endo.surface(segments,2,side>0?0xd68470:0xb85558,(u,v)=>tile(u,v,-.21+side*(.073+.012*sin(PI*v))));
      endo.surface(segments,row===4?2:1,0xf2ae87,(u,v)=>tile(u,0,-.21+side*(.05+.023*v),radius-.022*cos(v*PI/2)));
    }
    endo.surface(segments,1,0x853e48,(u,v)=>tile(u,0,L(-.26,-.16,v),radius-.022));
  }
  endo.surface(104,4,0xc97768,(u,v)=>point(across(u),L(-.283,-.137,v),1.43));
  for(const side of [-1,1])
    endo.surface(40,4,0xc7796a,(u,v)=>point(side*span,L(-.283,-.137,v),L(rear,1.43,u)));
  // Luminal glycocalyx, deliberately much finer than the pores.
  for(let i=0;i<112;i++){
    const x=across(rand(i)),z=1.33+.093*rand(i+61),size=.026+.043*rand(3*i+11);
    endo.tube(0xe7a78f,u=>point(x+.017*sin(4*u+i),-.276-size*u,z+.012*u),.005,4,4);
  }
  endo.mount(root,'Fenestrated capillary endothelium');

  for(const side of [-1,1]){
    matrix.surface(96,18,0xe3ba87,(u,v)=>point(across(u),side*.136,L(rear,face,v)));
    matrix.surface(18,4,0xe0b084,(u,v)=>point(side*span,L(-.136,.136,v),L(rear,face,u)));
    matrix.surface(96,4,0xe1b184,(u,v)=>point(across(u),L(-.136,.136,v),side>0?face:rear));
  }
  for(let j=0;j<9;j++)
    matrix.tube(j%2?0xbf8665:0xf5cea1,u=>point(across(u),.029*(j-4)+.015*sin(21*u+j)+.009*sin(56*u-4*j),
      face+.003+.004*cos(53*u+2*j)),j===0||j===8?.016:.008,116,5);
  matrix.mount(root,'Continuous glomerular basement membrane');

  // The opposite wall curves out towards the observer below the opened capillary.
  const far=(u:number,v:number,h=0):P=>{
    const a=PI*v,x=across(u);
    const ripple=.019*sin(17*u+11*v)*sin(PI*v);
    return point(x,-1.076+(.793+h)*cos(a),rear-(.33+h)*sin(a)+2.38*v**4+ripple);
  };
  for(const h of [0,.146])lining.surface(70,38,h?0xc97869:0x87353e,(u,v)=>far(u,v,h));
  for(const side of [0,1])lining.surface(38,3,0xbc5e5d,(u,v)=>far(side,u,.146*v));
  lining.surface(72,4,0xd48474,(u,v)=>far(u,1,.146*v));
  for(let i=0;i<5;i++)lining.tube(i%2?0xa5494a:0xe7957c,u=>far(u,.992-i*.009+.002*sin(17*u+i)),.016,86,6);
  for(let i=0;i<30;i++){
    const start=rand(i+53)*.836,v=.21+.626*rand(i+65);
    lining.tube(i%2?0x953d47:0x733541,u=>far(start+.164*u,v+.029*sin(i+3*u),-.008),
      u=>.009*sin(PI*u),14,5);
  }
  const nucleus=point(-2.14,-1.782,.42);
  lining.oval(0xb76565,nucleus,[.6,.178,.38],nucleus,undefined,0xb76565,.07);
  lining.oval(0x753754,point(-2.15,-1.656,.43),[.355,.102,.21]);
  lining.mount(root,'Opened glomerular capillary');
}

// Two podocytes approach from opposite sides of the curved capillary.
// Their secondary processes interdigitate. Alternating boundaries recede
// towards the parent branches, replacing long fingers with broad flat bases.
const seam=(i:number,z:number,k:number)=>(i-5)*step+.019*sin(5*z+i)
  -(i%2?k*.383*Math.tanh(5*(z+.19+.062*sin(i))):0);
const space=(k:number)=>L(.135,.078,k);
function visceralLayer(root:Group){
  const feet=new Tissue(),bridges=new Tissue(),bodies=new Tissue();
  for(let i=0;i<10;i++){
    const sign=i%2?1:-1,base=sign*.89-.16;
    const tissue=i%2?0xc68196:0x9677a0;
    const size=.475+.09*rand(i+41);
    const height=(u:number,k:number,w:number)=>
      L(size,.265,k)*(.61+.39*E(w,.09,.46))*(1-.12*u+.055*cos(u*8+i));
    feet.surface(38,24,tissue,(u,v,k)=>{
      const z=base-1.735*sign*u;
      const a=seam(i,z,k),b=seam(i+1,z,k),w=b-a;
      const taper=Math.sqrt(E(u,0,.083)*(1-E(u,.91,1)));
      const x=.5*(a+b)+.5*(w-space(k))*square(cos(tau*v))*taper;
      const h=height(u,k,w);
      return point(x,.131+.5*h*(1+square(sin(tau*v))*taper),z);
    },i%2?0xc0778e:0x9e7298,.08);
    // Raised cytoskeletal folds follow the long axes of the processes.
    for(const offset of [-.16,.12]){
      feet.tube(i%2?0xd193a4:0xaf8fb6,(v,k)=>{
        const u=.084+.817*v,z=base-1.735*sign*u;
        const a=seam(i,z,k),w=seam(i+1,z,k)-a;
        const h=height(u,k,w);
        return point(a+w*.5+offset*(w-space(k)),.13+h*.986,z);
      },(u,k)=>L(.013,.004,k)*(.22+.78*sin(PI*u)),27,5);
    }
  }
  // The slit diaphragm sits just above the GBM. Its changing fine junctions
  // are illustrative, not enlarged holes through the basement membrane.
  for(let i=1;i<=9;i++){
    const at=(u:number,k:number,off:number,h:number):P=>{
      const z=L(-.91,.571,u);
      return point(seam(i,z,k)+off*space(k),.231+h+.01*sin(14*z+i)-.045*k,z);
    };
    bridges.surface(48,2,0xc5a582,(u,v,k)=>at(u,k,(v-.5)*1.22,0),0x9f7776);
    for(let j=0;j<15;j++){
      const p=(j+.25)/15;
      bridges.tube(0xf6dbab,(u,k)=>at(p+.021*u,k,(u-.5)*1.27,.008+.008*sin(u*PI)),
        (_,k)=>L(.016,j%3===0?.011:.002,k),5,5,0xe5bd9d);
    }
  }
  const flatten=feet.mount(root,'Interdigitating podocyte foot processes');
  const remap=bridges.mount(root,'Slit diaphragms');

  for(const sign of [-1,1]){
    const c=sign>0?0xc3798d:0x92729c,light=sign>0?0xe39b9e:0xbb97bc;
    const z=sign*.89-.16;
    const center=point(2.68*sign,.813,z-.14);
    bodies.oval(c,center,[.629,.639,.536],center,undefined,c,.34*sign,42,.053);
    const nucleus=point(2.81*sign,.96,z+.204);
    bodies.oval(sign>0?0x974d71:0x6f527f,nucleus,[.345,.328,.206],nucleus,undefined,c,-.39*sign,28);
    bodies.oval(sign>0?0xb46a85:0x856392,point(2.9*sign,1.01,z+.378),[.089,.082,.055]);
    for(let j=0;j<18;j++){
      const angle=j*2.4,r=.046*rand(j+13)+.019;
      bodies.oval(light,point(sign*2.68+.48*cos(angle),.835+.505*sin(angle),z+.149+.051*sin(7*angle)),
        [r*1.45,r,r],undefined,undefined,light,angle,8);
    }
    const branch=(u:number,k:number)=>{
      const x=sign*L(2.58,-1.981,u);
      return point(x,L(.288,.245,k)+.298*(1-E(u,0,.21))+.035*cos(11*u),z-.047*sin(14*u));
    };
    bodies.tube(c,(u,k)=>branch(u,k),(u,k)=>(.213-.124*u+.12*(1-E(u,0,.22)))*(1-.26*k),74,16);
    const tip=branch(1,0),flatTip=branch(1,1);
    bodies.oval(c,tip,[.088,.09,.09],flatTip,[.069,.067,.067],c,0,12);
    for(let j=0;j<5;j++){
      // Short necks anchor the moving bases in the primary branch.
      const i=2*j+(sign>0?1:0);
      bodies.tube(c,(u,k)=>{
        const depth=z-.268*sign*u;
        const x=(seam(i,depth,k)+seam(i+1,depth,k))/2;
        const source=branch((2.58-x*sign)/4.561,k);
        return [x,L(source[1],arch(x,depth)+L(.43,.288,k),u),L(source[2],depth,u)];
      },(u,k)=>L(.097,.14,u)*(1-.196*k),10,9);
    }
    // The peripheral podocyte wraps onto the cut ends of the same wall.
    for(let j=0;j<3;j++){
      const x=sign*(2.504+.224*j);
      bodies.tube(c,(u,k)=>point(x+sign*.042*sin(u*5+j),.247+(.33-.046*k)*(1-E(u,0,.41)),
        z-.156-sign*1.474*u),u=>(.142-.025*u)*Math.sqrt(1-E(u,.89,1)),34,11);
    }
  }
  const adjust=bodies.mount(root,'Podocyte cell bodies and primary processes');
  return (k:number)=>{flatten(k);remap(k);adjust(k);};
}

function urinarySpace(root:Group){
  // Parietal epithelium opposite the capillary leaves Bowman's space open
  // at the cut face. The tubule and systemic fluid compartments are off field.
  const capsule=new Tissue();
  const shell=(u:number,v:number,h=0):P=>{
    const x=across(u),z=L(-1.83,-.23,v)+.1*sin(5*u);
    return [x,2.292-.058*x*x+.036*sin(7*x+z)+.058*cos(z*3)+h-.64*(1-v)**3,z];
  };
  for(const h of [0,.11])capsule.surface(82,14,h?0xe4ad88:0xc68268,(u,v)=>shell(u,v,h));
  for(const s of [0,1]){
    capsule.surface(82,3,0xefbc96,(u,v)=>shell(u,s,.11*v));
    capsule.surface(14,3,0xd4967f,(u,v)=>shell(s,u,.11*v));
  }
  for(let i=0;i<6;i++){
    const u=(i+.53+.118*sin(4*i))/6,p=shell(u,.82,.002);
    capsule.oval(0xce897b,p,[.39,.116,.24],p,undefined,0xce897b,-.109*p[0],18);
    capsule.oval(0x9e626f,shell(u,.947,.016),[.214,.08,.102],undefined,undefined,0x9e626f,-.109*p[0],14);
  }
  capsule.tube(0xf5c59b,u=>shell(u,1,.094),.016,110,6);
  for(let i=0;i<24;i++){
    const start=.82*rand(i+83);
    capsule.tube(i%2?0xeeb496:0xcd937e,u=>shell(start+u*.17,.12+.8*rand(i+44)+.04*sin(7*u+i),.109),
      u=>.009*sin(PI*u),14,5);
  }
  capsule.mount(root,'Parietal layer of Bowman’s capsule');
}

function build(root:Group){
  capillary(root);
  const flatten=visceralLayer(root);
  urinarySpace(root);
  const blood=cells(root,'Capillary erythrocytes',7,0xc82e3c,24,true);
  const fluid=cells(root,'Water and small solutes',32,0x60c8d3,9);
  const circulating=18,transfer=16;
  const albumin=cells(root,'Albumin',3*(circulating+transfer),0xffbf46,10);
  const protein=(index:number,p:P,r:number,angle:number)=>{
    const [x,y,z]=p;
    for(let j=0;j<3;j++){
      const a=angle+j*2.13;
      albumin(3*index+j,[x+.524*r*cos(a),y+.48*r*sin(a),z+.32*r*cos(a+.4)],
        .74*r,.558*r,.643*r,a+.51);
    }
  };
  const channels=Array.from({length:32},(_,i)=>{
    const edge=2+2*(i%4),x=(edge-5)*step;
    return {x,edge,z:i%8<4?.08:.62,drift:(rand(i+272)-.29)*1.25,
      phase:Math.floor(i/8)*.25+rand(i%8+402)};
  });
  // Follow a real fenestra, then a surviving filtration slit. The circulating
  // and filtered tracers use different display scales at the narrow junction.
  const path=(i:number,u:number,k:number)=>{
    const {x,edge,z,drift}=channels[i];
    const h=L(-.639,1.715,u);
    const rise=E(h,-.104,.134),leave=E(h,.516,1.714);
    const depth=z-.32*rise*(z>.3?1:0)+leave*drift;
    const off=seam(edge,depth,k)-x;
    const dx=-.253*(1-E(h,-.64,-.352))+off*rise;
    const lateral=.387*sin(2.14*i+u*3)+.115-.135*x;
    return point(x+dx+leave*lateral,h,depth);
  };
  const pose=(t:number)=>{
    const k=E(t,.036,.504);
    flatten(k);
    for(let i=0;i<7;i++){
      const u=fract((i+.55)/7+.439*t),x=across(u);
      const r=(.392+.034*rand(i))*E(Math.min(u,1-u),0,.084);
      blood(i,point(x,-1.117+.087*sin(i*3.3+u*6),.096+.595*sin(i*3+1.4)),r,r,r,
        .346*sin(6*u+i),.759+.433*cos(i+u*7));
    }
    for(let i=0;i<32;i++){
      const u=fract(channels[i].phase+1.713*t);
      const r=.041*E(Math.min(u,1-u),0,.058)*(1-.38*E(u,.24,.34)*(1-E(u,.41,.51)));
      fluid(i,path(i,u,k),r,1.6*r,r,.05*sin(7*i));
    }
    for(let i=0;i<circulating;i++){
      const u=fract((i+.238)/circulating+.645*t);
      const h=i%2?-.542+.07*sin(i*3+8*u):-1.414+.147*cos(i+3*u);
      const r=.079*E(Math.min(u,1-u),0,.04)*(1-E(t,.54,.98)*(i%3===0?1:0));
      protein(i,point(across(u),h,.912+.218*sin(i+u*12)),r,i+u*9);
    }
    for(let i=0;i<transfer;i++){
      // Successive groups are recruited as permeability changes. None of the
      // red cells uses this path. Counts illustrate direction, not mass balance.
      const start=.332+i*.027;
      const u=E(t,start,start+.327)*(.931-.094*Math.floor(i/4)+.032*sin(i*1.8))+.052*E(t,start+.298,1);
      const appear=E(t,start-.072,start);
      const r=appear*L(.026,.093,E(Math.abs(u-.31),.111,.209));
      const p=path(i,u,k);
      p[0]+=.39*E(t,start+.272,1);
      protein(i+circulating,p,r,i+u*6);
    }
  };
  pose(0);
  return pose;
}

export const mechanism:Mechanism={
  title:['Nefrotik sendrom · Glomerülden albümin kaybı','Nephrotic syndrome · Glomerular albumin loss'],
  kind:'change',eye:[.12,.52,1],center:[0,.054,0],size:[6.78,5.78],
  note:['Minimal değişiklik hastalığı olası nedenlerden biridir. Zaman sıkıştırıldı. Katmanlar farklı düzlemlerde kesildi, hücre ve molekül boyutları görünürlük için değiştirildi. Ödem kesit dışındadır.',
    'Minimal change disease is one possible cause. Time is compressed. Staggered cuts and adjusted cell and molecule sizes reveal the layers. Systemic oedema is outside this section.'],
  sources:[
    ['Merck Manual · Minimal change disease','https://www.merckmanuals.com/professional/nephrology/glomerular-disorders/minimal-change-disease'],
    ['Molecular design of the kidney filtration barrier','https://pmc.ncbi.nlm.nih.gov/articles/PMC7358502/'],
    ['NIDDK · Nephrotic syndrome in adults','https://www.niddk.nih.gov/health-information/kidney-disease/nephrotic-syndrome-adults'],
    ['Nephrotic syndrome complications · Oedema','https://pmc.ncbi.nlm.nih.gov/articles/PMC9168581/'],
  ],
  steps:[
    {at:0,title:['Seçici filtrasyon','Selective filtration'],point:[-0.4900898,-0.1737226,1.0759181],
      text:['Su ve küçük moleküller (mavi) gözenekli endotel, bazal membran ve podosit yarıklarından geçer. Eritrositler ve albüminin (sarı) büyük kısmı kanda kalır.',
        'Water and small solutes (blue) cross the fenestrated endothelium, basement membrane and podocyte slits. Red cells and most albumin (gold) stay in the blood.']},
    {at:.25,title:['Podosit uzantıları yassılaşır','Foot processes flatten'],point:[-0.246328,0.5625786,0.1572665],
      text:['Komşu podositlerin birbirine geçen ayaksı uzantıları genişleyip kısalır. Elektron mikroskobunda bu görünüm ayaksı uzantı silinmesi olarak adlandırılır.',
        'Interlocking foot processes of neighbouring podocytes broaden and shorten. This appearance on electron microscopy is called foot process effacement.']},
    {at:.5,title:['Bariyerin seçiciliği azalır','The barrier becomes less selective'],point:[0.4785342,0.3336483,0.0677852],
      text:['Uzantılar arasındaki yarık diyaframlarının düzeni değişir. Bu örnekte albümine geçirgenlik artarken bazal membran kesintisiz kalır.',
        'Slit diaphragms between the processes are reorganised. In this example, permeability to albumin increases while the basement membrane remains continuous.']},
    {at:.75,title:['Albümin Bowman boşluğuna geçer','Albumin enters Bowman’s space'],point:[-0.5404942,1.7191299,0.8391767],
      text:['Artık daha fazla albümin kapillerden Bowman boşluğundaki süzüntüye geçer. Eritrositler bu örnekte damar içinde kalır.',
        'More albumin now passes from the capillary into the filtrate in Bowman’s space. In this example red cells remain inside the vessel.']},
    {at:1,title:['Proteinüri ve ödem','Proteinuria and oedema'],point:[1.2205216,1.7730231,0.0360084],
      text:['Tübüllerin geri emebildiğinden fazla albümin idrarla kaybedilir. Kandaki albüminin azalması ve böbrekte tuz ve su tutulması ödeme katkıda bulunabilir.',
        'Albumin that exceeds tubular reabsorption is lost in urine. Low blood albumin and renal salt and water retention can contribute to oedema.']},
  ],
  build,
};
