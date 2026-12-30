import type {Mechanism} from './types.ts';
import * as T from 'three';
import {type P, type Line, Tissue, cells, curve, E, rand, cos, sin, PI, tau} from './shared/g05.ts';

function build(root:T.Group){
  const stroma=new Tissue(),duct=new Tissue(),rim=new Tissue();
  const xy=(a:number,r:number,z:number):P=>[-.891+r*cos(a),r*.942*sin(a),z];
  stroma.surface(98,29,0xe7b295,(u,v)=>{
    const a=u*tau,r=1.55+(1.146+.123*cos(3*a)+.127*sin(5*a))*v;
    return [-.891+(r+1.45*v*(.5+.5*cos(a)))*cos(a),.91*r*sin(a),-.116+.032*sin(13*v+5*a)];
  },0xe7b295,.088);
  for(let i=0;i<72;i++){
    const a=i*2.399,r=1.78+.676*rand(i),x=-.751+(r+.489+.41*cos(a))*cos(a),y=.907*r*sin(a);
    const d=.12+.16*rand(i+124);
    stroma.oval(i%3?0xf0bf87:0xeab27c,[x,y,-.098],[d,d*1.15,d*.695],undefined,undefined,undefined,i,14,.034);
  }
  for(let j=0;j<79;j++){
    const a=2.399*j,q=1.62+.83*rand(j),d=.477+.55*rand(190+j);
    stroma.tube(j%3?0xf7d5ae:0xc9917d,u=>{
      const h=a+d*u,r=q+.042*sin(13*u+a);
      return [-.891+(r+.36*(r-1.62)*(1+cos(h)))*cos(h),.941*r*sin(h),.051+.033*sin(18*u+j)];
    },u=>.026*sin(PI*u),23,6);
  }
  stroma.tube(0xb55355,curve([-.419,-2.161,.066],[.93,-1.79,.066],[1.85,-1.55,.053],[2.701,-.745,.066],[2.788,.274,.106],[2.469,1.286,.051]),.062,54,9);
  stroma.mount(root,'Adipocytes and fibrous stroma around the duct');
  duct.surface(95,7,0xbc8072,(u,v)=>xy(u*tau,.946+.712*v,-.093));
  duct.surface(104,17,0xa96665,(u,v)=>xy(tau*u,.974-.061*sin(v*PI),-.96+.97*v));
  duct.surface(83,19,0x78404c,(u,v)=>xy(tau*u,.976*v,-.956+.132*v));
  for(let i=0;i<39;i++){
    const a=tau*(i+.5)/39;
    if(Math.min(a,tau-a)<.32)continue;
    duct.oval(i%2?0xe89584:0xecad92,xy(a,1.147,.037),[.222,.126,.16],undefined,undefined,undefined,a,14);
    duct.oval(0x8e4e67,xy(a,1.196,.174),[.084,.062,.046],undefined,undefined,undefined,a,10);
  }
  duct.mount(root,'Luminal epithelial cells and open duct');
  const bound:Line=(u,k)=>xy(k*.341+u*(tau-.682*k),1.529,.056);
  rim.tube(0xffe2b4,bound,.052,122,10);
  for(let i=0;i<32;i++){
    const u=(i+.5)/32;
    const pos=(k:number,r:number,z:number)=>xy(k*.341+u*(tau-.682*k),r,z);
    rim.oval(0x98718b,pos(0,1.417,.05),[.092,.157,.091],pos(1,1.417,.05),[.089,.143,.083],0x98718b,u*tau,13);
    rim.oval(0x573952,pos(0,1.428,.129),[.041,.103,.046],pos(1,1.428,.129),[.04,.09,.042],0x573952,u*tau,10);
  }
  const breach=rim.mount(root,'Myoepithelial layer and basement membrane');
  const cellsN=115;
  const nests=cells(root,'Atypical epithelial cells',cellsN,0xc0727c,15);
  const dark=cells(root,'Pleomorphic nuclei',cellsN,0x663352,12);
  const normal=cells(root,'Epithelium at the focus',4,0xeaa08c,15);
  const nuclei=cells(root,'Epithelial nuclei',4,0x884960,10);
  return (t:number)=>{
    const gap=E(t,.537,.711);breach(gap);
    for(let i=0;i<4;i++){
      const a=(i-1.5)*tau/39,f=1-E(t,.09,.316);
      normal(i,xy(a,1.147,.037),.222*f,.126*f,.16*f,a);
      nuclei(i,xy(a,1.196,.174),.084*f,.062*f,.046*f,a);
    }
    for(let i=0;i<cellsN;i++){
      const a=2.399*i,h=rand(i+523);
      let x,y,s;
      if(i<69){
        const r=.858*Math.sqrt(i/69);
        x=-.044+r*cos(a)*.866-.427*r;
        y=.892*r*sin(a);
        s=E(t,.022+.0056*i,.169+.0056*i);
      }else{
        const j=i-69,v=Math.floor(j/5)/9;
        x=.266+1.99*v+.141*cos(a);y=.106*sin(a)+.14*sin(8*v)+v*.52*(j%2?1:-1);
        s=E(t,.576+.29*v,.696+.282*v);
      }
      const z=.193+.093*rand(i),d=(.121+.049*h)*s;
      nests(i,[x,y,z],d,1.077*d,d,a);
      dark(i,[x+.023*cos(a),y+.021*sin(a),z+.874*d],.606*d,.478*d,.325*d,2*a);
    }
  };
}

export const mechanism:Mechanism={
  title:["Süt kanalından stromaya invazyon","Invasion from a breast duct into stroma"],kind:'change',
  note:["Büyütülmüş tek bir örnektir. Her in situ odak invaziv hâle gelmez. İnvazyon mikroskobik incelemeyle belirlenir ve tek başına uzak yayılım anlamına gelmez.","This enlarged example shows one possible pattern. Not all in situ lesions become invasive. Invasion is determined microscopically and does not itself mean distant spread."],
  sources:[["National Cancer Institute · Invasive ductal carcinoma","https://www.cancer.gov/publications/dictionaries/cancer-terms/def/invasive-ductal-carcinoma"],["Johns Hopkins Medicine · Ductal carcinoma in situ","https://www.hopkinsmedicine.org/health/expert-qa/ductal-carcinoma-in-situ"]],
  eye:[0.083,0.092,1],center:[0.065,0.07,0],size:[7.33,5.46],
  steps:[
    {at:0,title:["Süt kanalı kesiti","Breast duct section"],
      text:["Lümeni epitel hücreleri çevreler. Dışlarında miyoepitel hücreleri ve ince bazal membran yer alır.","Epithelial cells line the lumen. Myoepithelial cells and a thin basement membrane lie outside them."],
      point:[-0.8412,1.2269,0.1563]},
    {at:0.25,title:["Kanal içinde çoğalma","Growth within the duct"],
      text:["Atipik hücreler kanalın içinde çoğalır. Dıştaki bazal membran henüz kesintisizdir.","Atypical cells multiply within the duct. The surrounding basement membrane remains continuous."],
      point:[0.0822,0.1913,0.3721]},
    {at:0.5,title:["Sınır korunur","Confined growth"],
      text:["Bu in situ örnekte hücreler lümenin bir bölümünü doldurur ve çevre dokuya geçmez.","In this in situ example, cells fill part of the lumen without extending into surrounding tissue."],
      point:[0.3607,-0.229,0.3843]},
    {at:0.75,title:["Sınırın aşılması","Breaching the boundary"],
      text:["Bir odakta miyoepitel ve bazal membran sürekliliği bozulur. Tümör hücreleri stromaya geçer.","A local gap in the myoepithelium and basement membrane allows tumour cells to enter the stroma."],
      point:[0.7233,0.0536,0.3294]},
    {at:1,title:["Stromal invazyon","Stromal invasion"],
      text:["Düzensiz tümör adacıkları kanalın dışında, bağ dokusu lifleri arasında görülür.","Irregular nests of tumour cells are visible outside the duct among stromal fibres."],
      point:[1.8934,0.2919,0.3208]},
  ],
  build,
};
