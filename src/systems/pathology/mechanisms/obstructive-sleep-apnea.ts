import type {Mechanism} from './types.ts';
import {type P,type Tick,stage,solid,mat,path,flex,bundle,cord,cells,play,sin,cos,bell,rise,seq} from './shared/g02.ts';

const tongue=(x:number,y:number,z:number,t:number):P=>{
  const rear=rise(x,-1.39,.62)*rise(y,-2.19,-1.45);
  return [x+t*rear*(.24+.402*bell(y+.85,.74)),y-.16*rear*t,z+.036*rear*t];
};
const palate=(x:number,y:number,z:number,t:number):P=>{
  const free=rise(x,-.6,.776);
  return [x+.725*free*t,y-.109*free*t,z+.048*free*t];
};
export const mechanism:Mechanism={
  title:['Uykuda yutak daralması ve yeniden açılması','Pharyngeal collapse and reopening during sleep'],kind:'function',
  note:['Yandan kesitte yüz solda. Tek bir tıkanma döngüsü gösterilir. Hava izleri ve doku hareketleri basınç ya da süre ölçümü değildir.',
    'Sagittal section with the face on the left. This is one possible obstructive cycle. Air tracers and tissue movements do not measure pressure or duration.'],
  sources:[['NHLBI','https://www.nhlbi.nih.gov/health/sleep-apnea/causes']],
  steps:[
    stage(0,[1.21815,.32424,.12826],'Yutak açık','Open pharynx','Yutak kaslarının desteğiyle hava, yumuşak damağın ve dil kökünün arkasından geçer.','Muscle tone keeps the passage open behind the soft palate and tongue base.'),
    stage(.25,[.64,-.48,.16],'Kas tonusu azalır','Muscle tone falls','Uykuda kas desteği azalınca dil kökü ve yumuşak damak arkaya kayabilir.','During sleep, reduced muscle tone can let the tongue base and soft palate shift backwards.'),
    stage(.5,[1.401,.403,.162],'Yutak daralır','Pharyngeal narrowing','Soluk alma sırasında yumuşak damak arka duvara yaklaşır. Dar aralıktan daha az hava geçer.','On inspiration, the soft palate approaches the posterior wall. Less air passes through the gap.'),
    stage(.75,[1.56,.39,.12],'Çabaya rağmen akım durur','Flow stops despite effort','Yumuşak damak arka duvara temas eder. Soluk alma çabası sürerken hava akımı geçici olarak durur.','The soft palate contacts the posterior wall. Airflow stops temporarily despite continuing breathing effort.'),
    stage(1,[1.19155,-1.04605,.0674],'Hava yolu yeniden açılır','The airway reopens','Kısa bir uyanıklık tepkisiyle kas tonusu artabilir. Yutak yeniden açılır ve hava geçer.','A brief arousal may restore muscle tone. The pharynx reopens and airflow resumes.'),
  ],
  eye:[.019,.05,1],center:[-.39,.01,-.37],size:[7.47,6.29],
  build(root){
    const bone=mat(0xe6bf94,.68),mucosa=mat(0xd78678,.46),muscle=mat(0xab5354),fibres=mat(0xd67a6b);
    const ticks:Tick[]=[],times=[0,.5,1];
    const wall=solid(root,'Posterior pharyngeal wall',mucosa,[[1.61,1.33],[1.69,.51],[1.62,-.58],[1.55,-1.36],
      [1.45,-2.01],[1.33,-2.81],[2.25,-2.86],[2.44,-1.02],[2.57,1.25],[2.35,2.34],[1.47,2.67],[-.71,2.72],[-2.48,2.33],
      [-2.22,2.02],[-.26,2.19],[.81,2.01],[1.46,1.71]],.021,1.36);
    const narrowWall=flex(wall,times,(x,y,z,t)=>[x-.104*t*bell(y,.99)*bell(x-1.6,.45),y,z]);
    for(let i=0;i<4;i++){
      const y=1.63-1.18*i;
      solid(root,'Cervical vertebral body',bone,[[2.18,y+.36],[2.88,y+.51],[3.02,y-.32],[2.18,y-.45],[2.09,y-.12]],.132,1.02);
      if(i<3)solid(root,'Intervertebral disc',mat(0xcca081),[[2.16,y-.5],[2.9,y-.414],[2.89,y-.653],[2.21,y-.72]],.072,.85);
    }
    solid(root,'Hard palate',bone,[[-3.15,1.28],[-2.13,1.34],[-.65,1.37],[-.47,1.13],[-1.95,1.04],[-2.93,.85]],.06,1.35);
    solid(root,'Inferior concha',mucosa,[[-2.62,1.766],[-2.19,2.017],[-.36,1.98],[.39,1.72],[-.08,1.661],[-2.48,1.661]],-.035,1.17);
    solid(root,'Mandible',bone,[[-3.31,-.45],[-2.92,-.39],[-2.34,-1.31],[-1.19,-1.9],[-1.37,-2.37],[-2.67,-2.04],[-3.38,-1.41]],.052,1.22);
    for(const s of [-1,1])solid(root,'Incisor',mat(0xf8e8c8),[[-3.22,.3*s+.18],[-2.93,.22*s+.18],[-2.79,1.08*s+.18],
      [-2.94,1.25*s+.18],[-3.09,.85*s+.18]],.104,.83);
    const velum=solid(root,'Soft palate and uvula',mat(0xd07668,.4),[[-.84,1.37],[-.15,1.34],[.43,1.14],[.72,.8],[.8,.44],
      [.69,.28],[.56,.4],[.41,.68],[-.03,.89],[-.78,1.07]],.184,1.02);
    const lift=flex(velum,times,palate);
    const tendon=cord(root,'Palatal muscle',muscle,[[-.59,1.22,.188],[-.06,1.14,.19],[.43,.93,.189],[.665,.51,.19]],.057);
    const liftFiber=flex(tendon,times,palate);
    const body=solid(root,'Tongue and tongue base',muscle,[[-2.79,.155],[-2.46,.42],[-1.6,.664],[-.71,.73],[.056,.45],
      [.58,-.16],[.784,-.89],[.62,-1.46],[.33,-1.86],[-.16,-2.02],[-1.23,-1.88],[-2.31,-1.22],[-2.63,-.54]],.126,1.26,.068);
    const back=flex(body,times,tongue);
    const lines:[P[],number][]=seq(29,(_,u)=>{
      const a=2.28-2.54*u;
      const x=-1.18+1.75*cos(a),y=-.86+1.34*sin(a);
      return [[[-2.36+.14*u,-1.04,.119],[-1.76+.38*u,-.64-.21*u,.124],[(x-1.11)/2,(y-.55)/2,.124],[x,y,.127]],.014+.021*u];
    });
    const fan=flex(bundle(root,'Genioglossus fascicles',fibres,lines),times,tongue);
    const lining=cord(root,'Dorsal mucosa',mucosa,[[-2.73,.22,.1],[-1.65,.681,.12],[-.74,.76,.134],[.11,.46,.149],[.61,-.12,.132],[.8,-.84,.114],[.65,-1.45,.112]],.061);
    const coat=flex(lining,times,tongue);
    const inlet=solid(root,'Laryngeal inlet',mucosa,[[-1.16,-1.94],[.18,-1.93],[.58,-1.63],[.72,-1.74],[.63,-2.77],[-.83,-2.81]],-.015,.91);
    const air=cells(root,'Inspiratory airflow',mat(0x9dcfd4,.32,.88),37);
    const top=path([[-3.65,1.61,.15],[-2.8,1.502,.15],[-1.04,1.51,.15],[.44,1.509,.15],[1.16,1.34,.15],[1.39,.94,.15]]);
    // Palate and tongue base move at different rates and heights. Interpolate
    // the path between transverse midpoints measured on each section.
    const route=path([[1.39,.94,.15],[1.242,.48,.15],[1.21,.25,.12],[1.151,-.14,.11],
      [1.208,-.76,.11],[1.185,-1.1,.11],[1.107,-1.61,.16],[1.067,-2.03,.16],[.984,-2.73,.16]]);
    return play(...ticks,p=>{
      const effort=rise(p,.45,.74)*(1-rise(p,.76,.9))*(.5-.5*cos(p*56));
      const release=1-rise(p,.797,.996);
      const b=(.386*rise(p,0,.25)+.38*rise(p,.25,.5)+.216*rise(p,.5,.695)+.018*effort)*release;
      const f=(.32*rise(p,0,.25)+.48*rise(p,.25,.5)+.2*rise(p,.5,.67))*release;
      back(b);fan(b);coat(b);lift(f);liftFiber(f);narrowWall(b);
      inlet.position.y=-.164*effort;
      for(let i=0;i<37;i++){
        const a=(i/37+1.84*p-.334*rise(p,.58,.9))%1;
        const u=a<.51?a/.51:(a-.51)/.49,c=a<.51?top:route;
        const q=c.getPointAt(u),d=c.getTangentAt(u);
        const v=1-rise(f,.79,.973),r=(.039+.013*rise(p,.86,1))*v*(1-.48*b);
        const shift=a>.51?.323*f*bell(q.y-.4,.429)+.312*b*bell(q.y+.987,.716):0;
        air.place(i,[q.x+shift,q.y,q.z+.074*sin(i)],[r,r*(2.14+.147*rise(p,.87,1)),r],[d.x,d.y,d.z]);
      }
    });
  },
};
