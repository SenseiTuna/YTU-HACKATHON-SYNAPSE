import * as T from 'three';
import type { Mechanism } from './types.ts';
import { Tissue, cells, type P, E, L, bell, rand, fract, sin, cos, PI, tau } from './shared/g05.ts';

// Transverse section of one capillary loop. Positive h is towards the
// urinary space. s starts at the top of the section, z points out of it.
const cut=.56, back=-1.32, basal=.157, outer=.344, cy=-.178;
const waist=(z:number)=>.031*sin(z*3.3)-.031*sin(cut*3.3);
const arch=(s:number)=>.041*sin(3*tau*s)+.039*sin(5*tau*s)-.016*sin(9*tau*s);
function ring(s:number,h:number,z:number,injury=0):P{
  const a=PI/2+tau*s,w=arch(s)+waist(z);
  // An enlarged focal passage at the cut edge, away from the deposits.
  const slit=(.131+.019*sin(25*h+z*5))*injury*E(z,-.29,.096)*(E(s,.95,1)-E(1-s,.95,1));
  return [(1.975+h+w)*cos(a)+slit,cy+(1.352+h+w)*sin(a),z];
}
const sites=[.082,.221,.359,.47,.606,.754,.902];
const bulge=(s:number)=>sites.reduce((n,a,i)=>n+(.166+.077*rand(i+9))*bell((s-a)/.036),0);
function lumen(s:number,k:number){
  const edge=E(Math.min(s,1-s),.05,.084);
  return -edge*(.016+.049*bulge(s)+k*(.146+bulge(s)));
}

function capillary(root:T.Group){
  const wall=new Tissue(),edge=new Tissue(),matrix=new Tissue(),lining=new Tissue();
  // A row of through-pores extends radially from plasma to the GBM. The
  // cut grazes their axis, exposing a small scallop on each luminal rim.
  const count=40;
  for(let i=0;i<count;i++){
    const tissue=i<2||i>=count-2?edge:wall;
    const radius=.044+.012*rand(i+21);
    const tile=(u:number,v:number,d:number,k:number):P=>{
      const a=tau*u,dx=cos(a),dz=sin(a),square=1/Math.max(Math.abs(dx),Math.abs(dz));
      const rho=radius*(1+.064*sin(a*3+i));
      const s=(i+.5+dx*L(rho*count/11,.5*square,v))/count;
      const z=cut-.112+dz*L(rho,.112*square,v);
      return ring(s,L(lumen(s,k),basal,d),z-.029*E(z,cut-.052,cut)*bell((fract(s*count)-.5)/.168),k);
    };
    for(const d of [0,1]){
      tissue.surface(16,2,d?0xdf8977:0xbd635f,(u,v,k)=>tile(u,v,d,k),0xb05b59);
    }
    tissue.surface(16,2,0x803849,(u,v,k)=>tile(u,0,v,k));
    tissue.surface(6,4,0xdf8876,(u,v,k)=>{
      const s=(i+u)/count;
      return ring(s,L(lumen(s,k),basal,v),cut-.029*bell((u-.5)/.168),k);
    },0xcd736c,.091);
  }
  for(const [tissue,start,end,segments] of [
    [edge,0,.05,12],[wall,.05,.95,144],[edge,.95,1,12],
  ] as const){
    const section=(u:number)=>L(start,end,u);
    for(const plane of [0,1])tissue.surface(segments,12,plane?0xcf7a6a:0xb75657,(u,v,k)=>{
      const s=section(u);
      return ring(s,plane?basal:lumen(s,k),L(back,cut-.224,v),k);
    },plane?0xbf5e64:0x953e4a);
    tissue.surface(segments,4,0xad5559,(u,v,k)=>{
      const s=section(u);
      return ring(s,L(lumen(s,k),basal,v),back,k);
    });
    tissue.tube(0xf3a486,(u,k)=>{
      const s=section(u);
      return ring(s,lumen(s,k),cut-.029*bell((fract(s*count)-.5)/.168),k);
    },.019,segments*2,6,0xdf8c79);
  }
  for(const s of [0,1])edge.surface(12,5,0xb45751,(u,v,k)=>
    ring(s,L(lumen(s,k),basal,v),L(back,cut,u),k));
  const swell=wall.mount(root,'Fenestrated glomerular endothelium');
  const passage=edge.mount(root,'Focal endothelial injury');
  for(const d of [basal,outer])matrix.surface(142,14,0xe2b486,(u,v,k)=>ring(u,d,L(back,cut,v),k));
  for(const z of [back,cut])matrix.surface(142,5,0xe6b684,(u,v,k)=>ring(u,L(basal,outer,v),z,k),0xd49a74,.078);
  for(const s of [0,1])matrix.surface(18,4,0xd08e6a,(u,v,k)=>ring(s,L(basal,outer,v),L(back,cut,u),k));
  for(let i=0;i<5;i++)matrix.tube(i%2?0xc48566:0xffd291,(s,k)=>
    ring(s,basal+.014+.039*i+.014*sin(117*s+2.8*i),cut+.004,k),i%2?.008:.012,209,5);
  const open=matrix.mount(root,'Glomerular basement membrane');

  // Thin, initially flattened endothelial profiles project farther into
  // the lumen as their cytoplasm swells. New nuclear profiles appear in
  // the section as cellularity increases.
  for(const [i,s] of sites.entries()){
    const tilt=Math.atan2(1.34*sin(tau*s),1.98*cos(tau*s));
    const start=ring(s,-.038,.45),end=ring(s,lumen(s,1)+.014,.433);
    const r=.341+.056*rand(i+19);
    lining.oval(0xdb7a72,start,[.271,.086,.122],end,[r,.196,.209],0xd18078,tilt,22);
    const rest=i%3===1?1:.03;
    lining.oval(0x914357,ring(s,-.044,.527),[.164*rest,.056*rest,.071*rest],
      ring(s,lumen(s,1)-.012,.546),[r*.636,.114,.139],0x7d3d58,tilt,18);
    for(let j=0;j<3;j++){
      const f=s+.006*(j-1);
      lining.oval(0xbd7680,ring(f,-.057,.53),[.002,.002,.002],
        ring(f,lumen(s,1)-.021+.034*sin(i+j),.675),[.027,.024,.018],0xb46776,tilt,8);
    }
  }
  const thicken=lining.mount(root,'Endocapillary endothelial cells and nuclei');
  // Plasma recedes behind the cut plane. No opaque plug in the lumen.
  const plasma=new Tissue();
  plasma.surface(98,17,0x782f3d,(u,v)=>{
    const p=ring(u,.008,back);
    return [p[0]*v,L(cy,p[1],v),back-.38*(1-v*v)];
  },undefined,.114);
  plasma.mount(root,'Plasma in the deep lumen',.83,.7);
  return (k:number,damage:number)=>{swell(k);passage(damage);open(damage);thicken(k);};
}

const humps=[
  {s:.132,width:.036,rise:.386},{s:.324,width:.025,rise:.269},
  {s:.571,width:.029,rise:.308},{s:.842,width:.037,rise:.426},
];
// A section through the centre of each dome exposes its granular interior.
// This profile lifts the overlying podocyte on the urinary side.
function deposit(s:number,z:number){
  let rise=0;
  for(const h of humps){
    const q=1-((s-h.s)/h.width)**2-((z-cut)/.578)**2;
    if(q>0)rise+=h.rise*q**.647;
  }
  return rise;
}
function deposits(root:T.Group){
  const complexes=new Tissue(),granules=new Tissue();
  for(const [i,h] of humps.entries()){
    const at=(u:number)=>h.s+h.width*(2*u-1);
    complexes.surface(28,14,0xc38242,(u,v,k)=>{
      const s=at(u),z=cut-.578*sin(PI*u)**.628*v;
      return ring(s,outer+k*deposit(s,z),z);
    });
    complexes.surface(28,8,0xb57542,(u,v,k)=>ring(at(u),outer+k*deposit(at(u),cut)*v,cut+.002*k),0xb16834,.16);
    for(let j=0;j<45;j++){
      const s=at(.048+.904*rand(i*89+j+4)),d=deposit(s,cut)*(.096+.782*rand(j*4+3));
      const r=.014+.029*rand(7*j+11);
      granules.oval([0xe79c51,0xd58942,0xf2b35e,0x985234][j%4],ring(s,outer,cut),[0,0,0],
        ring(s,outer+d,cut+.004),[r,r*.94,r*.79],undefined,0,6);
    }
  }
  const group=new T.Group();root.add(group);
  const dome=complexes.mount(group,'Subepithelial immune deposits');
  const texture=granules.mount(group,'Granular immune deposits');
  // Granular C3 in the wall and over the deposits is a visual marker of
  // complement involvement, not a rendering of individual C3 molecules.
  const count=108;
  const markers=cells(root,'Granular C3 deposition',count,0xf1dc90,8);
  const loci=Array.from({length:count},(_,i)=>{
    const h=humps[i%4],u=rand(i+520);
    const s=i<71?h.s+h.width*1.88*(u-.5):.039+.922*u;
    const d=i<71?outer+deposit(s,cut)*(.27+.647*rand(i+27)):basal+.134*rand(i+31);
    return {s,d,r:.021+.037*rand(i+18),begin:.253+.157*rand(i+12)};
  });
  return (t:number,k:number)=>{
    group.visible=k>0;dome(k);texture(k);
    for(const [i,p] of loci.entries()){
      const r=p.r*E(t,p.begin,p.begin+.091);
      markers(i,ring(p.s,p.d,cut+.014),r,.89*r,r);
    }
  };
}

function visceral(root:T.Group){
  const feet=new Tissue(),lips=new Tissue(),stems=new Tissue(),capsule=new Tissue();
  const digits=30;
  for(let i=0;i<digits;i++){
    const flank=i<2||i>=digits-2;
    const cell=flank?lips:feet;
    const pigment=i%2?0xaf708a:0x876889;
    // Rounded secondary processes follow the noncircular capillary wall.
    // The midlines meander in depth and leave a slit between neighbours.
    cell.surface(20,18,pigment,(u,v,k)=>{
      const z=L(.596,-1.241,u);
      const taper=Math.sqrt(E(u,0,.137)*(1-E(u,.876,1)));
      const wave=.15*sin(6*u+i*.42)*sin(PI*u);
      const s=(i+.5+wave+.418*cos(tau*v)*taper)/digits;
      const base=outer+deposit(s,z)*k;
      const h=(.148+.022*sin(i+u*7))*(1+taper*sin(tau*v));
      return ring(s,base+h-.009,z,flank?k:0);
    },pigment,.078);
    if(i>0){
      const line=(u:number,v:number,k:number):P=>{
        const s=(i+.132*(v-.5)*2+.15*sin(6*u+(i-.5)*.42)*sin(PI*u))/digits;
        const z=L(.596,-1.241,u);
        return ring(s,outer+.091+deposit(s,z)*k,z,flank?k:0);
      };
      cell.surface(15,2,0xe5b190,(u,v,k)=>line(.12+.757*u,v,k));
      for(let j=0;j<5;j++)cell.tube(0xecc09f,(v,k)=>line(.139+.15*j+.02*v,v,k),.011,4,4);
    }
  }
  for(const side of [-1,1]){
    const s=side<0?.243:.736;
    const p=ring(s,.848,-.27),c=side<0?0x957494:0xb97589;
    stems.oval(c,p,[.545,.617,.551],p,undefined,c,.278*side,36,.045);
    const nucleus=ring(s,.917,.142);
    stems.oval(side<0?0x715075:0x914961,nucleus,[.286,.379,.184],nucleus,undefined,c,-.4*side,25);
    stems.oval(0xb88190,ring(s+.012,.97,.29),[.088,.094,.062]);
    for(let j=0;j<14;j++){
      const a=j*2.4,r=.018+rand(j)*.03;
      stems.oval(0xc48a9c,[p[0]+.429*cos(a),p[1]+.464*sin(a),.019],[r,r,r],undefined,undefined,undefined,0,8);
    }
    for(const dir of [1,-1]){
      const end=side<0?(dir>0?.497:.011):(dir>0?.987:.503);
      const trunk=(u:number,k:number):P=>{
        const a=L(s,end,u),z=-.394-.258*sin(PI*u)+.16*sin(9*u);
        return ring(a,.557+.178*(1-u)+deposit(a,z)*k,z);
      };
      stems.tube(c,trunk,u=>.062+.143*(1-u)**1.7,56,10);
      for(let j=1;j<=6;j++){
        const f=j/6;
        stems.tube(c,(u,k)=>{
          const start=trunk(f,k),a=L(s,end,f),z=L(start[2],j%2?.26:-.882,u);
          return ring(a+.007*sin(PI*u),L(.557+.178*(1-f),.488,u)+deposit(a,z)*k,z);
        },u=>.073-.026*u,12,7);
      }
    }
  }
  const lift=feet.mount(root,'Podocyte foot processes and slit diaphragms');
  const separate=lips.mount(root,'Pedicels beside the passage');
  const shift=stems.mount(root,'Podocytes and primary processes');

  const roof=(u:number,v:number,d=0):P=>{
    const x=L(-3.28,3.28,u),z=L(-1.271,.306,v)+.073*cos(6*u);
    return [x,2.974-.106*x*x-.164*z*z+.033*sin(4*x+z)+d,z];
  };
  for(const h of [0,.099])capsule.surface(68,15,h?0xe4ab85:0xc47e67,(u,v)=>roof(u,v,h));
  for(const side of [0,1]){
    capsule.surface(68,3,0xdf9a78,(u,v)=>roof(u,side,v*.099));
    capsule.surface(15,3,0xd18b6b,(u,v)=>roof(side,u,v*.099));
  }
  for(let i=0;i<5;i++){
    const s=(i+.505+.123*cos(i*5))/5,p=roof(s,.856,.023);
    capsule.oval(0xde9680,p,[.432,.099,.246],p,undefined,0xde9680,-.189*p[0],16);
    capsule.oval(0xa46467,roof(s,.977,.025),[.207,.074,.092],undefined,undefined,undefined,-.189*p[0],15);
  }
  capsule.tube(0xf5c598,u=>roof(u,1,.09),.016,84,6);
  capsule.mount(root,'Parietal epithelium bordering Bowman’s space');
  return (k:number,damage:number)=>{lift(k);shift(k);separate(damage);};
}

// A cut face through the cytoplasm exposes a connected, lobulated nucleus.
// The cells approach from the deep part of the capillary, not from Bowman’s space.
function inflammation(root:T.Group){
  const destinations=[
    [-.922,.178,.203,.433,.318],[.973,-.341,.146,.452,.391],
    [-.357,-.708,.17,.381,.496],[.547,.144,-.487,.344,.532],[-.837,-.384,-.57,.323,.565],
  ];
  const actors=destinations.map(([x,y,z,r,begin],i)=>{
    const group=new T.Group();root.add(group);
    const cell=new Tissue();
    const pos=(u:number,v:number):P=>{
      const a=tau*u,b=L(.911,PI,v);
      const h=1+.042*sin(8*a+i+5*b)*sin(b)+.028*sin(11*b+3*a)*sin(b);
      return [cos(a)*sin(b)*h,sin(a)*sin(b)*h,cos(b)*h];
    };
    cell.surface(32,17,0xe0bb9a,pos,undefined,.091);
    cell.surface(32,7,0xf2d6b3,(u,v)=>{
      const p=pos(u,0);return [p[0]*v,p[1]*v,L(.63,p[2],v)];
    });
    const lobes=3+i%2;
    const core=(u:number):P=>{
      const a=L(.35+.11*i,tau-.886+.097*i,u);
      return [.446*cos(a),.351*sin(a),.609];
    };
    cell.tube(0x744460,core,.09,20,7);
    for(let j=0;j<lobes;j++){
      const p=core(j/(lobes-1));
      cell.oval(0x784463,p,[.236,.294,.144],p,undefined,0x784463,j+i*.7,15,.058);
      cell.oval(0x9c5b78,[p[0]+.057,p[1]-.047,p[2]+.11],[.081,.12,.043],undefined,undefined,undefined,j,9);
    }
    for(let j=0;j<24;j++){
      const a=tau*rand(j+i+13),d=.712+.182*rand(j+71),r=.021+.037*rand(i*25+j);
      const p:P=[cos(a)*d,sin(a)*d,Math.sqrt(1-d*d)+.002];
      cell.oval(j%3?0xc48e80:0xf8deb5,p,[r,r,r],undefined,undefined,undefined,0,6);
    }
    cell.mount(group,'Neutrophil with a segmented nucleus',1,.47);
    return (t:number)=>{
      const q=E(t,begin,begin+.197);
      group.visible=q>0;
      group.position.set(x+.113*(1-q),y-.165*(1-q),L(back,z,q));
      group.rotation.z=i*2.51-.491*q;
      group.scale.setScalar(r*E(q,0,.522));
    };
  });
  return (t:number)=>actors.forEach(f=>f(t));
}

function circulation(root:T.Group){
  const lanes=[
    [-1.309,-.434,.31,.331],[-.918,.368,.346,.291],[-.437,-.892,.321,.423],
    [.612,-.812,.323,.512],[1.297,-.206,.345,.344],[.859,.433,.297,.435],
    [-.401,-.074,.282,.418],[.367,-.176,.291,.458],
  ];
  const erythrocytes=cells(root,'Intravascular erythrocytes',lanes.length,0xca3440,20,true);
  // The enlarged erythrocyte rolls edge-on to negotiate the focal defect.
  const moving=new T.Group(),disc=new Tissue();
  root.add(moving);
  disc.surface(48,25,0xd23240,(u,v,k)=>{
    const a=tau*u,b=PI*v,r=sin(b),d=1+k*(.086*sin(4*a)+.039*cos(7*a))*r;
    return [d*r*cos(a),d*r*sin(a),cos(b)*(.167+.532*r*r)];
  },0xae2737,.051);
  const change=disc.mount(moving,'Erythrocyte crossing the injured barrier',1,.355);
  const geometry=(moving.children[0] as T.Mesh).geometry;
  // Central pallor tracks the two concave faces as the cell turns edge-on.
  const c=new T.Color(0xff9b87);
  for(const attr of [geometry.getAttribute('color'),geometry.morphAttributes.color![0]]){
    const v=new T.Color();
    for(let j=0;j<attr.count;j++){
      const radius=sin(PI*(j%26)/25);
      v.fromBufferAttribute(attr,j).lerp(c,.407*(1-E(radius,.04,.632)));
      attr.setXYZ(j,v.r,v.g,v.b);
    }
  }
  const outlets=[2,6,9,12,14,19,20,24,28,29];
  const water=cells(root,'Water and small solutes',outlets.length*3,0x71c8dc,8);
  return (t:number,k:number)=>{
    for(let i=0;i<lanes.length;i++){
      const [x,y,r,end]=lanes[i];
      if(i>=6){
        const free=i===6;
        // Cells in the two patent flow lanes move centrally as neutrophils
        // arrive. They remain in the narrowing lumen throughout the scene.
        const bend=E(t,.218,.39);
        const depth=L(-.79,.195,E(t,.014,.427))+.097*cos(i*4+t*8);
        const size=r*(1-.285*bend);
        erythrocytes(i,[L(x,free?-.193:.253,bend),L(y,free?.096:-.377,bend),depth],
          size,size,size,.288*cos(i+4*t),.76+.141*sin(7*t+i));
        continue;
      }
      const transit=fract(t*1.38+i*.275+.376);
      const scale=r*(1-E(t,end-.095,end))*E(Math.min(transit,1-transit),0,.114);
      erythrocytes(i,[x+.068*sin(i+t*11),y+.046*cos(11*t+i),L(-1.017,.375,transit)],
        scale,scale,scale,.46*sin(i+transit),.91+.272*cos(6*transit+i));
    }
    const pass=E(t,.697,.991),squeeze=E(t,.602,.735)*(1-E(t,.935,.994));
    moving.position.set(.034*(1-E(t,.487,.669))+.244*E(t,.943,1),cy+L(.843,2.67,pass),.361);
    moving.rotation.set(0,.314+1.257*squeeze,-.361*(1-squeeze));
    moving.scale.set(.303-.067*squeeze,.313+.098*squeeze,.295-.015*squeeze);
    change(E(t,.863,1));
    for(let i=0;i<outlets.length*3;i++){
      const channel=i%outlets.length;
      const u=fract(i*.327+1.694*t-.241*k);
      const h=L(-.229,1.166,u),out=E(h,basal,outer);
      const slit=outlets[channel]/30,pore=(Math.floor(slit*40)+.5)/40;
      const s=L(pore,slit,out);
      const r=(.024+.028*E(h,.437,.66))*E(Math.min(u,1-u),0,.082)*(1-k*(i%4===0?.09:1));
      const p=ring(s,h,L(cut-.112,.287+.126*sin(i+u*4),out));
      water(i,p,r,r*1.46,r,tau*s);
    }
  };
}

function build(root:T.Group){
  const restrict=capillary(root),immune=deposits(root),epithelium=visceral(root);
  const recruit=inflammation(root),flow=circulation(root);
  const pose=(t:number)=>{
    const burden=E(t,.031,.267),narrow=E(t,.377,.735);
    const gap=.04*E(t,.48,.68)+.96*E(t,.657,.734)-.861*E(t,.925,.999);
    restrict(narrow,gap);immune(t,burden);epithelium(burden,gap);
    recruit(t);flow(t,narrow);
  };
  pose(0);
  return pose;
}

export const mechanism:Mechanism={
  title:['Akut glomerülonefrit · Kapillerde iltihap','Acute glomerulonephritis · Capillary inflammation'],
  kind:'change',eye:[.094,.124,1],center:[0,.159,0],size:[7.03,6.21],
  note:['Poststreptokoksik glomerülonefrit örneğinde zaman sıkıştırıldı. Bariyer ve birikimler farklı ölçeklerde büyütüldü. Eritrositin geçiş yolu, renkler ve parçacık sayıları temsilîdir.',
    'Time is compressed in this example of poststreptococcal glomerulonephritis. Deposits and barrier layers are enlarged at different scales. The red cell route, colours and particle counts are illustrative.'],
  sources:[
    ['CDC · Post-streptococcal glomerulonephritis','https://www.cdc.gov/group-a-strep/hcp/clinical-guidance/post-streptococcal-glomerulonephritis.html'],
    ['Merck Manual · Postinfectious glomerulonephritis','https://www.merckmanuals.com/professional/nephrology/glomerular-disorders/postinfectious-glomerulonephritis-pign'],
    ['Glomerular Diseases · Infection-related glomerulonephritis','https://pmc.ncbi.nlm.nih.gov/articles/PMC9677723/'],
    ['Pediatric Nephrology · Glomerular haematuria','https://pmc.ncbi.nlm.nih.gov/articles/PMC9580432/'],
  ],
  steps:[
    {at:0,title:['Açık kapiller lümen','Open capillary lumen'],point:[0.0449719,0.6699204,0.4096159],
      text:['Glomerül kapillerinde eritrositler kanda kalır. Su ve küçük moleküller (mavi) endotelden, bazal membrandan ve podosit yarıklarından Bowman boşluğuna süzülür.',
        'Red cells stay in the glomerular capillary. Water and small solutes (blue) pass through the endothelium, basement membrane and podocyte slits into Bowman’s space.']},
    {at:.25,title:['Podosit altında immün birikimler','Subepithelial immune deposits'],point:[-1.8368148,1.1162443,0.5619703],
      text:['A grubu streptokoklara bağlı boğaz veya deri enfeksiyonundan sonra bazal membran ile podositler arasında kubbe biçimli immün birikimler oluşabilir.',
        'After a group A streptococcal throat or skin infection, dome-shaped immune deposits can form between the basement membrane and the podocytes.']},
    {at:.5,title:['Kompleman ve nötrofiller','Complement and neutrophils'],point:[-0.9476807,0.1634638,0.4494821],
      text:['Kompleman aktivasyonu iltihaba katkıda bulunur. Duvar boyunca sarı tanecikler C3 birikimini gösterir. Parçalı çekirdekli nötrofiller kapillere gelir.',
        'Complement activation promotes inflammation. Yellow granules mark C3 deposits along the wall. Neutrophils with segmented nuclei enter the capillary.']},
    {at:.75,title:['Endokapiller hiperselülarite','Endocapillary hypercellularity'],point:[-1.1456284,-0.7640417,0.6908897],
      text:['Çoğalan endotel hücreleri ve lümende biriken iltihap hücreleri kanın geçebildiği alanı daraltır. Glomerüler filtrasyon azalabilir.',
        'Endothelial proliferation and inflammatory cells narrow the space available for blood flow. Glomerular filtration can fall.']},
    {at:1,title:['Hematüri ve azalan süzülme','Haematuria and reduced filtration'],point:[0.2270832,2.4691523,0.4209701],
      text:['Eritrositler hasarlı bariyerden Bowman boşluğuna geçerek idrara karışabilir. Süzülme azaldığında idrar miktarı da düşebilir.',
        'Red cells crossing the damaged barrier into Bowman’s space can cause haematuria. Reduced filtration may also lower urine output.']},
  ],
  build,
};
