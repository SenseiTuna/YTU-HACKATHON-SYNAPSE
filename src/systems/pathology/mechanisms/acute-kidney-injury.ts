import type {Mechanism} from './types.ts';
import * as T from 'three';
import {corpuscle, cells, E, fract, cos, sin, PI} from './shared/g05.ts';

function build(root:T.Group){
  const {run}=corpuscle(root);
  // Fluid traverses the barrier at the exposed peripheral capillary turns.
  // Blood cell density and path speed are signals of perfusion, not stenosis.
  const tracks=cells(root,'Ultrafiltrate crossing the urinary pole',18,0xc7eae4,14);
  return (t:number)=>{
    const low=E(t,.02,.56),restore=E(t,.76,1);
    const perfusion=1-.81*low+.59*restore;
    const filtration=1-.94*E(t,.285,.747)+.59*E(t,.79,1);
    const phase=2.64*(t-.82*(t<.51?t*t/.51*.5:t-.255)+1.34*Math.max(0,t-.76)**2);
    run(phase,perfusion,filtration,0,()=>1);
    for(let i=0;i<18;i++){
      const u=fract(phase*1.33+i/6);
      const a=(Math.floor(i/6)-1)*.79+.05*sin(4*u+i);
      const r=1.12+.412*u,s=.061*E(filtration,.146*(i%6),.146*(i%6)+.17)*sin(PI*u);
      tracks(i,[r*cos(a),r*sin(a),.535-.37*u],s);
    }
  };
}

export const mechanism:Mechanism={
  title:["Prerenal akut böbrek hasarı","Prerenal acute kidney injury"],kind:'function',
  note:["Bu örnekte sorun böbreğe kan ulaşmasıyla ilgilidir. Damarlar tıkalı değildir. Açık mavi tanecikler süzüntüyü temsil eder. Toparlanma değişkendir.","In this example blood supply falls without arterial obstruction. Pale blue particles trace filtrate. Recovery varies."],
  sources:[["Merck Manual · Acute kidney injury","https://www.merckmanuals.com/professional/nephrology/acute-kidney-injury/acute-kidney-injury-aki"],["NIDDK · Your kidneys and how they work","https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work"]],
  eye:[0.15,-0.1,1],center:[0,0,0],size:[6.8,4.02],
  steps:[
    {at:0,title:["Kan ve süzüntü","Blood and filtrate"],
      text:["Kırmızı kan hücreleri kılcal damarlarda kalır. Süzüntü Bowman boşluğundan tübüle akar.","Red cells stay in capillaries. Filtrate flows from Bowman’s space into the tubule."],
      point:[1.4754,0.0592,0.2497]},
    {at:0.25,title:["Kan gelişi azalır","Reduced blood delivery"],
      text:["Dolaşan kan hacmi azalınca getirici arteriyolden böbrek yumağına daha az kan gelebilir.","A fall in circulating volume can reduce blood delivery through the afferent arteriole."],
      point:[-2.4605,0.6522,0.1194]},
    {at:0.5,title:["Basınç desteği yetersiz","Pressure falls"],
      text:["Kan akımındaki düşüşü dengeleyen mekanizmalar yetersiz kalırsa glomerülde süzme basıncı düşer.","If compensation is insufficient, reduced perfusion lowers filtration pressure in the glomerulus."],
      point:[0.8033,0.6327,0.2976]},
    {at:0.75,title:["Süzme yavaşlar","Filtration slows"],
      text:["Tübüle daha az sıvı ulaşır. Buradaki azalma süzüntüyü gösterir, doğrudan idrar miktarını ölçmez.","Less fluid reaches the tubule. This illustrates a fall in filtration, not a direct measure of urine output."],
      point:[2.4488,0.4898,0.0589]},
    {at:1,title:["Kısmi toparlanma","Partial recovery"],
      text:["Bu örnekte böbreğe kan gelişi düzelince açık kılcal halkalarda süzme yeniden artar.","In this example improved blood delivery allows filtration to rise again in the patent loops."],
      point:[1.0719,-0.6652,0.1303]},
  ],
  build,
};
