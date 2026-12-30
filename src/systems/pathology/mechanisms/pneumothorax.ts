import * as T from 'three';
import type {Mechanism} from './types.ts';
import {type P,type Tick,stage,mat,add,flex,play,rise,sin,cos,tau,cells,tint,rand} from './shared/g02.ts';

// World units are millimetres relative to the right hilar attachment.
// All contacting surfaces share a continuous displacement field. There is
// greater lateral and apical recoil, with a small fixed region at the root.
function move(x:number,y:number,z:number,p:number):P{
  const d=Math.hypot(x,y,z),free=rise(d,8,70);
  const apex=rise(y,-6,83);
  const separation=rise(p,.035,.48);
  const loss=rise(p,.25,.83);
  const breath=.106*rise(p,.78,.97)-.007*rise(p,.97,1);
  const f=free*(.191*apex*separation+.44*loss-breath);
  return [x*(1-f),y*(1-.77*f)-free*apex*(9*separation+5*loss),z*(1-.86*f)];
}
const ids=[762,763,764,759,760,753,754,755,756,757,752,776];
export const mechanism:Mechanism={
  title:['Sağ pnömotoraksta akciğerin geri çekilmesi','Lung recoil in right pneumothorax'],kind:'change',atlas:true,
  note:['Soluk yüzey önceki akciğer sınırıdır. Açık renkli tanecikler plevral havayı gösterir. Plevra yaprakları ve basınç değerleri modellenmedi.',
    'The faint surface marks the original lung boundary. Pale tracers represent pleural air. Pleural layers and pressure values are not modelled.'],
  sources:[['MSD Manual','https://www.msdmanuals.com/professional/pulmonary-disorders/mediastinal-and-pleural-disorders/pneumothorax']],
  steps:[
    stage(0,[-32.73,71.81,29.116],'Göğüs duvarına komşu akciğer','Expanded lung','Normalde plevra yaprakları ince bir sıvı tabakasıyla temas eder. Akciğer göğüs kafesinin hareketine uyar.','Normally a thin film of fluid couples the pleural layers. The lung follows movement of the chest wall.'),
    stage(.25,[-13.057,89.235,7.068],'Plevral aralığa hava girer','Air enters the pleural space','Bu örnekte akciğerin tepesine yakın bir kaçaktan plevra boşluğuna hava geçer.','In this example, air enters the pleural space through a leak near the lung apex.'),
    stage(.5,[-24.19,48.96,-4.43],'Üst lob geri çekilir','Upper lobe recoil','Akciğeri açık tutan basınç farkı azalır. Üst lobun yüzeyi eski sınırından ayrılır.','The pressure difference keeping the lung expanded falls. The upper lobe recoils from its original boundary.'),
    stage(.75,[-49.38,-26.79,6.94],'Kısmi kollaps','Partial collapse','Sağ akciğerin diğer lobları da hilusa doğru çekilir. Hava akciğerin dışında birikir.','Other right lung lobes also recoil towards the hilum. Air accumulates outside the lung.'),
    stage(1,[-50.69,-28.876,35.95],'Sınırlı genişleme','Limited re-expansion','Soluk alma çabası sürse de sağ akciğer daha az genişler. Bu örnekte tansiyon pnömotoraks gösterilmez.','Despite inspiratory effort, the right lung expands less. This example does not show tension pneumothorax.'),
  ],
  center:[-22,-4,10],eye:[-.61,.14,1],size:[196,229],
  build(root,parts){
    const ticks:Tick[]=[],keys=[0,.125,.25,.375,.5,.625,.75,.83,.945,1];
    const cast=mat(0xa2bdbe,.44,.112);cast.side=T.FrontSide;
    const vertices:P[]=[];
    for(const [j,id] of ids.entries()){
      const mesh=parts.get('HRAF0'+id)!;
      const g=mesh.geometry;
      g.setAttribute('position',g.attributes.position.clone());
      g.scale(1000,1000,1000);g.translate(39,-1282,98);
      const m=mesh.material as T.MeshStandardMaterial;
      m.color.setHex(j===11?0xeaceaa:j===10?0xb36d64:j<3?0xd79089:j<5?0xd47d71:0xc37774);
      m.roughness=.48;root.add(mesh);
      if(j>=11)continue;
      if(j<10){
        const ghost=add(root,'Reference surface '+id,g.clone(),cast);
        ghost.renderOrder=2;
        const a=g.attributes.position;
        for(let n=0;n<a.count;n++)vertices.push([a.getX(n),a.getY(n),a.getZ(n)]);
      }
      const dark=tint(m,j<3?0xa35058:0x9b4b50);
      ticks.push(flex(mesh,keys,move),p=>dark(rise(p,.21,.88)));
    }
    // Pick actual peripheral points in successive superior-to-lateral sectors.
    // Place tracers strictly between corresponding resting and displaced points.
    const wall=Array.from({length:68},(_,i)=>{
      const a=2.55*(i/68),dx=-sin(a),dy=cos(a),dz=.15+.51*rand(i+9);
      const score=([x,y,z]:P)=>x*dx+y*dy+z*dz-.002*z*z;
      return vertices.reduce((a,b)=>score(a)>score(b)?a:b);
    });
    const markers=cells(root,'Pleural air',mat(0xb3e0e4,.29,.62),wall.length);
    return play(...ticks,p=>{
      const amount=rise(p,.021,.36);
      cast.opacity=.129*amount;
      wall.forEach(([x,y,z],i)=>{
        const [a,b,c]=move(x,y,z,p),u=.54+.26*sin(i*5+p*6);
        const r=(.84+1.46*rand(i+4))*rise(Math.hypot(x-a,y-b,z-c),3,15)*rise(p,.02+i*.007,.22+i*.008);
        markers.place(i,[x+(a-x)*u,y+(b-y)*u,z+(c-z)*u],[r,1.45*r,.84*r],tau*rand(i+5));
      });
    });
  },
};
