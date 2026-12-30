import { erythrocytes } from './shared/g06/blood.ts';
import type { Mechanism } from './types.ts';
import {type P, ramp, noise, ball, cloud, cable, curve, tint, PI, sin, cos} from './shared/g06.ts';

export const mechanism:Mechanism = {
  kind:'function',
  title:["B12 emiliminden hücre olgunlaşmasına","From B12 uptake to cell maturation"],
  note:["İntrinsik faktör eksikliği örneği. Bağırsak, ilik ve kan farklı ölçeklerde. Yayma bulguları B12 eksikliğine özgü değildir.","An example of intrinsic factor deficiency. Intestine, marrow and blood use different scales. Blood film findings are not specific to B12 deficiency."],
  sources:[
    ["MSD Manuals","https://www.msdmanuals.com/professional/nutritional-disorders/vitamin-deficiency-dependency-and-toxicity/vitamin-b12-deficiency"],
    ["MSD Manuals · Megaloblastic anaemias","https://www.msdmanuals.com/professional/hematology/anemias-caused-by-deficient-erythropoiesis/megaloblastic-macrocytic-anemias"],
  ],
  eye:[0,0.12,1],center:[0,0,0],size:[8.35,5.08],
  steps:[
    {at:0, point:[-2.36,0.58,0.12], title:["Terminal ileum","Terminal ileum"],
      text:["Mide kaynaklı intrinsik faktöre bağlanan B12, ince bağırsağın son bölümündeki hücrelerce alınır.","Cells in the last part of the small intestine take up B12 bound to gastric intrinsic factor."]},
    {at:0.25, point:[-2.33,1.47,0.29], title:["Emilim azalması","Reduced uptake"],
      text:["Bu örnekte intrinsik faktör yetersiz. Bağlanamayan B12’nin çoğu bağırsak boşluğunda kalıyor.","Here intrinsic factor is deficient. Most unbound B12 stays in the bowel lumen."]},
    {at:0.5, point:[0.85,1.07,0.65], title:["DNA sentezi","DNA synthesis"],
      text:["Depolar zamanla tükenirse kemik iliğindeki öncül hücrelerin DNA sentezi aksayabilir.","As stores become depleted over time, DNA synthesis in marrow precursors can be impaired."]},
    {at:0.75, point:[1.1,0.91,0.84], title:["Olgunlaşma uyumsuzluğu","Asynchronous maturation"],
      text:["Büyüyen eritrosit öncülünde çekirdeğin olgunlaşması sitoplazmanın gerisinde kalır.","Nuclear maturation lags behind cytoplasmic maturation in an enlarged erythroid precursor."]},
    {at:1, point:[2.68,-0.94,0.43], title:["Kan yayması","Blood film"],
      text:["Büyük oval eritrositler ve çekirdeği fazla loblu nötrofiller görülebilir.","Large oval red cells and neutrophils with hypersegmented nuclei may appear."]},
  ],
  build(root) {
    // Oblique ileal villi with a single epithelial rim and brush border.
    const cells=cloud(root,60,0xd78b70),brush=cloud(root,180,0xf0c0a0,8),bases=cloud(root,60,0x8e5361);
    for(let i=0;i<3;i++){
      const x=-3.38+i*1.025,top=i===1?.31:-.19;
      const trunk=ball(root,0xb96659,[x,-1.03,-.17],[.49,1.1+top,.32]);
      trunk.rotation.z=.04*(i-1);
      cable(root,0xb6473d,curve([[x-.18,-2,.14],[x-.17,-.84,.15],[x,-.12+top,.15],[x+.17,-.84,.15],[x+.19,-2,.14]]),.056);
      for(let j=0;j<20;j++){
        const a=(j+.5)*PI/20,k=i*20+j;
        const xx=x+.43*cos(a),y=-1.11+(1.38+top)*sin(a);
        cells.put(k,xx,y,.12,.185,.125,.113,a);
        bases.put(k,xx-.063*cos(a),y-.063*sin(a),.213,.059,.046,.052,a);
        for(let l=0;l<3;l++)brush.put(3*k+l,xx+.21*cos(a)+.048*(l-1)*sin(a),
          y+.21*sin(a)-.048*(l-1)*cos(a),.124,.072,.017,.02,a);
      }
    }
    cells.end();brush.end();bases.end();
    const vitamin=cloud(root,11,0xeab544,14),carrier=cloud(root,11,0x63a8a3,14);
    const precursor=ball(root,0x95719e,[1,.95,0],[.76,.71,.59]);
    const nucleus=ball(root,0x694572,[.95,1,.46],[.49,.46,.27]);
    const chromatin=cloud(root,64,0x9c759e,9);
    const normal=erythrocytes(root,2),oval=erythrocytes(root,3);
    const leuk=ball(root,0xe8bcba,[2.72,-.94,0],[.85,.8,.58],.34);
    const lobes=cloud(root,6,0x583664,17),granules=cloud(root,76,0xb67c9f,7);
    const bridges=cable(root,0x67416e,curve(Array.from({length:6},(_,i):P=>[2.72+.41*cos(i*1.02),-.94+.38*sin(i*1.02),.32])),.048,45);
    return t=>{
      const block=ramp(t,0,.25),poor=ramp(t,.25,.52),large=ramp(t,.46,.74),film=ramp(t,.73,1);
      for(let i=0;i<11;i++){
        const a=i%3,x=-3.24+.84*a+.29*sin(i),y=.71+.33*Math.floor(i/3);
        const k=block*(i===1?.25:1);
        vitamin.put(i,x+.29*k,y+.43*k,.17,.125);
        carrier.put(i,x-.055,y+.114,.12,.187*(1-k),.128*(1-k),.16*(1-k),i);
      }
      vitamin.end();carrier.end();
      precursor.scale.set(.69+.44*large,.67+.42*large,.62+.24*large);
      nucleus.scale.set(.412+.19*poor,.404+.178*poor,.24+.16*poor);
      nucleus.position.z=.49+.21*large;
      tint(precursor,0x8977a7,0xdb8b80,large);
      for(let i=0;i<64;i++){
        const a=2.4*i,r=Math.sqrt((i+.6)/64);
        chromatin.put(i,.95+cos(a)*r*nucleus.scale.x,1+sin(a)*r*nucleus.scale.y,
          nucleus.position.z+nucleus.scale.z*Math.sqrt(1-r*r),.049+.017*poor,.032,.026,a);
      }
      chromatin.end();
      normal(0,2.65,1.49,0,.462,1,.59,.32);
      normal(1,3.34,.66,0,.445,1,.16,-.27);
      for(let i=0;i<3;i++)oval(i,-.078+.658*i,-.68-.97*(i%2),0,.44*film+.0001,1.43,-.65+i*.25,.21);
      leuk.scale.set(.85*film,.81*film,.64*film);
      bridges.obj.visible=film>.33;
      bridges.obj.scale.setScalar(film);bridges.obj.position.set(2.72*(1-film),-.94*(1-film),.32*(1-film));
      for(let i=0;i<6;i++)lobes.put(i,2.72+.41*film*cos(i*1.02),-.94+.38*film*sin(i*1.02),.32,.196*film,.172*film,.184*film,i);
      for(let i=0;i<76;i++){
        const a=i*2.4,r=noise(i)*.74;
        granules.put(i,2.72+r*cos(a)*film,-.94+r*sin(a)*film,.48-r*r*.45,.022*film);
      }
      lobes.end();granules.end();
    };
  },
};
