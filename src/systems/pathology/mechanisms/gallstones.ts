import type {Mechanism} from './types.ts';
import {ease,gauss,mix,seed,step,tissue,type P} from './shared/g04.ts';
const {sin,cos,sqrt,max,PI}=Math;

// Distance along the reservoir from fundus to cystic duct.
const cx=(u:number)=>-2.04+.96*u+.115*sin(5*u);
const cy=(u:number)=>-1.83+2.81*u;
const trunkX=(y:number)=>.77+.08*sin(PI*(1.75-y)/3.77)*(1-ease(1.23,1.5,y));
const duct=(u:number):P=>{
  if(u<.25){
    const a=2*PI*u;
    return [cx(1)+.33*(1-cos(a)),.98+.33*sin(a),0];
  }
  const v=(u-.25)/.75;
  return [mix(cx(1)+.33,trunkX(.552)-.178,v),mix(1.31,.552,ease(0,1,v))+.018*sin(5*PI*v)*sin(PI*v)**2,0];
};

export const mechanism:Mechanism={
  title:['Safra kesesi boynunda taş','A stone at the gallbladder neck'],
  kind:'change',eye:[.045,.086,1],center:[-.34,.09,-.28],size:[5.63,4.72],
  note:['Kese çıkışını kapatan tek taş örneği. Taşlar belirti vermeden de kalabilir. Kanallar ve zaman öğretim için ölçeklendirildi.',
    'One example of a stone blocking gallbladder outflow. Stones can also remain silent. Ducts and time are scaled for teaching.'],
  sources:[['MSD Manual · Cholelithiasis','https://www.msdmanuals.com/professional/hepatic-and-biliary-disorders/gallbladder-and-bile-duct-disorders/cholelithiasis'],
    ['Biliary Anatomy','https://pmc.ncbi.nlm.nih.gov/articles/PMC8354732/']],
  steps:[
    step(0,[-1.69,-.72,0],'Safra deposu','Bile reservoir','Safra kesesi safrayı yoğunlaştırıp depolar. Sistik kanal kese ile ana safra yolu arasındaki bağlantıdır.','The gallbladder concentrates and stores bile. The cystic duct links it to the main biliary tract.'),
    step(.25,[-1.7937,-1.0772,.0468],'Kristal çekirdekleri','Crystal nuclei','Kolesterole aşırı doymuş safrada kristaller çökelebilir.','Crystals can precipitate in bile supersaturated with cholesterol.'),
    step(.5,[-1.5843,-.7891,.2872],'Serbest taş','Mobile stone','Kristaller bir taş oluşturur. Kese çıkışı henüz açıktır.','Crystals aggregate into a stone. Gallbladder outflow remains patent.'),
    step(.75,[-1.3237,.5721,.2905],'Boyunda sıkışma','Impaction at the neck','Kese kasıldığında taş boyna ilerleyip sistik kanala geçişi kapatır.','Gallbladder contraction drives the stone toward the neck, blocking access to the cystic duct.'),
    step(1,[-.48,-.425,0],'Kese gerilir','Gallbladder distension','Kese boşalamaz ve ağrı gelişebilir. Karaciğer safrası açık koledoktan duodenuma akmaya devam eder.','The gallbladder cannot empty and pain may develop. Hepatic bile still flows through the common bile duct to the duodenum.'),
  ],
  build(root){
    const {lumen,grid,put,oval,tube,run}=tissue(root,'Gallbladder, cystic duct and extrahepatic ducts');
    let dist=0,position=0,stone=0;
    const rest=(v:number)=>.132*ease(.77,.986,v)+.884*sqrt(max(0,1-(2*v-1)**2))*(1-.793*ease(.37,.96,v))*(1+dist*(1-ease(.66,.847,v)));
    // As the stone lodges, the neck conforms to its cross-section.
    // Keep the duct above it narrower and leave the hepatic route open.
    const r=(v:number)=>{
      const dy=(cy(v)-cy(position))/.97;
      const contact=sqrt(max(0,stone*stone-dy*dy));
      return contact>0 ? max(rest(v),contact+Math.abs(cx(v)-cx(position))+.004) : rest(v);
    };
    lumen(v=>[cx(v),cy(v),0],r,v=>.117+.028*sin(v*PI),{transverse:[1,0],inner:0xb0a047,outer:0x878648,folds:13,relief:.013,segments:120});
    // Each half-pipe ends at the same curved seam as its neighbours.
    // Only the three free ends have cut rims. No septum spans a junction.
    const mainR=(k:number)=>.178+.079*k,cystR=(k:number)=>.134+.071*k,hepR=(k:number)=>.139+.076*k;
    function channel(count:number,point:(u:number,c:number,s:number,k:number)=>P,cap=false){
      function emit(i:number,u:number,v:number,k:number){
        const [x,y,z]=point(u,cos(PI*v),sin(PI*v),k);
        const pigment=k===0?0xc6ad58:k===1?0xafa45b:k<.29?0xf5be95:k<.53?0xe0a381:k<.88?0xb65b51:0xd98470;
        put(i,x,y,z,pigment,.92+.058*cos(12*PI*v+1.34*sin(12*u))+.041*sin(62*u+9*v));
      }
      for(const k of [0,1])grid(k?18:40,count,(v,u,i)=>emit(i,u,v,k),true);
      for(const v of [0,1])grid(9,count,(k,u,i)=>emit(i,u,v,k),true);
      if(cap)grid(40,8,(v,k,i)=>emit(i,1,v,k),true);
    }
    for(const side of [-1,1]){
      channel(side<0?53:30,(u,c,s,k)=>{
        const from=.552+side*cystR(k)*max(0,-c);
        const y=mix(from,side<0?-2.02:1.75-hepR(k)*Math.abs(c),u);
        return [trunkX(y)+mainR(k)*c,y,-mainR(k)*s];
      },side<0);
      channel(29,(u,c,s,k)=>{
        const x=.77+side*mix(mainR(k)*max(0,-c),1.22,u);
        const y=1.75+.433*u+.055*sin(PI*u)+hepR(k)*c;
        return [x,y,-mix(mainR(k),hepR(k),ease(0,.4,u))*s];
      },true);
    }
    channel(72,(u,c,s,k)=>{
      const [x,y]=duct(u),a=duct(max(0,u-.001)),b=duct(Math.min(1,u+.001));
      const dx=u===0?0:b[0]-a[0],dy=u===1?0:b[1]-a[1],length=Math.hypot(dx,dy);
      // Match the terminal ring of the folded gallbladder before smoothing into the duct.
      const angle=Math.acos(c);
      const fold=cos(26*angle+1.34*sin(12)+.44*sin(34+3*angle));
      const ripple=sin(98+3*sin(7*angle)+8*angle/PI);
      const neck=.132+.117*k+.013*(.66*fold+.27*ripple)*(1-k);
      const radius=mix(neck,cystR(k),ease(0,.27,u));
      const join=ease(.83,1,u),edge=.552-cystR(k)*c;
      return [x+radius*c*dy/length+join*(trunkX(edge)-trunkX(.552)+.178-mainR(k)*Math.abs(c)),
        y-radius*c*dx/length,-mix(radius,mainR(k),join)*s];
    });
    for(let k=0;k<9;k++)tube(v=>{
      const u=.126+v*.704,a=.29+k*.317+.14*sin(15*u+k);
      return [cx(u)+cos(a)*r(u)*.93,cy(u),-sin(a)*r(u)*.93];
    },v=>.047*sin(PI*v),k%2?0xd6b967:0xa28438,30);
    grid(20,44,(u,v,i)=>{
      const f=.012+.88*v;
      put(i,cx(f)+(2*u-1)*r(f)*.916,cy(f),-.029+.02*cos(u*4+8*v),0x918331,.91+.09*cos(11*v+3*u));
    });
    return run(t=>{
      dist=.204*ease(.761,1,t)-.116*gauss(t-.648,.079);
      const k=ease(.494,.751,t),u=.267+.093*ease(.25,.5,t)+.49*k;
      const growth=ease(.235,.481,t);
      position=u;stone=.226*growth;
      oval(cx(u),cy(u),.031,stone,stone*.97,stone,0x926125);
      for(let j=0;j<56;j++){
        const a=2.4*j,d=seed(j+42),cloud=ease(.066,.246,t);
        const w=.044*cloud*(.62+.84*seed(j+15))*(1-.36*growth),spread=mix(.57,.177,growth);
        oval(cx(u)+spread*sqrt(d)*sin(a),cy(u)+spread*sqrt(d)*cos(a),.033+stone*sqrt(1-d),w*1.3,w,w, j%4===0?0xddab56:0xc99439,a);
      }
      for(let j=0;j<11;j++){
        const v=(j/11+t*.781)%1;
        const y=mix(1.75,-2.02,v);
        oval(trunkX(y),y,.016,.065,.108,.058,0x827728);
      }
      for(let j=0;j<7;j++){
        const [x,y]=duct((j/7+ease(.471,.717,t)*.59)%1),s=.058*(1-ease(.72,.79,t));
        oval(x,y,0,s*1.34,s,s,0x8f872a);
      }
    });
  },
};
