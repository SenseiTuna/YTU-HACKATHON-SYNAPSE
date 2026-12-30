import type { Mechanism } from './types.ts';
import { Color } from 'three';
import { studio, ease, cos, sin, tau, hash, curve, type P } from './shared/g01/tissue.ts';
import { specimen } from './shared/g01/atlas.ts';

export const mechanism: Mechanism = {
  title:["Ayağa kalkınca venöz dönüş","Venous return on standing"], kind:'function', atlas:true,
  note:["Atlas yönü sabit. Sağda farklı ölçeklerde, altta bir bacak veni ve üstte bir direnç arteriolü görülür. Akım izi basınç ölçmez.","The atlas stays upright. Magnified sections on the right show a leg vein below and a resistance arteriole above, at different scales. Flow traces do not measure pressure."],
  sources:[["MSD Manual Professional","https://www.msdmanuals.com/professional/cardiovascular-disorders/symptoms-of-cardiovascular-disorders/orthostatic-hypotension"]],
  center:[57,1076,-78], size:[303,408], eye:[-0.12,0.04,1],
  steps:[
    {at:0, title:["Başlangıç dengesi","Baseline balance"],
      text:["Yatarken bacaklardan dönen kan alt ana toplardamar üzerinden sağ kulakçığa ulaşır.","While supine, blood returns from the legs to the right atrium through the inferior vena cava."], point:[-8,1170,-99]},
    {at:0.25, title:["Yerçekimi etkisi","Gravitational pooling"],
      text:["Ayağa kalkınca alt vücut venlerinde daha fazla kan kalır. Alttaki ven kesiti genişler.","Standing shifts blood into lower-body veins. The lower venous section expands."], point:[130.098,996.146,-71.835]},
    {at:0.5, title:["Azalan ön yük","Reduced preload"],
      text:["Kalbe dönen kan azalır. Karıncıkların doluşu ve atım hacmi düşebilir.","Less blood returns to the heart. Ventricular filling and stroke volume may fall."], point:[-5,1202,-91]},
    {at:0.75, title:["Yetersiz telafi","Incomplete compensation"],
      text:["Barorefleks normalde damarları daraltır. Bu örnekte üst kesitteki arteriol yeterince daralmaz.","The baroreflex normally constricts blood vessels. In this example the upper arteriole constricts too little."], point:[138.4,1190.8,-65]},
    {at:1, title:["Süren tansiyon düşüşü","Sustained pressure drop"],
      text:["Dönüş hâlâ azdır. Basınç düşük kalırsa beyin kanlanması azalabilir ve baş dönmesi olabilir.","Return remains reduced. Persistently low pressure can reduce brain perfusion and cause dizziness."], point:[-16,1066,-82]},
  ],
  build(root, parts) {
    const s=studio(root), add=specimen(s,parts);
    const pool=(t:number)=>ease(t,.015,.35),low=(t:number)=>ease(t,.17,.53),reflex=(t:number)=>ease(t,.49,.8);
    const supply=(t:number)=>1-.66*low(t)+.084*reflex(t);
    const purple=new Color('#7a456a');
    for(const id of [653,654])add(id,'#506991',.52,([x,y,z],t,c)=>{
      const w=pool(t)*(1-ease(y,923,952));
      c.lerp(purple,w);return [x,y,z+(z+80)*w*.32];
    });
    for(const id of [715,716])add(id,'#436285',.27);
    add(618,'#aa534d',.48,([x,y,z],t)=>{
      const w=(.112*low(t)+.032*sin(t*32))*ease(y,1203,1220);
      return [x-(x+4)*w,y-(y-1203)*w,z-(z+68)*w];
    });
    const dist=(t:number)=>.62*t+.42*ease(t,-.12,.49);
    const caval:P[]=[[-10.7,966,-72],[-11.7,986,-73.4],[-12.4,1006,-75.1],[-14.1,1026,-76.2],[-15.7,1046,-77.6],
      [-17.1,1066,-82],[-16.4,1086,-85.2],[-18.9,1106,-89.9],[-18,1126,-96.3],[-15.4,1146,-101],
      [-11,1166,-102.1],[-6.2,1177,-98.6],[-2.9,1187,-94.9],[-2.8,1197,-94.7],[-3.8,1216,-80]];
    s.sweep('Volume of venous return','#d69885',(_u,t)=>2.65*supply(t),curve(caval),60,[1,0,0]);
    s.stream('Caval return','#f2c79e',caval,23,5.36,supply,dist,.95);
    const iliac:P[][]=[
      [[52,890,-78],[43,910,-82],[37.5,920,-82],[27.3,930,-79],[13.3,940,-76],[4.6,950,-73],[-9,960,-72],caval[0]],
      [[-48,890,-77],[-38,910,-83],[-34.7,920,-82],[-30.6,930,-79],[-25.7,940,-77],[-19.6,950,-75],[-11,960,-72],caval[0]]];
    for(const p of iliac)s.stream('Common iliac return','#dfc0ce',p,12,2.98,t=>1-.52*low(t),dist);
    for(const vein of [true,false]){
      const y=vein?997:1149;
      const radius=(t:number)=>vein?35+20*pool(t)-1.7*reflex(t):34-6*reflex(t)+2.3*sin(t*28);
      const edge=(u:number,v:number,z:number,t:number):P=>{
        const a=tau*u,r=radius(t)+v*(vein?7.8:18+3*reflex(t))+1.3*sin(6*a);
        return [138+cos(a)*r,y+sin(a)*r*(vein?.64+.31*pool(t):1),z];
      };
      for(const [lo,hi,color] of [[0,.14,vein?'#c6a8b0':'#f3b99a'],[.14,.8,vein?'#705b81':'#ad4c40'],[.8,1,vein?'#9a8495':'#d3856d']] as const)
        s.sheet('Section of peripheral vessel',color,70,8,(u,v,t)=>edge(u,lo+(hi-lo)*v,-65,t));
      for(const v of [0,1])s.sheet('Vessel wall',vein?'#674b70':'#a14341',70,7,(u,w,t)=>edge(u,v,-104+39*w,t));
      s.cells(vein?'Venous capacitance':'Arteriolar lumen',vein?'#9f485e':'#be443b',vein?125:52,(o,i,t)=>{
        const r=(radius(t)-4)*Math.sqrt(hash(i+38));
        o.position.set(138+r*cos(i*2.4),y+r*sin(i*2.4)*(vein?.64+.31*pool(t):1),-103+34*((hash(i)+dist(t))%1));
        const k=vein&&i>47?pool(t):1;
        const fade=ease(o.position.z,-103,-99)*(1-ease(o.position.z,-73,-69));
        o.scale.set(4*k,1.98*k,4*k).multiplyScalar(fade);o.rotation.set(i+t*3,i*2,i+1);
      },true);
    }
    return s.pose;
  },
};
