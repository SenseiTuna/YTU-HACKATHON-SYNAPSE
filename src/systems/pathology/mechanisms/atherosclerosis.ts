import type { Mechanism } from './types.ts';
import { studio, ease, mix, hash, sin } from './shared/g01/tissue.ts';
import { artery } from './shared/g01.ts';

export const mechanism: Mechanism = {
  title:["Karın aortunda plak gelişimi","Plaque formation in the abdominal aorta"], kind:'change',
  note:["Boyuna kesitte arka duvar altta. Hücreler büyütülmüştür. Her plak bu kadar daralma yapmaz.","Posterior wall below in longitudinal section. Cells are enlarged. Many plaques cause less narrowing."],
  sources:[["NHLBI","https://www.nhlbi.nih.gov/health/atherosclerosis"],["Cardiovascular Research","https://pmc.ncbi.nlm.nih.gov/articles/PMC8479803/"]],
  center:[0,-0.13,-0.18], size:[7.5,3.95], eye:[0.03,0.08,1],
  steps:[
    {at:0, title:["Sağlam iç yüzey","Intact lining"],
      text:["Kan, aortun düz iç yüzeyi boyunca ilerler. İnce intima kas tabakasının içindedir.","Blood passes over a smooth lining. The thin intima lies inside the muscular layer."], point:[-2.3,-1,0]},
    {at:0.25, title:["LDL tutulması","LDL retention"],
      text:["LDL parçacıkları endotelin altında tutulur. Dışa genişleme akım yolunu bir süre korur.","LDL particles accumulate beneath the endothelium. Outward remodelling initially preserves the lumen."], point:[0.014,-1.043,0.075]},
    {at:0.5, title:["Köpük hücreleri","Foam cells"],
      text:["Dokuya geçen monositlerden gelişen makrofajlar lipit yüklenir ve köpük hücrelerine dönüşür.","Monocytes enter the wall and differentiate into macrophages. Lipid uptake turns these into foam cells."], point:[-0.336,-0.89,0.223]},
    {at:0.75, title:["Lipit çekirdeği","Lipid core"],
      text:["Hücre kalıntıları ve lipitler birikir. Düz kas hücrelerinin ürettiği lifler çekirdeğin üstünde bir başlık oluşturur.","Lipid and cell debris accumulate. Fibres produced by smooth muscle cells form a cap over the core."], point:[0.12,-0.28,0.09]},
    {at:1, title:["Eksantrik plak","Eccentric plaque"],
      text:["Arka duvardaki plak lümene uzanır. Kan öndeki dar kanaldan geçmeye devam eder.","The posterior plaque projects into the lumen. Blood still passes through the narrow anterior channel."], point:[0.051,0.534,0.135]},
  ],
  build(root) {
    const s=studio(root);
    const growth=(t:number)=>.17*ease(t,0,.25)+.21*ease(t,.23,.5)+.62*ease(t,.45,1);
    const {core,flow,floor}=artery(s,(x,y,z)=>[x,y,z],growth,1.54,0,1.88);
    s.stream('Aortic flow','#ffb594',flow,23,.122,()=>1,t=>1.6*t,.077);
    s.cells('Retained LDL','#f8d058',54,(o,i,t)=>{
      const x=(hash(i+4)-.5)*2.55;
      o.position.set(...core(x,.21+.54*hash(i+92),t,.055));
      o.scale.setScalar((.025+.017*hash(i))*ease(t,.02+hash(i)/8,.24)*(1-.71*ease(t,.4,.68)));
    });
    function immune(i:number,t:number) {
      const x=(hash(i+55)-.5)*2.19;
      const p=core(x,.31+hash(i+53)*.42,t,.108);
      p[1]=mix(floor(x,t)+.19,p[1],ease(t,.23+.065*hash(i),.43));
      return p;
    }
    s.cells('Lipid-laden macrophages','#e9ac5c',14,(o,i,t)=>{
      const r=.107*ease(t,.25,.42)*(1-.53*ease(t,.58,.85));
      o.position.set(...immune(i,t)); o.scale.set(r*1.19,r,r);
    });
    s.cells('Intracellular droplets','#ffe4a4',84,(o,j,t)=>{
      const i=Math.floor(j/6),r=ease(t,.32,.49)*(1-.6*ease(t,.55,.82));
      o.position.set(...immune(i,t));
      o.position.x+=.068*r*sin(j*4); o.position.y+=.062*r*sin(j*7); o.position.z+=.09*r;
      o.scale.setScalar(.03*r);
    });
    return s.pose;
  },
};
