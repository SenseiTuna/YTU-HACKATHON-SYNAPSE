import type {Mechanism} from './types.ts';
import * as T from 'three';
import {Tissue, cells, curve, stream, E, L, rand, fract, cos, sin, PI, tau} from './shared/g05.ts';

function build(root:T.Group){
  const tissue=new Tissue(),bed=new Tissue(),branches=new Tissue();
  const contour=curve([-1.25,2.43,0],[-1.31,1.51,0],[-1.97,.964,0],[-1.92,.148,0],
    [-1.606,-.921,0],[-.81,-1.207,0],[.25,-1.193,0],[1.13,-1.185,0],[2.013,-.51,0],
    [2.006,.527,0],[1.692,1.33,0],[1.65,2.43,0]);
  tissue.surface(145,34,0xd58b7a,(u,v)=>{
    const [x,y]=contour(u,0);
    return [L(.14,x,v),L(.42,y,v),-.62*Math.sqrt(1-v*v)-.031];
  });
  // Complete the exposed stromal face between the incoming and returning limbs.
  tissue.surface(40,18,0xd58b7a,(u,v)=>[
    L(.14,L(-1.25,1.65,u),v),L(.42,2.43,v),-.62*Math.sqrt(1-v*v)-.031]);
  tissue.tube(0xf2b393,contour,u=>.112+.023*sin(73*u),148,10);
  for(let i=0;i<101;i++){
    const u=(i+.43)/101,p=contour(u,0),q=contour(u+.002,0);
    const h=Math.atan2(q[1]-p[1],q[0]-p[0]);
    tissue.oval(i%4?0xb66366:0x8d5560,[p[0],p[1],.099],[.049+.018*rand(i),.038,.03],undefined,undefined,undefined,h,10);
    for(let j=0;j<3;j++){
      const v=u+.003*j;
      tissue.tube(0xecaa88,f=>{
        const [x,y]=contour(v,0),d=.09+f*(.058+.043*rand(i+j));
        return [x+d*sin(h),y-d*cos(h),0];
      },.016,4,5);
    }
  }
  for(let i=0;i<60;i++){
    const h=tau*rand(i),r=rand(i+63);
    tissue.oval(0xa3686c,[1.67*r*cos(h),.364+r*1.25*sin(h),-.235],[.081,.029,.032],undefined,undefined,undefined,h,9);
  }
  tissue.mount(root,'Syncytiotrophoblast, microvilli and villous stroma');
  const fetal=curve([-.861,2.455,.105],[-.877,1.34,.105],[-1.37,.76,.105],[-1.287,-.314,.105],
    [-.779,-.648,.105],[.11,-.724,.105],[.907,-.671,.105],[1.497,-.185,.105],
    [1.415,.727,.105],[1.108,1.538,.105],[1.123,2.455,.105]);
  branches.duct(fetal,.209,.078,0x9f474c,0xeb977d,111);
  const secondary=curve([-.882,1.88,.092],[-.41,1.066,.102],[-.309,.32,.092],[.452,.24,.1],[.67,1.16,.092],[1.142,1.903,.092]);
  branches.tube(0x9c4448,secondary,.107,65,12,0x9c4448,true);
  branches.mount(root,'Fetal capillary loops from arterial to venous side');
  const mater=curve([-3.3,1.74,.036],[-2.66,.175,.036],[-2.47,-1.196,.036],[-1.665,-1.879,.036],
    [-.28,-1.961,.036],[1.35,-1.89,.036],[2.53,-1.08,.036],[2.729,.7,.036],[3.263,1.82,.036]);
  // Intervillous space is an open pool, without a vascular wall.
  bed.surface(92,18,0x933d47,(u,v)=>{
    const [x,y]=mater(u,0),[a,b]=mater(Math.min(u+.001,1),0),[c,d]=mater(Math.max(0,u-.001),0);
    const angle=Math.atan2(b-d,a-c),r=.458+.042*sin(26*u);
    const [h,j]=contour(u,0);
    return [L(x+r*sin(angle),h,v),L(y-r*cos(angle),j,v),-.48-.19*sin(PI*v)];
  });
  bed.mount(root,'Maternal intervillous blood pool',.4);
  const red=stream(root,'Maternal erythrocytes',mater,26,.186,0xca4142,true);
  const child=stream(root,'Fetal erythrocytes',fetal,23,.143,0xce5552,true);
  const small=stream(root,'Secondary fetal loop',secondary,11,.074,0xdd7566,true);
  const sugar=cells(root,'Maternal glucose',53,0xffc653,11);
  const through=cells(root,'Glucose crossing the placental barrier',22,0xffcf68,13);

  return (t:number)=>{
    red(.604*t);child(.931*t);small(t*1.34);
    const load=E(t,.017,.31);
    for(let i=0;i<53;i++){
      const u=fract(i/53+.61*t),p=mater(u,0),h=3.19*i;
      const r=.066*E(load+.291,rand(i),rand(i)+.137)*E(Math.min(u,1-u),0,.047);
      sugar(i,[p[0]+.254*cos(h),p[1]+.213*sin(h),.268],r);
    }
    // Keep each tracer on the same route across the trophoblast and
    // into the returning limb. Spacing follows the moving blood column.
    for(let i=0;i<22;i++){
      const age=t-.217-.026*i;
      const enter=.354+.016*sin(i*3);
      const u=E(age,0,enter),x=.5+.392*sin(i*2.399);
      const v=.373+.19*x;
      const travel=v+1.27*Math.max(0,age-enter);
      const a=mater(.335+.305*x,0),b=fetal(Math.min(1,travel),0);
      const s=.063*E(u,0,.048)*(1-E(travel,.974,1));
      through(i,[L(a[0],b[0],u),L(a[1],b[1],u),.266],s);
    }
  };
}

export const mechanism:Mechanism={
  title:["Plasenta villusunda glikoz geçişi","Glucose transfer in a placental villus"],kind:'function',
  note:["Büyütülmüş bir villus kesitidir. Altın renk glikozu temsil eder. Anne ve fetüs kanı ayrı kalır. Anne insülini normalde plasentayı geçmez.","This is an enlarged villus section. Gold represents glucose. Maternal and fetal blood stay separate. Maternal insulin normally does not cross the placenta."],
  sources:[["Guy’s and St Thomas’ NHS · Diabetes and pregnancy","https://www.guysandstthomas.nhs.uk/health-information/diabetes-and-pregnancy/how-your-diabetes-can-affect-your-baby"],["The pathophysiology of gestational diabetes mellitus","https://pmc.ncbi.nlm.nih.gov/articles/PMC6274679/"]],
  eye:[0.063,0.081,1],center:[0,0.02,0],size:[7.56,5.36],
  steps:[
    {at:0,title:["İki ayrı dolaşım","Separate circulations"],
      text:["Anne kanı villusun çevresinden geçer. Fetüsün kanı villusun içindeki kılcal damarlarda dolaşır.","Maternal blood bathes the villus. Fetal blood flows through capillaries inside it."],
      point:[0.217,-0.9948,0.1137]},
    {at:0.25,title:["Anne kanında artış","Higher maternal glucose"],
      text:["Gebelikte artan insülin direnci yeterince karşılanamazsa anne kanında glikoz yükselir.","Maternal glucose rises when insulin production cannot compensate for increased insulin resistance in pregnancy."],
      point:[-0.9309,-1.9447,0.0622]},
    {at:0.5,title:["Plasenta bariyeri","Placental barrier"],
      text:["Glikoz, taşıyıcı proteinler aracılığıyla villusun yüzeyindeki trofoblast tabakasını geçer.","Transport proteins facilitate glucose movement across the trophoblast layer at the villous surface."],
      point:[0.2625,-1.1468,0.1195]},
    {at:0.75,title:["Fetal kılcal damar","Fetal capillary"],
      text:["Glikoz farkı arttığında daha fazla glikoz fetal kılcal damara geçebilir. Kan hücreleri ayrı kalır.","A greater glucose gradient can increase transfer into the fetal capillary. Blood cells remain separate."],
      point:[0.6143,-0.72504,0.3269]},
    {at:1,title:["Fetüse taşınma","Transport to the fetus"],
      text:["Glikoz umbilikal vene doğru taşınır. Fetüsün kendi pankreası daha fazla insülin salgılayabilir.","Glucose travels towards the umbilical vein. The fetal pancreas may respond by releasing more insulin."],
      point:[1.10886,1.56047,0.32622]},
  ],
  build,
};
