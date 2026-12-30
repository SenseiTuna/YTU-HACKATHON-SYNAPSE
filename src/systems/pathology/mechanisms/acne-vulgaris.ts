import type { Mechanism } from './types.ts';
import {ramp, lerp, bell, noise, ball, cloud, sheet, cable, curve, tint, PI, sin, cos} from './shared/g06.ts';

export const mechanism:Mechanism = {
  kind:'change',
  title:["Kıl folikülünde tıkanma","Blockage of a hair follicle"],
  note:["Büyütülmüş bir kesit. Kapalı komedonların yalnız bir kısmı iltihaplanır. Bakteriler tek başına akneyi açıklamaz.","A magnified section. Only some closed comedones become inflamed. Bacteria alone do not explain acne."],
  sources:[
    ["DermNet","https://dermnetnz.org/topics/acne-vulgaris"],
  ],
  eye:[0.1,0.19,1],center:[0,-0.22,-0.26],size:[5.5,4.6],
  steps:[
    {at:0, point:[0.99,0.08,0.13], title:["Yağ bezi","Sebaceous gland"],
      text:["Kılın yanındaki lobüller sebum üretir. Salgı kısa bir kanalla foliküle ulaşır.","Lobules beside the hair produce sebum, which enters the follicle through a short duct."]},
    {at:0.25, point:[0.16,1.24,0.16], title:["Açık çıkış","Open outlet"],
      text:["Sebum ve dökülen hücreler normalde folikül ağzından yüzeye çıkar.","Sebum and shed cells normally pass through the follicular opening to the surface."]},
    {at:0.5, point:[0,0.69,0.13], title:["Keratin birikimi","Keratin retention"],
      text:["Birbirine yapışan hücreler üst kanalda birikir ve sebum çıkışı azalır.","Cohesive cells accumulate in the upper canal and less sebum escapes."]},
    {at:0.75, point:[0,0.93,0.15], title:["Kapalı komedon","Closed comedo"],
      text:["Ağız daralır. İçeride kalan keratin ve sebum folikülü genişletir.","The opening narrows. Retained keratin and sebum distend the follicle."]},
    {at:1, point:[0.597,0.734,0.154], title:["İltihaplı papül","Inflammatory papule"],
      text:["Bu örnekte folikül çevresindeki bağışıklık yanıtı yüzeyde kızarık bir kabarıklığa eşlik eder.","Here inflammation around the follicle accompanies a raised red papule."]},
  ],
  build(root) {
    const bulge=(t:number)=>.19*ramp(t,.35,.75)+.29*ramp(t,.75,1);
    const lumen=(y:number,t:number)=>.219+.18*bell((y+1.72)/.36)+.085*bell((y-.9)/.32)
      +.338*ramp(t,.31,.81)*bell((y-.62)/.52)-.17*ramp(t,.37,.78)*ramp(y,.88,1.16);
    const poses:((t:number)=>void)[]=[];
    for(const s of [-1,1]){
      const tissue=sheet(root,0xc7876c,49,36,(u,v,t,p)=>{
        const y=lerp(-1.97,1.16,v);
        const x=lerp(lumen(y,t)+.095,2.41-.12*bell((y+1.3)/.5),u);
        p.set(s*x,y+bulge(t)*bell(x/.86)*v,.013*sin(28*x+11*y)-.09*u*u);
      });
      poses.push(tissue.update);
      const layer=sheet(root,0xe0a77d,52,18,(u,v,t,p)=>{
        const x=lerp(lumen(1.16,t),2.41,u);
        const d=v*1.41;
        p.set(s*x,1.16+bulge(t)*bell(x/.86)*bell(d/.95)+.016*cos(19*x+4*d),-d);
      });
      poses.push(layer.update);
      const edge=cable(root,0x87513d,(u,t,p)=>{
        const x=lerp(lumen(1.16,t),2.41,u);p.set(s*x,1.06+bulge(t)*bell(x/.86)+.021*sin(25*x),.012);
      },.048,48);
      poses.push(edge.update);
      const capillary=cable(root,0x98413c,(u,t,p)=>{
        p.set(s*(2.24-1.78*u+.19*ramp(t,.5,.9)*u),-.88+1.58*u+.12*sin(13*u),.027);
      },(u,t)=>.022+.029*ramp(t,.73,1)*u,42);
      poses.push(capillary.update);
    }
    const wall=sheet(root,0xd9a088,32,48,(u,v,t,p)=>{
      const y=lerp(-1.97,1.16,v),r=lumen(y,t)+.09;
      p.set(r*cos(PI*u),y+bulge(t)*bell(r/.86)*v,-r*sin(PI*u));
    });
    poses.push(wall.update);
    for(const side of [-1,1]){
      const lip=cable(root,0xe5b799,(v,t,p)=>{
        const y=lerp(-1.97,1.16,v),r=lumen(y,t)+.04;
        p.set(side*r,y+bulge(t)*bell(r/.86)*v,.016);
      },.061,49,10);
      poses.push(lip.update);
    }
    ball(root,0x824533,[0,-1.78,0],[.29,.35,.25]);
    cable(root,0x4c2a20,curve([[0,-1.83,.04],[.01,-.63,0],[-.028,.61,-.05],[.01,1.17,-.06],[-.22,1.84,-.13]]),
      u=>.068-.05*ramp(u,.74,1),48,11);
    const gland=cloud(root,25,0xe7b856,16);
    for(let i=0;i<25;i++){
      const a=i*2.4,r=.47*Math.sqrt(i/25);
      gland.put(i,1.01+r*cos(a),.025+.86*r*sin(a),.12+.14*noise(i),.176,.15,.136,a);
      gland.shade(i,i%3?0xffdfa1:0xf0c786);
    }
    gland.end();
    cable(root,0xe7ab5a,curve([[.86,.09,.18],[.64,.2,.14],[.29,.32,.12],[.07,.42,0]]),.086);
    const drops=cloud(root,8,0xf3c256),flakes=cloud(root,92,0xecc998),cells=cloud(root,37,0xb54140);
    const oil=ball(root,0xffcb55,[.91,.04,.33],[.14,.1,.09]);
    oil.material.roughness=.23;
    const sac=ball(root,0xd69245,[0,.62,.075],[.1,.1,.1]);
    return t=>{
      for(const u of poses)u(t);
      const fill=ramp(t,.28,.76),inflame=ramp(t,.72,1);
      sac.scale.set(.09+.39*fill,.12+.47*fill,.09+.13*fill);sac.position.y=.53+bulge(t)*.5;
      for(let i=0;i<8;i++){
        const front=ramp(t,0,.25),u=front*(.12+i*.119);
        drops.put(i,.84*(1-ramp(u,0,.37)),.085+1.23*u-.64*fill*u,.21,.078*(1-.54*fill));
      }
      {
        const transit=ramp(t,0,.25);
        oil.position.set(.85*(1-ramp(transit,0,.39))+.24*ramp(transit,.91,1),.12+1.16*transit,.3-.14*transit);
        const r=(1-ramp(t,.26,.41))*.139+.001;
        oil.scale.set(r*(1+.65*transit),r*(1-.43*transit),r);
      }
      for(let i=0;i<92;i++){
        const a=i*2.4,r=noise(i+44),w=.097*ramp(t,.28+i*.003,.48+i*.003);
        const ry=.17+.37*fill,rx=.16+.23*fill;
        flakes.put(i,rx*r*cos(a),.53+ry*r*sin(a)+bulge(t)*.68,.27-.08*r,w,.35*w,.59*w,.29*sin(i));
      }
      for(let i=0;i<37;i++){
        const y=.17+noise(i+82)*1.02;
        cells.put(i,(i%2?1:-1)*(lumen(y,t)+.12+.18*noise(i)),y+bulge(t)*.68,.12,.061*inflame);
      }
      drops.end();flakes.end();cells.end();tint(wall.obj,0xd9a088,0xbe5646,inflame);
    };
  },
};
