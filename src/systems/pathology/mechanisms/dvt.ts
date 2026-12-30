import type { Mechanism } from './types.ts';
import { studio, sin, cos, hash, ease, pi, mix, pulse } from './shared/g01/tissue.ts';
import { vein } from './shared/g01/vein.ts';

export const mechanism: Mechanism = {
  title:["Derin ven trombozu","Deep vein thrombosis"], kind:'change',
  note:["Sağ diz arkasında olası bir kapak cebi trombozu. Parçanın ayrılması zorunlu değildir. Akciğere kadar olan yol kesit dışındadır.","One possible valve pocket thrombosis behind the right knee. Embolisation is not inevitable. The route to the lungs lies beyond this section."],
  sources:[["NHLBI","https://www.nhlbi.nih.gov/health/venous-thromboembolism"],["Blood","https://pmc.ncbi.nlm.nih.gov/articles/PMC5649548/"]],
  center:[-0.12,0,-0.22], size:[4.72,7.27], eye:[0.04,0.04,1],
  steps:[
    {at:0, title:["Kapak cebi","Valve pocket"],
      text:["Derin vendeki kan kalbe doğru yükselir. Komşu popliteal arterde kan bacağa iner.","Venous blood rises towards the heart. The adjacent popliteal artery carries blood down the leg."], point:[-1.15,-0.035,0.03]},
    {at:0.25, title:["Yavaşlayan dönüş","Slower return"],
      text:["Ana akım yavaşladığında kapak cebinde kanın yenilenmesi azalır. Staz pıhtı riskini artırır.","Reduced flow slows washout of the valve pocket. Stasis increases clotting risk."], point:[-1.242,0.096,0.102]},
    {at:0.5, title:["Duvara tutunan trombüs","Mural thrombus"],
      text:["Bu örnekte kapak cebinde fibrin ağı ve eritrositlerden zengin bir pıhtı oluşur.","In this example a fibrin mesh rich in trapped red cells forms in the pocket."], point:[-1.19,0.12,0.25]},
    {at:0.75, title:["Kısmi tıkanma","Partial obstruction"],
      text:["Pıhtı yukarı uzanarak lümeni daraltır. Kan kalan kanaldan geçer.","The clot extends proximally and narrows the lumen. Blood passes through the remaining channel."], point:[-0.684,1.055,0.37]},
    {at:1, title:["Olası emboli","Possible embolisation"],
      text:["Kopan parça alt ana toplardamar ve sağ kalpten geçerek bir akciğer arterini tıkayabilir.","A detached fragment can travel through the inferior vena cava and right heart to obstruct a pulmonary artery."], point:[-0.382,2.827,0.308]},
  ],
  build(root) {
    const s=studio(root);
    const stasis=(t:number)=>ease(t,0,.25),growth=(t:number)=>ease(t,.27,.54), tail=(t:number)=>ease(t,.48,.76);
    vein(s,-.47,t=>.06*stasis(t),t=>.56-.25*stasis(t));
    s.tube('Popliteal artery','#ab3f38',.382,[[1.51,-3.4,-.33],[1.59,-1,-.3],[1.45,1.4,-.28],[1.52,3.4,-.28]]);
    s.stream('Arterial flow','#ffc29b',[[1.52,3.39,.099],[1.45,1.4,.106],[1.59,-1,.081],[1.51,-3.39,.062]],16,.081,()=>1);
    s.stream('Venous return','#d8c2d9',(u,t)=>{
      const y=mix(-3.42,3.42,u);return [-.47+tail(t)*(.35*pulse(y,.29,1.54,2.83)+.332*ease(y,1.97,2.49)),y,.018];
    },23,.119,t=>1-.29*stasis(t)-.18*tail(t),t=>.49*t+.2*ease(t,0,.25),.042);
    s.stream('Pocket washout','#cc8c94',(u)=>[-1.278+.045*sin(u*pi*2),.194+.167*cos(u*pi*2),.04],7,.071,t=>1-growth(t),t=>.14*t+.6*ease(t,0,.25));
    const core=(u:number,t:number):[number,number,number]=>[
      -1.25+.16*u+.52*tail(t)*u+.046*sin(u*7),-.29+u*(.77+1.82*tail(t)),.045];
    const size=(u:number,t:number)=>growth(t)*(.185+.17*tail(t)*ease(u,.18,.52))*(.23+.77*sin(u*pi)**.47);
    s.cells('Thrombus lobules','#771e35',153,(o,i,t)=>{
      const u=i/153,p=core(u,t),r=size(u,t),a=i*2.4;
      o.position.set(p[0]+.54*r*cos(a),p[1],p[2]+.54*r*sin(a));
      o.scale.set(.64*r,r*(.57+.37*hash(i)),.63*r);
    });
    s.cells('Entrapped erythrocytes','#ac3845',97,(o,i,t)=>{
      const u=i/97,p=core(u,t),r=size(u,t),a=i*2.4;
      o.position.set(p[0]+r*cos(a),p[1],p[2]+r*sin(a));
      o.scale.set(r*.32,r*.22,r*.29);o.rotation.z=i;
    },true);
    for(let j=0;j<9;j++)s.sweep('Fibrin','#da9d84',(_u,t)=>.009*growth(t),(u,t)=>{
      const p=core(u,t),r=size(u,t)*1.16,a=j*2.4+u*(j%2?13:-12);
      return [p[0]+r*cos(a),p[1],p[2]+r*sin(a)];
    },40);
    s.cells('Detached tip','#83243b',23,(o,i,t)=>{
      const r=ease(t,.59,.74), q=ease(t,.77,.985);
      o.position.set(-.556-.524*(1-tail(t))+.17*q+.09*r*cos(2.4*i),.386+1.804*tail(t)+.64*q+.018*(i-11)*r,.13+.087*sin(2.4*i));
      o.scale.set(.102*r,.14*r,.101*r);o.rotation.z=q+i;
    });
    return s.pose;
  },
};
