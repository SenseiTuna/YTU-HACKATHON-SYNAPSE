import type {Mechanism} from './types.ts';
import * as T from 'three';
import {type P, Tissue, cells, curve, E, L, rand, cos, sin, PI, tau} from './shared/g05.ts';

function build(root:T.Group){
  const uterus=new Tissue(),adnexa=new Tissue(),adhesion=new Tissue();
  const contour=(v:number)=>(.492+.934*E(v,.19,.751))*Math.sqrt(Math.max(0,1-Math.max(0,(v-.823)/.177)**2));
  const zAt=(x:number,y:number)=>{
    const v=(y+1.81)/3.774,r=contour(v);
    return .665*Math.sqrt(Math.max(0,r*r-x*x));
  };
  uterus.surface(84,72,0xc56f66,(u,v)=>{
    const r=contour(v);
    return [r*cos(u*tau),-1.81+3.774*v,.665*r*sin(u*tau)];
  });
  // Match the serosal lattice to the posterior uterine surface at the fundus.
  uterus.surface(42,72,0xe49682,(u,v)=>{
    const r=contour(v),a=PI*u;
    return [r*cos(a),-1.81+3.774*v,.665*r*sin(a)+(.018+.005*sin(32*u+13*v))*sin(a)];
  });
  for(let i=0;i<21;i++){
    const y=-.97+i*.121;
    uterus.tube(i%3?0xc86360:0xaf4c51,u=>{
      const x=(1-u*.83)*.92*contour((y+1.81)/3.774)*(i%2?1:-1),h=y+.053*sin(11*u+i);
      return [x,h,zAt(x,h)+.032];
    },u=>.014*sin(PI*u),31,6);
  }
  const salpinx=curve([1.19,1.28,0],[1.86,1.64,.09],[2.21,1.57,.15],[2.72,1.58,.28],[3.01,1.12,.36],[2.81,.7,.36]);
  uterus.tube(0xcf7869,salpinx,u=>.086+.131*u*u,65,14);
  for(let i=0;i<15;i++)uterus.tube(i%2?0xd77b6f:0xed9b78,u=>[
    2.81+.49*u*sin(2.4*i)+.048*sin(10*u+i),.7-u*(.3+.356*rand(i)),.36+.326*u*cos(2.4*i)
  ],u=>.072*(1-.94*u),19,8);
  uterus.mount(root,'Posterior uterus, peritoneum, right tube and fimbriae');
  const origin:P=[2.258,.203,.008],target:P=[2.035,.226,.096];
  adnexa.tube(0xcb926e,(u,k)=>[1.13+u*(.99-.24*k),.79-.58*u,.016],.084,22,8);
  adnexa.oval(0xe5af8f,origin,[.633,.48,.465],target,[.633,.48,.465],0xe5af8f,-.48,47,.045);
  for(let i=0;i<27;i++){
    const a=2.4*i,r=Math.sqrt(i/29),p:P=[origin[0]+r*.555*cos(a),origin[1]+r*.402*sin(a),.439*Math.sqrt(1-r*r)];
    adnexa.oval(0xedbf9c,p,[.094,.071,.055],[p[0]-.223,p[1]+.023,p[2]+.088],[.094,.071,.055],0xedbf9c,a,10);
  }
  const move=adnexa.mount(root,'Right ovary and ovarian ligament');
  const lesions=cells(root,'Superficial peritoneal implants',24,0x762939,18);
  const fresh=cells(root,'Small haemorrhagic foci',13,0xb23736,15);
  for(let i=0;i<19;i++){
    const y=.26+.36*(rand(i)-.5),tip=1.79+.06*sin(i);
    const contactY=y+.055*cos(i);
    // End each strand just inside the moving ovarian capsule.
    const dx=tip-target[0],dy=contactY-target[1];
    const ax=(dx*cos(.48)-dy*sin(.48))/.633,ay=(dx*sin(.48)+dy*cos(.48))/.48;
    const depth=.404*Math.sqrt(Math.max(0,1-ax*ax-ay*ay));
    adhesion.tube(i%3?0xe8c6a5:0xc99586,(u,k)=>{
      const x=.704+u*(tip+.223*(1-k)-.704),z=L(zAt(.704,y)+.043,depth+L(origin[2],target[2],k),u);
      return [x,L(y,contactY,u)+.13*sin(PI*u)*(1-k),z-.092*sin(PI*u)*(1-k)];
    },(u,k)=>k*(.014+.018*(1-sin(PI*u))),32,7);
  }
  const pull=adhesion.mount(root,'Peritoneal fibrous strands');
  return (t:number)=>{
    const scar=E(t,.571,.989);
    move(scar);pull(scar);
    for(let i=0;i<24;i++){
      const a=2.399*i,r=Math.sqrt(i/23),x=.657+.32*r*cos(a),y=.32+.336*r*sin(a);
      const d=(.071+.047*rand(i))*E(t,.028+i*.012,.244+i*.012);
      lesions(i,[x,y,zAt(x,y)+.041],d,d*.81,d*.82,a);
    }
    for(let i=0;i<13;i++){
      const a=i*2.399,x=.671+.319*cos(a),y=.294+.381*sin(a);
      const r=.071*E(t,.233+.01*i,.502)*(1-.61*scar);
      fresh(i,[x,y,zAt(x,y)+.055],r,.83*r,.69*r);
    }
  };
}

export const mechanism:Mechanism={
  title:["Arka peritonda endometriozis","Endometriosis on the posterior peritoneum"],kind:'change',
  note:["Arkadan görünümde sağ over sağdadır. Odakların görünümü ve yapışıklık oluşumu değişkendir. Bu sıra ağrı düzeyini veya hastalık evresini göstermez.","In posterior view the right ovary is on the right. Lesion appearance and adhesions vary. This sequence does not indicate pain severity or clinical stage."],
  sources:[["Endometriosis · Morphology, clinical presentations and molecular pathology","https://pmc.ncbi.nlm.nih.gov/articles/PMC3147077/"],["Superficial endometriosis · Imaging and operative morphology","https://pmc.ncbi.nlm.nih.gov/articles/PMC10252330/"]],
  eye:[-0.136,0.14,1],center:[0,0.2,0],size:[6.9,4.73],
  steps:[
    {at:0,title:["Periton yüzeyi","Peritoneal surface"],
      text:["İnce periton rahmin arka yüzünü örter. Sağ over bu yüzeye komşudur.","A thin peritoneal layer covers the back of the uterus. The right ovary lies nearby."],
      point:[1.125,0.508,0.424]},
    {at:0.25,title:["Yüzeyel odak","Superficial implant"],
      text:["Rahim boşluğunun dışında, periton üzerinde endometriyuma benzeyen bir doku odağı görülür.","A focus of endometrium-like tissue lies on the peritoneum outside the uterine cavity."],
      point:[0.6426,0.3177,0.8047]},
    {at:0.5,title:["Yerel yanıt","Local response"],
      text:["Odak çevresinde küçük damarlar belirginleşebilir. Yerel iltihap ve kanama görülebilir.","Small vessels may become prominent around the lesion. Local inflammation and bleeding can occur."],
      point:[0.8256,0.5443,0.7189]},
    {at:0.75,title:["Fibrozis","Fibrosis"],
      text:["Doku onarımı sırasında odak çevresinde lifli skar ve komşu yüzeye uzanan bantlar oluşabilir.","Repair can leave fibrous scarring around a lesion and bands extending to a neighbouring surface."],
      point:[1.251,0.327,0.501]},
    {at:1,title:["Hareket kısıtlılığı","Restricted mobility"],
      text:["Bu örnekte yapışıklıklar sağ overi uterusun arka yüzüne bağlar ve hareketini sınırlayabilir.","Here adhesions tether the right ovary to the posterior uterine surface and can limit its motion."],
      point:[1.721,0.339,0.522]},
  ],
  build,
};
