import * as T from 'three';
import type { Mechanism } from './types.ts';
import { ease, grain, grains, pigment, rand, step, v } from './shared/g03.ts';
import { dissect, fovea, lens, light } from './shared/g03/eye.ts';

// HRAF0026 is not supplied in this cutaway. The anterior rim below is an
// illustrative surface fitted to its measured radial envelope in the same
// specimen. It joins the corneal edge to the wall above the ciliary body.
// Profile samples are (radius, axial position), in mm.
function limbus(root:T.Group){
  const profile=[
    [8.52,18.68],[8.04,19.48],[7.45,20.25],[6.73,21.04],
    [5.68,21.85],[5.22,22.12],[5.92,22.84],[6.36,22.88],
    [7.33,22.32],[8.15,21.71],[8.89,20.91],[9.23,20.21],
    [9.28,19.69],[9.05,19.09],[8.79,18.69],
  ].map(([r,z])=>new T.Vector2(r,z));
  const rows=72,n=profile.length,position:number[]=[],faces:number[]=[];
  for(let j=0;j<=rows;j++){
    const a=Math.PI*j/rows;
    for(let i=0;i<n;i++){
      const {x:radius,y:z}=profile[i],k=j*n+i,h=j*n+(i+1)%n;
      // The inferior corneal edge in HRAF0041 is closer to the axis.
      const r=radius-.34*Math.max(0,-Math.cos(a));
      position.push(-35.72+r*Math.sin(a),1558.1+r*Math.cos(a),z);
      if(j<rows)faces.push(k,h,k+n,h,h+n,k+n);
    }
  }
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(profile,[])){
    const off=n*rows;
    faces.push(a,b,c,off+c,off+b,off+a);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geometry.setIndex(faces);geometry.computeVertexNormals();
  const material=pigment(0xe2d1b7);material.side=T.DoubleSide;
  const rim=new T.Mesh(geometry,material);
  rim.name='Corneoscleral rim';
  root.add(rim);
}

export const mechanism:Mechanism={
  title:['Çekirdek kataraktında ışık saçılımı','Light scatter in nuclear cataract'],
  kind:'change',atlas:true,eye:[-1,.04,.115],center:[-35.55,1558,16],size:[32,25],
  note:['Sağ gözde mercek çekirdeği ve kornea çevresindeki sklera kenarı temsilîdir. Işınlar, bulanıklık ve saçılım büyütüldü. Kırma kusurundaki olası değişimler bu örneğe dahil edilmedi.',
    'The lens nucleus and the scleral rim around the cornea are illustrative in this right eye section. Rays, haze and scatter are enlarged. Possible changes in refractive power are omitted.'],
  sources:[['National Eye Institute · Types of cataract','https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/cataracts/types-cataract'],
    ['StatPearls · Cataract','https://www.ncbi.nlm.nih.gov/books/NBK539699/'],
    ['NCBI Bookshelf · The Ocular Circulation','https://www.ncbi.nlm.nih.gov/sites/books/NBK53329/']],
  steps:[
    step(0,[-35.8,1558.1,25.7],'Saydam optik yol','Clear optical path','Kornea ve saydam mercek ışığı retinada küçük bir bölgeye odaklar.','The cornea and clear lens focus light on a small area of the retina.'),
    step(.25,lens.toArray(),'Çekirdek sararır','The nucleus yellows','Yaşla birlikte merceğin merkezindeki proteinler değişebilir. Çekirdek sararmaya ve saydamlığını yitirmeye başlar.','Proteins can change in the centre of the ageing lens. The nucleus starts to yellow and lose transparency.'),
    step(.5,[-35.75,1558.8,20.12],'Işınlar yön değiştirir','Rays change direction','Bulanıklaşan çekirdek, ışığın bir kısmını farklı yönlere saçar. Bir kısmı hâlâ foveaya ulaşır.','The cloudy nucleus scatters some light in other directions. Some rays still reach the fovea.'),
    step(.75,[-35.4,1561.6,2.99],'Çevreye yayılan ışık','Light spreads around the focus','Saçılan ışık odağın çevresindeki retinaya da düşer. Parlak ışıklar göz kamaştırabilir.','Scattered light reaches the retina around the focus. Bright lights may cause glare.'),
    step(1,fovea.toArray(),'Kontrast azalır','Reduced contrast','Odağa ulaşan ışık azalırken çevredeki dağınık aydınlık artar. Görüntünün ince ayrıntıları silikleşebilir.','Less light reaches the focus as a veil of scattered light builds up around it. Fine detail may fade.'),
  ],
  build(root,parts){
    dissect(root,parts);
    limbus(root);
    const capsule=parts.get('HRAF0033')!.material as T.MeshStandardMaterial;
    capsule.opacity=.205;
    capsule.side=T.FrontSide;
    const core=new T.Mesh(new T.SphereGeometry(1,48,36),pigment(0xd6c19a,.05));
    core.scale.set(2.94,2.93,1.42);core.position.copy(lens);
    core.renderOrder=2;root.add(core);
    // Uneven, tightly packed fibre layers within the native lens envelope.
    // Keep the clear cortex visible as a rim around the yellowing nucleus.
    const surface=core.geometry.attributes.position;
    const fibreTone=new T.BufferAttribute(new Float32Array(surface.count*3),3);
    for(let i=0;i<surface.count;i++){
      const x=surface.getX(i),y=surface.getY(i),z=surface.getZ(i);
      const arc=Math.atan2(y,x);
      const band=.81+.11*Math.cos(27*z+2*Math.sin(3*arc))+.057*Math.sin(40*arc+6*z);
      fibreTone.setXYZ(i,band+.04,band,.75*band);
    }
    core.geometry.setAttribute('color',fibreTone);
    core.material.vertexColors=true;
    core.material.roughness=.52;
    // Nested lamellae give the nucleus volume without enlarging its capsule.
    const shells=grains(root,11,0xe7c37e,28);
    shells.material.transparent=true;shells.material.depthWrite=false;
    shells.renderOrder=1;
    for(let i=0;i<11;i++){
      const r=.18+i*.077;
      grain(shells,i,lens,2.94*r,2.93*r,1.42*r);
    }
    const haze=grains(root,580,0xffffff,7);
    haze.material.transparent=true;haze.material.depthWrite=false;haze.renderOrder=4;
    const pale=new T.Color(0xffebc5),gold=new T.Color(0xad6419),amber=new T.Color(0xffbf38);
    for(let i=0;i<580;i++){
      const r=Math.cbrt(rand(i+4)),u=2*rand(i+311)-1,s=Math.sqrt(1-u*u),a=2.39996*i;
      const p=v(2.74*s*Math.sin(a),2.75*s*Math.cos(a),1.38*u).multiplyScalar(r).add(lens);
      const size=.037+rand(i)*.086;
      grain(haze,i,p,size,size*1.4,size*.66);
      haze.setColorAt(i,pale.clone().lerp(gold,rand(i+57)*.93));
    }
    const incident=light(root,21,0xffde84,.94),direct=light(root,14,0xffdf8c,.95),fan=light(root,46,0xf6b866,.42);
    const retinal=grains(root,47,0xffdc91,10);
    retinal.material.transparent=true;retinal.material.depthWrite=false;
    retinal.renderOrder=4;
    const retina=parts.get('HRAF0020')!,ray=new T.Raycaster();
    // Anchor each example of forward scatter to the inner retinal surface.
    const exits=Array.from({length:46},(_,i)=>{
      const s=i%2?1:-1;
      const d=i===0?4:s*(.6+rand(442+i)*6);
      const dx=i===0?0:rand(i+219)*1.73-.27;
      const p=v(fovea.x+dx,fovea.y+d,2.47+(d*d+dx*dx)*(d>0?.04:.049));
      const source=v(lens.x,lens.y+2*rand(i)-1,lens.z+rand(i+55)-.5);
      ray.set(source,p.clone().sub(source).normalize());
      const hit=ray.intersectObject(retina,false)[0];
      return {p:hit?.point??p,source,on:.29+rand(31+i)*.61};
    });
    return t=>{
      const yellow=ease(.015,.247,t),density=ease(.23,.93,t),loss=ease(.19,1,t);
      shells.material.opacity=.004+.055*yellow+.048*density;
      shells.material.color.copy(amber).lerp(gold,density);
      core.material.opacity=.014+yellow*.72+density*.19;
      core.material.color.copy(pale).lerp(amber,yellow).lerp(gold,density);
      core.material.emissive.setRGB(.113*yellow,.049*yellow,.002*yellow);
      haze.material.opacity=.012+.21*yellow+density*.61;
      incident.start();direct.start(.96-.74*loss);fan.start(.26+.37*loss);
      for(let i=-3;i<=3;i++){
        const s=i/3;
        const entry=v(-35.8,1558.1+s*1.6,25.7-.15*s*s);
        const iris=v(-35.8,1558.1+s*1.25,22.61);
        const middle=v(-35.76,1558.1+s*1.13,20.75),exit=v(-35.72,1558.02+s*1.06,19.05);
        incident.segment(v(entry.x,entry.y,30.9),entry,.056);
        incident.segment(entry,iris,.056);incident.segment(iris,middle,.054);
        direct.segment(middle,exit,.054);direct.segment(exit,fovea,.054);
      }
      retinal.material.opacity=.61;
      grain(retinal,0,fovea,.26-.161*loss);
      exits.forEach(({p,source,on},i)=>{
        const opacity=ease(i===0?.33:on,i===0?.6:on+.1,t);
        fan.segment(source,p,opacity*.048);
        grain(retinal,i+1,p,.12*opacity,.235*opacity,.11*opacity);
      });
      retinal.instanceMatrix.needsUpdate=true;
      incident.finish();direct.finish();fan.finish();
    };
  },
};
