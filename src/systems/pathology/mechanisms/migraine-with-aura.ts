import * as T from 'three';
import type { Mechanism } from './types.ts';
import { anatomy, ease, step, trace, v } from './shared/g03.ts';

const routes=[0,1].map(i=>trace('migraine-with-aura',i));
const front=(t:number)=>1.57*t-.29;
const focus=(t:number)=>routes[0].getPointAt(front(t)).toArray();

// Both curved field samples show the same scene. In this medial view of
// the right hemisphere screen left is +Z. Never mirror one eye's percept.
function visualFields(root:T.Group){
  const nx=172,ny=106,geo=new T.BufferGeometry(),pos:number[]=[],ix:number[]=[];
  const original:number[]=[],edge:number[]=[],ecc:number[]=[],sector:number[]=[];
  const c=new T.Color(),deep=new T.Color(0x386883),sky=new T.Color(0xfce5c0);
  for(let i=0;i<=ny;i++){
    const y=i*2/ny-1;
    for(let j=0;j<=nx;j++){
      const x=(j*2/nx-1)*Math.sqrt(1-.998*y*y);
      const a=Math.atan2(.64*y,-x),d=Math.hypot(x,.64*y);
      const hill=.05+.16*Math.cos(x*6.1)+.044*Math.sin(x*24)+.018*Math.sin(x*62);
      const near=-.09+.15*Math.sin(4.55*x+1.2)+.025*Math.cos(x*56);
      c.copy(sky).lerp(deep,ease(.02,.94,y));
      if(Math.hypot(x+.31,.64*(y-.34))<.102)c.setHex(0xffca6e);
      if(y<hill)c.setHex(0x789699);
      if(y<near)c.setHex(0x244c50);
      if(y<-.25)c.setHex(0x6092a3).lerp(deep,.5+.38*Math.sin(y*128+Math.sin(x*25)));
      if(y<-.25&&Math.abs(x+.31+.018*Math.cos(y*143))<.055)c.setHex(0xe9c387);
      if(y<-.68-.19*Math.cos(5*x))c.setHex(0x274545);
      pos.push(3.2*(1-x*x-y*y),11.1*y,-17.8*x);
      original.push(c.r,c.g,c.b);
      edge.push(.064*Math.asin(Math.sin(21*a))*.65);
      ecc.push(d);sector.push(1-ease(.97,1.48,Math.abs(a)));
      if(i<ny&&j<nx){
        const k=i*(nx+1)+j,h=k+nx+1;
        ix.push(k,k+1,h,h,k+1,h+1);
      }
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const tint=new T.Float32BufferAttribute(original,3);
  geo.setAttribute('color',tint);geo.setIndex(ix);geo.computeVertexNormals();
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
  for(const s of [-1,1]){
    const m=new T.Mesh(geo,mat);
    m.position.set(-17,1519,-119+s*19.6);
    root.add(m);
  }
  const pale=new T.Color(0xfff2c1),shadow=new T.Color(0x453955);
  return (t:number)=>{
    const intensity=ease(.13,.23,t)*(1-ease(.85,.975,t)),r=.053+1.05*front(t);
    for(let i=0;i<ecc.length;i++){
      const d=r-ecc[i]+edge[i]*ease(.055,.31,r),s=intensity*sector[i];
      const scotoma=ease(-.025,.08,d)*(1-ease(.22,.48,d));
      const rim=1-ease(.011,.043,Math.abs(d));
      c.fromArray(original,i*3).lerp(shadow,s*scotoma*.96).lerp(pale,s*rim);
      tint.setXYZ(i,c.r,c.g,c.b);
    }
    tint.needsUpdate=true;
  };
}

export const mechanism:Mechanism={
  title:['Görsel aura ve oksipital korteks','Visual aura and the occipital cortex'],
  kind:'function',atlas:true,eye:[1,.012,0],center:[-17,1554,-119],size:[82,97],
  note:['Sağ görme korteksinde olası bir yayılan depolarizasyon örneği. Alttaki iki görünüm, her gözle ayrı bakıldığında algılanan sahneyi gösterir. Süre ve görme alanı eşlemesi yaklaşık.',
    'One possible example of spreading depolarisation in the right visual cortex. Below is the scene seen with each eye separately. Time and visual field mapping are approximate.'],
  sources:[['PNAS · Hadjikhani et al.','https://pubmed.ncbi.nlm.nih.gov/11287655/'],
    ['International Headache Society · ICHD-3','https://ichd-3.org/1-migraine/1-2-migraine-with-aura/']],
  steps:[
    step(0,[-1,1556,-149],'Görme alanı açık','Unobstructed view','Sağ oksipital korteks iki gözün de sol görme alanından bilgi alır. Sahne başlangıçta kesintisizdir.','The right occipital cortex receives information from the left visual field of both eyes. The initial scene is unobstructed.'),
    step(.25,focus(.25),'Merkeze yakın parıltı','Shimmer near fixation','Kutup yakınında geçici bir etkinlik değişimi başlar. Bakış noktasının solunda parlak bir kenar belirir.','A transient change in activity begins near the occipital pole. A bright edge appears just left of fixation.'),
    step(.5,focus(.5),'İlerleyen dalga','Advancing wave','Turuncu dalga kalkarin oluğun iki kıyısı boyunca öne ilerlerken zikzak çizgi görme alanının soluna doğru genişler.','As the orange wave moves forward along both banks of the calcarine sulcus, the zigzag expands into the left visual field.'),
    step(.75,focus(.75),'Parıltının ardında boşluk','A gap behind the shimmer','Dalganın gerisinde etkinlik geçici olarak baskılanır. Her iki görünümde de parıltının ardındaki ayrıntılar silikleşir.','Activity is temporarily suppressed behind the wave. Details fade behind the shimmering edge in both views.'),
    step(1,[1.4,1572.9,-120.1],'Görme alanı açılır','The view clears','Bu örnekte parıltı çekilir ve görme alanı düzelir. Son mor bölgede kortikal etkinlik normale dönmektedir.','In this example the shimmer recedes and vision clears. Cortical activity is recovering in the last violet area.'),
  ],
  build(root,parts){
    const view=visualFields(root);
    const paths=routes.map(r=>r.getSpacedPoints(80));
    const draw:((t:number)=>void)[]=[];
    for(const [key,m] of parts){
      const id=+key.slice(4);
      const mat=anatomy(root,key,m,id>294?0xbb8971:0xd6ad96);
      if(id>294)continue;
      const pos=m.geometry.attributes.position;
      const attr=new T.BufferAttribute(new Float32Array(pos.count*3),3);
      const base=mat.color.clone(),wave=new T.Color(0xff8d1c),quiet=new T.Color(0x624774),mix=new T.Color();
      const banks=id===292?paths:[paths[id-293]];
      const samples:{index:number,u:number,weight:number}[]=[];
      for(let i=0;i<pos.count;i++){
        const p=v().fromBufferAttribute(pos,i).multiplyScalar(1000);
        let d=16,u=0;
        // Use the closest sample along the corresponding bank. Include a
        // short tail along the sulcus beyond either end of the centreline.
        for(const bank of banks)bank.forEach((q,j)=>{
          const r=p.distanceTo(q);
          if(r<d){d=r;u=j/80}
        });
        if(d<16)samples.push({index:i,u,weight:1-ease(5,16,d)});
        attr.setXYZ(i,base.r,base.g,base.b);
      }
      mat.color.setHex(0xffffff);mat.vertexColors=true;
      m.geometry.setAttribute('color',attr);
      draw.push(t=>{
        for(const {index,u,weight} of samples){
          const delta=front(t)-u;
          const excitation=1-ease(.053,.187,Math.abs(delta));
          const suppression=ease(.04,.15,delta)*(1-ease(.21,.54,delta));
          mix.copy(base).lerp(quiet,weight*suppression).lerp(wave,weight*excitation);
          attr.setXYZ(index,mix.r,mix.g,mix.b);
        }
        attr.needsUpdate=true;
      });
    }
    return t=>{view(t);for(const paint of draw)paint(t)};
  },
};
