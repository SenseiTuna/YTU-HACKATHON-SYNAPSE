import type {Mechanism} from './types.ts';
import {type Tick,stage,mat,patch,solid,cord,cells,play,rise,bell,rand,sin,cos,mix,min} from './shared/g02.ts';

// The central fissure follows the buccolingual contour down into the cut.
// Loss is clipped independently at the enamel-dentin junction.
function heights(x:number,z:number,t:number){
  const x0=x+.063*sin(7*z),a=Math.abs(x)/1.71;
  const occlusal=2.39-.531*bell(x0,.381)-.24*a**4-.43*a**12+.086*cos(5*x-1.07)
    -.19*z*z+.062*sin(7*z);
  const dej=occlusal-.417+.066*a;
  const d=rise(t,.51,.773)*.298+rise(t,.736,1)*.563;
  const pit=bell(x0,.241+.17*d)*bell(z,.81);
  const surface=occlusal-d*pit*(1+.046*cos(27*x+14*z)+.021*sin(52*x));
  const junction=min(dej,surface-.008);
  return {surface,junction,dej,pit};
}
const keys=[0,.5,.64,.75,.84,.92,1];
export const mechanism:Mechanism={
  title:['Azı dişinde çürük kavitesi','Cavity in a molar'],kind:'change',
  note:['Sol alt birinci büyük azının kesiti. Erken mineral kaybı geri dönebilir. Gösterilen kavite olası bir sonuçtur. Bakteriler büyütülmüştür.',
    'Section of the lower left first molar. Early mineral loss can reverse. Cavitation is one possible outcome. Bacteria are enlarged.'],
  sources:[['NIDCR','https://www.nidcr.nih.gov/health-info/tooth-decay'],['NIDCR · The Tooth Decay Process','https://www.nidcr.nih.gov/health-info/tooth-decay/more-info/tooth-decay-process']],
  steps:[
    stage(0,[0,1.91,.03],'Sağlam mine','Intact enamel','Çiğneme oluğunu örten mine, alttaki dentini korur.','Enamel lining the chewing groove protects the dentin underneath.'),
    stage(.25,[.07,2.11,.14],'Plakta asit oluşur','Acid forms in plaque','Plaktaki bakteriler şekerleri kullanırken asit üretir. Asit mineden mineral çözebilir.','Plaque bacteria make acids as they use sugars. Acid can dissolve minerals from enamel.'),
    stage(.5,[-.09,1.73,.13],'Yüzey altı mineral kaybı','Subsurface mineral loss','Tekrarlayan asit etkisi minede tebeşirimsi bir alan oluşturabilir. Dış yüzey henüz bütündür.','Repeated acid exposure can produce a chalky area in enamel while the surface remains intact.'),
    stage(.75,[.04,1.61,.015],'Mine yüzeyi çöker','Enamel breaks down','Bu örnekte zayıflayan yüzey çöker ve çiğneme oluğunda küçük bir kavite açılır.','Here the weakened surface breaks down and a small cavity opens in the groove.'),
    stage(1,[.038,.957,.023],'Dentine ulaşan çürük','Decay reaches dentin','Çürük mine-dentin sınırını geçer. Bu kesitte pulpa odası henüz açılmamıştır.','Decay crosses the enamel-dentin junction. The pulp chamber has not been exposed in this section.'),
  ],
  eye:[-.099,.245,1],center:[0,.027,-.45],size:[4.31,5.99],
  build(root){
    const ticks:Tick[]=[],dentin=mat(0xe9bf80,.57),enamel=mat(0xffefd2,.28),pulp=mat(0xc95a53,.42);
    solid(root,'Root dentin',dentin,[[-1.54,.79],[-1.39,-.17],[-1.33,-1.29],[-1.29,-2.48],[-1.06,-2.77],[-.804,-2.38],
      [-.594,-1.51],[-.35,-.851],[-.03,-.667],[.402,-.81],[.754,-1.78],[1.04,-2.54],[1.25,-2.61],[1.38,-1.92],
      [1.42,-.42],[1.54,.79]],-.028,1.13,.027);
    const cementum=mat(0xc49b6a);
    for(const side of [-1,1]){
      const sign=(x:number)=>x*side;
      cord(root,'Cementum',cementum,[[sign(1.42),.16,-.021],[sign(1.381),-.76,-.048],[sign(1.34),-1.85,-.06],
        [sign(1.26),side<0?-2.54:-2.5,-.073],[sign(1.133),side<0?-2.73:-2.637,-.118]],.049);
      cord(root,'Root canal',pulp,[[sign(.594),.28,.059],[sign(.774),-.6,.044],[sign(1.019),-1.59,.042],[sign(1.11),-2.591,.019]],.105);
      cord(root,'Pulp vessel',mat(0x8b2e37),[[sign(.288),.33,.202],[sign(.641),.033,.183],[sign(.849),-.9,.141],
        [sign(1.051),-1.96,.113],[sign(1.126),-2.54,.105]],.024);
    }
    const neck=(x:number)=>.287-.169*(x/1.7)**2;
    for(let i=0;i<2;i++){
      for(const z of [0,-1.154]){
        const side=patch(root,i?'Enamel section':'Coronal dentin',i?enamel:dentin,102,14,(u,v,t)=>{
          const x=(2*u-1)*1.71,h=heights(x,z,t);
          const w=1-(i?0:.157*(1-v)**2);
          return [x*w,i?mix(h.junction,h.surface,v):mix(neck(x),h.junction,v),z];
        },keys);ticks.push(side.seek);
      }
      for(const s of [-1,1]){
        patch(root,'Cervical margin',i?enamel:dentin,32,15,(u,v)=>{
          const z=-1.154*u,h=heights(1.71*s,z,0);
          const w=i?1+.031*sin(3.14159*v)-.157*(1-v)**3:1-.157*(1-v)**2;
          return [1.71*w*s,mix(.113,i?h.surface:h.junction,v),z];
        });
      }
    }
    const top=patch(root,'Occlusal surface',enamel,114,42,(u,v,t)=>{
      const x=-1.71+3.42*u,z=-1.154*v;
      return [x,heights(x,z,t).surface,z];
    },keys);
    ticks.push(top.seek);
    solid(root,'Pulp chamber',pulp,[[-.87,.14],[-.821,.951],[-.61,.724],[-.01,.61],[.57,.712],[.859,.948],[.88,.11],
      [.706,-.375],[.29,-.23],[-.167,-.199],[-.724,-.343]],.147,.151,.038);
    const rays=cells(root,'Dentinal tubules',mat(0xd6a76b),84);
    const bacteria=cells(root,'Dental plaque',mat(0xbb9952,.54),89),acid=cells(root,'Acid in biofilm',mat(0xf5c454),33);
    const white=cells(root,'Porous enamel',mat(0xfffefd,.86),96);
    const brown=mat(0x72412c,.8,.98);
    const floor=patch(root,'Cavity floor',brown,42,19,(u,v,p)=>{
      const z=-.76*v,x=(2*u-1)*(.25+.19*rise(p,.74,1))*(1-.86*v*v)-.063*sin(7*z);
      return [x,heights(x,z,p).surface+.007,z];
    },keys);
    const lesion=patch(root,'Affected dentin',mat(0xad632d,.68),38,11,(u,v,p)=>{
      const x=(2*u-1)*.493,h=heights(x,0,p);
      return [x,h.junction-(.138+.038*sin(27*x))*v*(1-(2*u-1)**2)*rise(p,.757,1),.023];
    },keys);
    return play(...ticks,p=>{
      const bio=rise(p,.031,.22)*(1-.625*rise(p,.55,.9));
      const initial=rise(p,.28,.531);
      floor.seek(p);floor.o.visible=p>.536;brown.opacity=rise(p,.535,.747);
      lesion.seek(p);lesion.o.visible=p>.77;
      for(let i=0;i<84;i++){
        const x=-1.57+3.14*i/84;
        const y=mix(.86,heights(x,0,0).dej-.17,rand(i));
        const height=heights(x,0,p).junction;
        const r=.092*rise(height-y,.092,.16);
        rays.place(i,[x,y,.003],[Math.min(.009,r),r,Math.min(.009,r)],-.21*x);
      }
      for(let i=0;i<96;i++){
        const u=rand(i+151),x=.721*(rand(i+33)-.5);
        const z=-.53*rand(i+14);
        // Subsurface mineral loss belongs to remaining enamel, never dentin.
        const px=x*(.47+u*.63),h=heights(px,0,p),depth=h.surface-h.junction;
        const w=min(.12*depth,initial*(.028+.038*u)*(1-rise(p,.55,.788)))*rise(depth,.054,.13);
        white.place(i,[px,h.surface-depth*(.19+.616*u),.016],[w,w*1.1,w*.42],i);
        if(i<89){
          const k=bio*(.041+.052*u);
          bacteria.place(i,[x,heights(x,z,p).surface+k*(.55+1.08*rand(i)),z+.026],[k*1.4,k,k],.77*i);
        }
        if(i<33){
          const k=rise(p,.105,.239)*(1-rise(p,.29,.67))*.046;
          acid.place(i,[x,heights(x,0,p).surface+.041,.157],[k,k,k]);
        }
      }
    });
  },
};
