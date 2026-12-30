import type { Mechanism } from './types.ts';
import { studio, sin, cos, pi, hash, ease, mix } from './shared/g01/tissue.ts';
import { ventricle, outlet } from './shared/g01/chamber.ts';

export const mechanism: Mechanism = {
  title:["Azalmış pompa işlevi","Reduced pumping function"], kind:'function',
  note:["İki sol karıncığın başlangıç doluşu eşittir. Sağdaki örnek zayıf sistolik kasılmayı gösterir. Kesitten ejeksiyon fraksiyonu hesaplanamaz.","Both left ventricles start equally filled. The example on the right has weak systolic contraction. Ejection fraction cannot be calculated from this section."],
  sources:[["American Heart Association","https://www.heart.org/en/health-topics/Heart-failure/what-is-Heart-failure/types-of-Heart-failure"],["Mayo Clinic","https://www.mayoclinic.org/tests-procedures/ekg/expert-answers/ejection-fraction/faq-20058286"]],
  center:[0,0.02,-0.38], size:[7.64,5.23], eye:[0.03,0.08,1],
  steps:[
    {at:0, title:["Eşit başlangıç hacmi","Equal starting volume"],
      text:["İki sol karıncık diyastol sonunda aynı miktarda kan içerir.","Both left ventricles contain the same blood volume at the end of diastole."], point:[1.89,-0.555,-0.296]},
    {at:0.25, title:["Aort kapakları açılır","Aortic valves open"],
      text:["Kasılma başlar. Karıncık basıncı aort basıncını aştığında her iki kapak açılır.","Contraction begins. Both valves open when ventricular pressure exceeds aortic pressure."], point:[-2.6699,1.3949,0.1825]},
    {at:0.5, title:["Farklı kasılma","Different contractions"],
      text:["Solda duvar daha çok içe ilerler. Sağda boşluk sistolde daha az küçülür.","The wall moves further inwards on the left. The cavity on the right shrinks less during systole."], point:[2.967,-0.886,-0.047]},
    {at:0.75, title:["Azalan atım hacmi","Lower stroke volume"],
      text:["Sağdaki karıncık aynı doluştan aorta daha az kan atar.","From the same initial filling, the ventricle on the right ejects less blood into the aorta."], point:[1.0579,1.8682,0.1638]},
    {at:1, title:["Sistol sonu","End of systole"],
      text:["Sağda daha fazla kan kalır. Başlangıç hacminin atılan oranı, yani ejeksiyon fraksiyonu, daha düşüktür.","More blood remains on the right. The proportion ejected from the initial volume, or ejection fraction, is lower."], point:[1.934,-1.385,-0.157]},
  ],
  build(root) {
    const s=studio(root);
    for(const weak of [false,true]){
      const x=weak?1.89:-1.89;
      const beat=(t:number)=>(weak?.382:1)*ease(t,.13,.86);
      const opening=(t:number)=>ease(t,.12,.27)*(1-ease(t,.78,.927));
      const {at,pap}=ventricle(s,x,1.22,1.29,3.32,beat);
      const axis=outlet(s,x-.795,1.22,.495,1.25,opening,-.174);
      for(const side of [-1,1]){
        const half=(u:number,v:number):[number,number,number]=>[x+.495+side*.795*(1-u),1.22-.21*u+.057*sin(pi*u),-.69*v];
        s.sheet('Closed mitral leaflet','#e7b78c',22,12,half,false);
        for(let j=0;j<3;j++)s.sweep('Chordae tendineae','#d7a982',.013,(u,t)=>{
          const a=pap(side,1,t),b=half(.71+.12*j,.15*j);
          return [mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)];
        },12);
      }
      // A section slightly behind the trabeculae exposes residual blood.
      s.sheet('Ventricular blood pool','#822432',40,24,(u,v,t)=>{
        const a=at(.016+.895*u,pi,t),b=at(.016+.895*u,0,t);
        return [mix(a[0],b[0],v),a[1],-.426*sin(pi*v)*Math.sqrt(u)];
      });
      s.cells('Residual erythrocytes','#bc4540',96,(o,i,t)=>{
        const u=.046+.809*hash(i),v=.09+.83*hash(i+320),a=at(u,pi,t),b=at(u,0,t);
        o.position.set(mix(a[0],b[0],v),a[1],-.371*sin(pi*v)*Math.sqrt(u)+.017);
        const k=.073*(1-ease(beat(t),hash(i+46)*1.52,hash(i+46)*1.52+.108));
        o.scale.set(k,.49*k,k);o.rotation.set(i+t*.84,i*.5,i);
      },true);
      const path=(u:number,t:number):[number,number,number]=>{
        const y=mix(-1.09+.49*beat(t),2.46,u);
        // Turn into the outflow tract above the papillary muscle tip.
        return [y<1.22?mix(x+.042,axis(0),ease(y,.14,1.131)):axis((y-1.22)/1.25),y,.137];
      };
      s.stream('Forward ejection','#ffbb8d',path,weak?9:15,weak?.077:.115,opening,t=>t*(weak?.78:1.38),.047);
    }
    return s.pose;
  },
};
