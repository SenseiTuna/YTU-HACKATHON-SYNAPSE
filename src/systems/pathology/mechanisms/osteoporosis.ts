import type { Mechanism } from './types.ts';
import * as T from 'three';
import {ramp, noise, cloud, native, warp, ellipsoid} from './shared/g06.ts';

export const mechanism:Mechanism = {
  atlas:true, kind:'change',
  title:["Omur gövdesinde dayanım kaybı","Loss of vertebral strength"],
  note:["L1 içinde büyütülmüş bir trabekül ağı ve olası bir kama kırığı gösteriliyor. Bu örnek kemik yoğunluğu ölçümü değildir.","An enlarged trabecular network and a possible wedge fracture are shown in L1. This is not a bone density measurement."],
  sources:[
    ["AAOS","https://orthoinfo.aaos.org/en/diseases--conditions/osteoporosis-and-spinal-fractures/"],
    ["World Journal of Orthopedics","https://pmc.ncbi.nlm.nih.gov/articles/PMC4133454/"],
  ],
  eye:[-0.94,0.21,0.51],center:[1,1086,-132],size:[113,90],
  steps:[
    {at:0, point:[-14,1106,-113], title:["İç destek ağı","Internal support"],
      text:["L1 gövdesindeki ince kemik kirişleri yükü farklı yönlerde paylaşır. Altta L2 karşılaştırma sağlar.","Thin trabeculae in L1 share load in several directions. L2 below provides a comparison."]},
    {at:0.25, point:[-10,1108,-110], title:["İncelme","Thinning"],
      text:["Kemik yıkımı yeni kemik yapımını aşarsa bazı trabeküller incelir.","When bone resorption exceeds formation, some trabeculae become thinner."]},
    {at:0.5, point:[-10,1103,-116], title:["Bağlantı kaybı","Lost connections"],
      text:["Enine bağlantıların bir bölümü kesintiye uğrar. Ağın yük taşıma kapasitesi azalır.","Loss of some transverse connections reduces the load-bearing capacity of the network."]},
    {at:0.75, point:[0,1116,-108], title:["Son plağın çökmesi","Endplate depression"],
      text:["Yük altında zayıflamış üst son plak içeri doğru çökebilir.","A weakened upper endplate can depress under load."]},
    {at:1, point:[-8,1106,-101], title:["Kama kırığı","Wedge fracture"],
      text:["Ön duvar arkadan daha çok yükseklik kaybeder. L1 yandan kama biçiminde görülür.","The front loses more height than the back. L1 takes on a wedge shape in profile."]},
  ],
  build(root,parts) {
    native(root,parts,'HRAF0854',0xe4cda9);
    native(root,parts,'HRAF0898',0x9eb8ba);
    const l1=native(root,parts,'HRAF0855',0xe6cda8,.35);
    const crush=(p:T.Vector3,t:number)=>{
      const w=ellipsoid(p.x/56,(p.y-1118)/32,(p.z+98)/39);
      p.y-=8.5*w*ramp(t,.7,1)+2.7*ellipsoid(p.x/25,(p.y-1118)/17,(p.z+115)/18)*ramp(t,.53,.79);
      p.z+=1.85*ellipsoid(p.x/38,(p.y-1105)/13,(p.z+99)/14)*ramp(t,.7,1);
    };
    const deform=warp(l1,crush);
    const nodes:T.Vector3[]=[],edges:[number,number,boolean][]=[];
    const cols=new Map<string,number>();
    for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++){
      if((i/4.23)**2+(j/3.44)**2>1)continue;
      for(let k=0;k<6;k++){
        const id=nodes.length,dx=noise(id+6)-.5;
        nodes.push(new T.Vector3(2.5+i*3.67+1.88*dx,1094.4+4*k+1.51*(noise(id+114)-.5),-117.8+j*3.72+1.94*(noise(id+61)-.5)));
        if(k)edges.push([id-1,id,true]);
        for(const [a,b] of [[i-1,j],[i,j-1]]){
          const prev=cols.get([a,b,k].join());
          if(prev!==undefined){
            edges.push([prev,id,false]);
            if(k&&noise(id+41)>.59)edges.push([prev-1,id,false]);
          }
        }
        cols.set([i,j,k].join(),id);
      }
    }
    const live=nodes.map(p=>p.clone());
    const rods=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,6,1),new T.MeshStandardMaterial({color:0xeac697,roughness:.73}),edges.length);
    rods.frustumCulled=false;root.add(rods);
    const heads=cloud(root,nodes.length,0xe3bc89,8);
    const obj=new T.Object3D(),axis=new T.Vector3(),up=new T.Vector3(0,1,0);
    const widths=edges.map((_,i)=>.42+.42*noise(i+3));
    const column=(a:number)=>noise(Math.floor(a/6)+36)>.18;
    const keep=edges.map(([a,b,vertical],i)=>column(a)&&column(b)&&(vertical||noise(i+10)>.67));
    return t=>{
      deform(t);
      (l1.material as T.MeshStandardMaterial).opacity=.29-.17*ramp(t,0,.3)+.88*ramp(t,.54,.965);
      const thin=ramp(t,0,.32),loss=ramp(t,.26,.57);
      for(let i=0;i<nodes.length;i++){
        const p=live[i].copy(nodes[i]);crush(p,t);
        heads.put(i,p.x,p.y,p.z,.73*(1-.43*thin)*(column(i)?1:1-.999*loss));
      }
      heads.end();
      for(let i=0;i<edges.length;i++){
        const [a,b,vertical]=edges[i],p=live[a],q=live[b];
        const r=widths[i]*(vertical?1:.81)*(1-.39*thin)*(keep[i]?1:1-.999*loss);
        obj.position.lerpVectors(p,q,.5);axis.subVectors(q,p);
        obj.scale.set(r,axis.length()+r*.56,r);obj.quaternion.setFromUnitVectors(up,axis.normalize());
        obj.updateMatrix();rods.setMatrixAt(i,obj.matrix);
      }
      rods.instanceMatrix.needsUpdate=true;
    };
  },
};
