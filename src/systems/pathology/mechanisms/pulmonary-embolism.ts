import * as T from 'three';
import type {Mechanism} from './types.ts';
import {type P,stage,mat,patch,cells,path,play,tau,cos,sin,rand,rise,mix,group,cord,seq} from './shared/g02.ts';

// HRA centrelines in mm relative to (0, 1285, -75). Anatomical right is -X.
const trunk:P[]=[[24,-9,28],[21,-1,23],[17,5,14],[13,8,6]];
const right=path([...trunk,[7,6,3],[1,3,-1],[-6,1.7,-6],[-12,.7,-8.4],[-20,-.6,-10.6],[-28,-2,-12.1],[-35,-4,-12.3]]);
const left=path([...trunk,[19,10,2],[28,13,-7],[38,15,-17],[47,13,-21]]);
const axis=new T.Vector3(0,1,0);
export const mechanism:Mechanism={
  title:['Pulmoner embolide kan akımı','Blood flow in pulmonary embolism'],kind:'change',atlas:true,
  note:['Önden bakışta hastanın sağı soldadır. Bu örnekte pıhtı sağ dalı kısmen tıkar. Kan hücreleri büyütülmüş akım işaretleridir.',
    'In this anterior view the patient’s right is on the left. The embolus partially obstructs the right branch. Enlarged blood cells trace flow.'],
  sources:[['NHLBI','https://www.nhlbi.nih.gov/health/pulmonary-embolism']],
  steps:[
    stage(0,[13,8,6],'İki dala giden kan','Flow into both branches','Sağ karıncıktan çıkan kan pulmoner gövdeden iki akciğerin damarlarına dağılır.','Blood from the right ventricle passes through the pulmonary trunk into arteries supplying both lungs.'),
    stage(.25,[19.1,2.1,18.9],'Pıhtı gövdeye ulaşır','Clot enters the trunk','Genellikle derin bir toplardamardan kopan pıhtı, sağ kalbi geçerek pulmoner gövdeye ulaşabilir.','A clot, usually from a deep vein, can pass through the right heart and reach the pulmonary trunk.'),
    stage(.5,[3,4,.4],'Sağ dala sürüklenir','Entering the right branch','Kan akımı bu örnekte pıhtıyı sağ pulmoner artere taşır.','In this example, blood flow carries the clot into the right pulmonary artery.'),
    stage(.75,[-20,-.6,-10.6],'Pıhtı takılır','The clot lodges','Pıhtı damar lümeninin büyük kısmını kaplar. Kanın geçebileceği alan daralır.','The embolus occupies much of the lumen, leaving less room for blood to pass.'),
    stage(1,[-32,-3,-12],'İleride kan akışı azalır','Reduced downstream flow','Sağdaki tıkanıklığın ötesine daha az kan ulaşır. Sol pulmoner arterde akım sürer.','Less blood reaches the region beyond the obstruction on the right. Flow continues through the left pulmonary artery.'),
  ],
  center:[7,3,1],eye:[-.17,.79,1],size:[112,86],
  build(root,parts){
    for(const id of [726,727,728,626]){
      const o=parts.get('HRAF0'+id)!;
      const m=o.material as T.MeshStandardMaterial;
      o.geometry.setAttribute('position',o.geometry.attributes.position.clone());
      o.geometry.scale(1000,1000,1000);o.geometry.translate(0,-1285,75);
      m.color.setHex(id===626?0xd9b38b:0x7599ac);
      m.side=T.FrontSide;m.transparent=true;m.depthWrite=false;m.opacity=id===626?.58:.32;
      m.roughness=.34;root.add(o);
    }
    const clot=group(root,'Embolus');
    const brown=mat(0x76212f,.35),fibrin=mat(0xc46a54,.48);
    function rind(a:number,t:number,s:number):P{
      const d=Math.pow(Math.max(.00001,sin(t*Math.PI)),.46);
      const r=d*(5.69+.48*sin(4*a+9*t)+.41*cos(9*a-6*t)+.24*sin(19*a+34*t))*s;
      return [r*cos(a)+1.1*sin(5*t),17*(t-.5),1.08*r*sin(a)+.67*cos(7*t)];
    }
    patch(clot,'Packed erythrocytes',brown,57,36,(u,v)=>rind(u*tau,v,1));
    for(let i=0;i<9;i++){
      cord(clot,'Fibrin striae',fibrin,seq(16,(_,u)=>rind(i*2.4+2.24*u+.14*sin(7*u+i),.12+.81*u,1.003)),.15);
    }
    const nodules=cells(clot,'Aggregated cells',mat(0x9e3440,.45),115);
    for(let i=0;i<115;i++){
      const k=.33+.34*rand(i+33);
      nodules.place(i,rind(2.4*i,.04+.92*rand(i+14),.98),[k,1.3*k,k],i);
    }
    const red=cells(root,'Pulmonary blood',mat(0xa54653),66),light=cells(root,'Flow tracers',mat(0xe1aea0),66);
    const pt=new T.Vector3(),dir=new T.Vector3(),dx=new T.Vector3(),dz=new T.Vector3();
    const target=.8;
    return play(p=>{
      const entry=rise(p,.025,.21),lodged=rise(p,.52,.76),deficit=rise(p,.747,.985);
      const t=mix(.055,.148,rise(p,.04,.25))+.334*rise(p,.25,.51)+(target-.482)*rise(p,.5,.75);
      right.getPoint(t,pt);right.getTangent(t,dir);
      clot.position.copy(pt);clot.quaternion.setFromUnitVectors(axis,dir);
      clot.scale.set(entry*(.697+.221*lodged),entry*(1.19-.18*lodged),entry*(.66+.199*lodged));
      for(let i=0;i<66;i++){
        const toRight=i%2===0,route=toRight?right:left;
        const u=(i/66+1.64*p+.027*rand(i+87))%1;
        route.getPointAt(u,pt);route.getTangentAt(u,dir);
        dx.crossVectors(dir,axis).normalize();dz.crossVectors(dx,dir).normalize();
        const after=toRight?rise(u,.73,.87):0;
        const near=entry*(1-rise(pt.distanceTo(clot.position),6.8,13.5));
        const a=i*2.39996,r=mix(1.04+2.38*rand(i+5),5.32,near);
        pt.addScaledVector(dx,r*cos(a)).addScaledVector(dz,r*sin(a));
        // A residual stream remains around this partial obstruction.
        const k=(1.111+.467*rand(i+9))*(1-(i%8===0?.39:.98)*after*deficit)*(1-.69*near);
        const d:P=[dir.x,dir.y,dir.z];
        red.place(i,[pt.x,pt.y,pt.z],[k,k*.56,k],d);
        light.place(i,[pt.x,pt.y,pt.z+.61*k],[k*.64,k*.32,k*.52],d);
      }
    });
  },
};
