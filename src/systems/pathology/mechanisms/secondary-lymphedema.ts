import type { Mechanism } from './types.ts';
import * as T from 'three';
import {ramp, ball, cloud, cable, curve, native, warp, ellipsoid, tint, TAU, sin, cos} from './shared/g06.ts';

export const mechanism:Mechanism = {
  atlas:true, kind:'change',
  title:["Kolda lenf drenajının azalması","Reduced lymph drainage in the arm"],
  note:["Sağ kol ve büyütülmüş önkol kesiti farklı ölçeklerde. Yeşil yollar temsili. Her ameliyattan sonra lenfödem veya fibrozis gelişmez.","The right arm and enlarged forearm section use different scales. Green collectors are illustrative. Lymphoedema and fibrosis are not inevitable after surgery."],
  sources:[
    ["National Cancer Institute","https://www.cancer.gov/about-cancer/treatment/side-effects/lymphedema/lymphedema-hp-pdq"],
  ],
  eye:[0.08,0.045,1],center:[-63,1064,0],size:[623,720],
  steps:[
    {at:0, point:[-198,1021,-21], title:["Yüzeyel lenf akışı","Superficial drainage"],
      text:["Doku sıvısı elden önkola ve koltuk altındaki lenf düğümlerine doğru taşınır.","Tissue fluid drains from the hand along the forearm towards axillary lymph nodes."]},
    {at:0.25, point:[-146.66,1315.74,14.22], title:["Lenf yollarında kesinti","Interrupted collectors"],
      text:["Koltuk altı cerrahisinde bazı düğümler çıkarılınca taşıma kapasitesi düşebilir.","Removing some axillary nodes during surgery can reduce transport capacity."]},
    {at:0.5, point:[-239,958,21], title:["Ödem","Oedema"],
      text:["Mavi toplardamar açık kalırken dokudaki sıvı yeterince uzaklaştırılamıyor. El sırtı ve önkol şişiyor.","Tissue fluid accumulates despite an open blue vein. The hand and forearm swell."]},
    {at:0.75, point:[102.41,1186.46,16.29], title:["Deri altı aralıkları","Subcutaneous spaces"],
      text:["Kesitte sıvı yağ lobüllerinin arasını genişletiyor. Radius ve ulna aynı boyutta kalıyor.","Fluid widens the spaces between fat lobules. The radius and ulna retain their size."]},
    {at:1, point:[199.19,1120.75,36.49], title:["Dokuda sertleşme","Tissue remodelling"],
      text:["Uzun süren lenfödemde bağ dokusu artabilir. Kesitte kalınlaşan lifler olası fibrozisi temsil eder.","Persistent lymphoedema can increase connective tissue. Thickening fibres illustrate possible fibrosis."]},
  ],
  build(root,parts) {
    const skin=native(root,parts,'FJ2810',0xc99373,.27);
    // The common viewer extracts the arm. Apply the same lateral limit when
    // supplied a complete body during an offline specimen check.
    const geom=skin.geometry,a=geom.attributes.position,idx=geom.index!.array;
    if(geom.boundingBox===null)geom.computeBoundingBox();
    if(geom.boundingBox!.max.x>0){
      const ids:number[]=[];
      for(let i=0;i<idx.length;i+=3){
        if([idx[i],idx[i+1],idx[i+2]].every(k=>a.getX(k)<.08*(a.getY(k)-1.15)-.169))ids.push(idx[i],idx[i+1],idx[i+2]);
      }
      geom.setIndex(ids);
    }
    for(const [id] of parts)if(id!=='FJ2810'){
      const vein=id==='FJ2270'||id==='FJ2269';
      native(root,parts,id,vein?0x426695:0xe6d1ab,vein?.97:.46);
    }
    const swell=warp(skin,(p,t)=>{
      const k=ramp(t,.23,.71);
      for(const [x,y,z,rx,ry,rz,g] of [[-257,846,30,91,94,64,.29],[-248,924,7,96,118,82,.32],
        [-232,1016,-21,103,134,113,.33],[-214,1130,-36,82,124,108,.13]]){
        const w=k*g*ellipsoid((p.x-x)/rx,(p.y-y)/ry,(p.z-z)/rz);
        p.x+=(p.x-x)*w;p.z+=(p.z-z)*w;
      }
    });
    const nodes=cloud(root,6,0x8ead68,16),beads=cloud(root,16,0xc8e4a4);
    const path=curve([[-262,834,16],[-253,852,10],[-242,875,5],[-237,895,.5],[-230,925,-5],[-221,950,-8],
      [-212,975,-13],[-204,1000,-20],[-194,1030,-25],[-191,1050,-29],[-185,1090,-30],[-185,1115,-22],
      [-179,1150,-22],[-172,1190,-21],[-167,1230,-17],[-163,1260,-9],[-159,1288,0],[-151,1313,4],[-144,1334,7]]);
    const track=cable(root,0x4f9867,(v,t,p)=>path(v*(1-.155*ramp(t,.02,.26)),t,p),2.8,76);
    // Axillary tributaries converge on the nodal bed. Their distal ends
    // remain in the arm even when proximal continuity is interrupted.
    const branchUpdates:((t:number)=>void)[]=[];
    for(const sign of [-1,1]){
      const branch=curve([[-196,1110,9],[-186+sign*8,1176,15],[-176+sign*14,1236,18],
        [-166+sign*17,1292,9],[-156+sign*16,1306,11],[-146,1325,6],[-146,1340,4]]);
      const trunk=cable(root,0x6da75d,(v,t,p)=>branch(v*(1-.56*ramp(t,.01,.26)),t,p),2.35,54);
      branchUpdates.push(trunk.update);
    }
    cable(root,0x659560,curve([[-146,1323,6],[-141,1332,8],[-134,1353,0],[-112,1357,-10]]),2.65);
    const section=new T.Group();section.position.set(80,1062,8);root.add(section);
    const outer=ball(section,0xd89f7b,[0,0,-13],[139,125,28]);
    const fluid=ball(section,0x96b5af,[0,0,-4],[133,119,26]);
    ball(section,0xa34e41,[0,0,8],[103,91,24]);
    const muscle=cloud(section,13,0xb46553,16);
    for(let i=0;i<13;i++){
      const a=TAU*i/13;
      muscle.put(i,68*cos(a),58*sin(a),23,34,19,13,a+.09*i);
    }
    muscle.end();
    for(const x of [-39,32]){
      ball(section,0xe7d2ad,[x,-5,34],[x<0?25:20,21,12]);
      ball(section,0xb17a54,[x,-5,44],[x<0?16:11,12,4]);
    }
    const fat=cloud(section,54,0xe5b75b,14),septa:((t:number)=>void)[]=[];
    for(let i=0;i<23;i++){
      const a=i*TAU/23;
      const fibre=cable(section,0xd8c6a6,(v,t,p)=>{
        const angle=a+.046*sin(v*6+i);
        const r=100+v*(34+31*ramp(t,.42,.81));
        p.set(r*cos(angle),.9*r*sin(angle),32-12*v);
      },(v,t)=>.6+2.87*ramp(t,.72,1)*(.78+.21*cos(v*8+i)),15,6);
      septa.push(fibre.update);
    }
    const point=new T.Vector3();
    return t=>{
      swell(t);track.update(t);
      for(const update of branchUpdates)update(t);
      const lost=ramp(t,.01,.26),water=ramp(t,.38,.8),late=ramp(t,.74,1);
      for(let i=0;i<6;i++){
        const r=11.6*(i<4?1-lost:1);
        nodes.put(i,-166+i*5+(i<4?(i%2?15:-15):0),1291+i*8,7+5*cos(i*2),r*.8,r*1.27,r,i);
      }
      for(let i=0;i<16;i++){
        const v=(i/16+t*(1.17-.535*t))%1;
        path(v,t,point);
        const flowing=1-lost*ramp(v,.8,.844);
        beads.put(i,point.x,point.y,point.z,5.05*flowing*(i%2?1-.95*lost:1));
      }
      for(let i=0;i<54;i++){
        const a=TAU*i/54,r=115+(i%2?24:4)*water+3*sin(9*a);
        fat.put(i,r*cos(a),r*.9*sin(a),17,14+2*late,10,9,a);
      }
      outer.scale.set(139+31*water,125+28*water,28);
      fluid.scale.set(133+30*water,119+26*water,26);
      tint(fluid,0xe2b774,0x83adac,water);
      tint(outer,0xd89f7b,0xa66146,late);
      for(const f of septa)f(t);
      nodes.end();beads.end();fat.end();
    };
  },
};
