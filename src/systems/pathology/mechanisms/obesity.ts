import type { Mechanism } from './types.ts';
import * as T from 'three';
import {ramp, noise, ball, cloud, cable, curve, pulse, native, warp, ellipsoid, TAU, sin, cos} from './shared/g06.ts';

export const mechanism:Mechanism = {
  atlas:true, kind:'change',
  title:["Yağ depoları ve adiposit büyümesi","Fat depots and adipocyte enlargement"],
  note:["Karın ve hücre farklı ölçeklerde. Bu dağılım tek bir örnektir. Yağ dokusu hücre sayısı artarak da büyüyebilir.","The abdomen and cell are at different scales. This is one distribution pattern. Fat tissue can also expand by increasing cell number."],
  sources:[
    ["Endotext","https://www.ncbi.nlm.nih.gov/books/NBK555602/"],
  ],
  eye:[0.17,0.12,1],center:[117,962,16],size:[535,275],
  steps:[
    {at:0, point:[0,967,78], title:["Deri altı yağ","Subcutaneous fat"],
      text:["Öndeki üç örnek karın duvarının dışındaki deri altı yağ dokusundan alınmıştır.","The three superficial samples represent subcutaneous fat outside the abdominal wall."]},
    {at:0.25, point:[-36,972,45], title:["Visseral depo","Visceral depot"],
      text:["Deri altı örnekleri saydamlaştıkça bağırsakların önüne uzanan omentum belirginleşir.","As the superficial samples fade, the omentum draped over the bowel comes into view."]},
    {at:0.5, point:[221,971,51], title:["Enerji depolama","Energy storage"],
      text:["Uzun süreli enerji fazlasında adipositler trigliserit depolar. Büyütülmüş hücredeki damlacığı izleyin.","During sustained energy surplus, adipocytes store triglycerides. Follow the droplet in the magnified cell."]},
    {at:0.75, point:[301.8,970,62.9], title:["Hücre büyümesi","Cell enlargement"],
      text:["Lipit damlacığı genişlerken çekirdek, hücre kenarında yassı durur.","As the lipid droplet expands, the flattened nucleus remains at the cell margin."]},
    {at:1, point:[30,936,48], title:["Depo hacmi","Depot volume"],
      text:["Bu örnekte omentumdaki yağ artıyor. Yağın dağılımı kişiden kişiye değişir.","In this example the omental fat depot expands. Fat distribution varies from person to person."]},
  ],
  build(root,parts) {
    const apron=native(root,parts,'HRAF0444',0xe2a548,.85);
    const samples=['HRAF0000','HRAF0001','HRAF0002'].map(id=>native(root,parts,id,0xf1cd80));
    native(root,parts,'HRAF0518',0xb96d60);
    native(root,parts,'HRAF0513',0xba7d68);
    const expand=warp(apron,(p,t)=>{
      const k=ramp(t,.5,1)*ellipsoid(p.x/176,(p.y-953)/145,(p.z-20)/100);
      p.x*=1+k*.16;p.z+=k*(6.4+.24*(p.z-21));p.y+=k*(p.y-1014)*.18;
    });
    const lobules=cloud(root,78,0xe6ac52,14);
    const cells=cloud(root,11,0xd69542,20);
    const membrane=ball(root,0xf4d6a0,[243,967,11],[59,55,56],.32);
    const droplet=ball(root,0xf2b34a,[242,967,11],[48,44,48]);
    const nucleus=ball(root,0x814f63,[283,970,42],[9,22,9]);
    nucleus.rotation.y=-.58;
    const path=curve([[153,878,42],[170,910,42],[160,956,40],[174,1018,28],[232,1066,16],[315,1041,5]]);
    const capillary=cable(root,0xb45541,path,5.2,54,12);
    capillary.obj.material.roughness=.45;
    const parcels=cloud(root,11,0xffdf98);
    const p=new T.Vector3();
    const contact=new T.Vector3(243,967,11);
    // Seed the fat lobules on the anterior omental surface.
    const skin=apron.geometry.attributes.position;
    const sites:number[]=[];
    for(let i=0;i<skin.count&&sites.length<78;i+=11){
      if(skin.getZ(i)>.024&&skin.getY(i)<.996)sites.push(i);
    }
    lobules.inst.count=sites.length;
    return t=>{
      expand(t);
      const reveal=ramp(t,0,.25),store=ramp(t,.24,.83),volume=ramp(t,.54,1);
      for(const sample of samples){
        const m=sample.material as T.MeshStandardMaterial;
        m.transparent=true;m.depthWrite=false;m.side=T.FrontSide;m.opacity=.88*(1-reveal);sample.visible=reveal<1;
      }
      for(let i=0;i<sites.length;i++){
        p.fromBufferAttribute(skin,sites[i]).multiplyScalar(1000);
        const r=(3.3+3.9*noise(i))*(.74+.6*volume);
        lobules.put(i,p.x,p.y,p.z,r*1.31,r,.85*r,i);
      }
      for(let i=0;i<11;i++){
        const a=TAU*i/11,r=27+noise(i+14)*12;
        cells.put(i,243+cos(a)*(75+store*8),967+sin(a)*(67+store*9),-40-11*noise(i),r,r*.92,r,i);
        const v=(i/11+t*1.67)%1;
        path(.16+.54*v,t,p);
        p.lerp(contact,ramp(v,.26,.97));
        parcels.put(i,p.x,p.y,p.z,4.3*pulse(v,0,1)*(1-.88*volume));
      }
      membrane.scale.set(54+24*store,51+23*store,54+24*store);
      droplet.scale.set(40+28*store,38+29*store,39+28*store);
      nucleus.position.set(283+20*store,970,41+14*store);
      nucleus.scale.set(8-3*store,17+6*store,10);
      lobules.end();cells.end();parcels.end();
    };
  },
};
