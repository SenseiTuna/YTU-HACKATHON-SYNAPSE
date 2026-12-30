import type { Mechanism } from './types.ts';
import { studio, ease, mix, pi, sin, cos, type P } from './shared/g01/tissue.ts';
import { outlet } from './shared/g01/chamber.ts';

export const mechanism: Mechanism = {
  title:["Kas tipi ventriküler septum defekti","Muscular ventricular septal defect"], kind:'function',
  note:["Önden kesitte sol karıncık sağda. Açıklık doğuştan vardır. Bir olası şant örneğinde akciğerler ve dönüş yolu kesit dışında kalır.","In this frontal section the left ventricle is on the right. The opening is congenital. This shunt example omits the lungs and return pathway."],
  sources:[["MSD Manual Professional","https://www.msdmanuals.com/professional/pediatrics/congenital-cardiovascular-anomalies/ventricular-septal-defect-vsd"]],
  center:[0.08,0.09,-0.39], size:[7.38,6.32], eye:[0.145,0.07,1],
  steps:[
    {at:0, title:["Doğuştan açıklık","Congenital opening"],
      text:["Kas dokusundaki açıklık iki karıncığı birleştirir. Doğumdan hemen sonra akciğer damar direnci hâlâ yüksektir.","A muscular opening connects the ventricles. Pulmonary vascular resistance is still high just after birth."], point:[-0.01,-0.095,-0.372]},
    {at:0.25, title:["Akciğer direnci düşer","Pulmonary resistance falls"],
      text:["İlk haftalarda akciğer damar direnci azalır. Sağ karıncıktan akciğerlere kan geçişi kolaylaşır.","Pulmonary resistance falls over the first weeks. Blood passes more readily from the right ventricle to the lungs."], point:[-1.15,2.377,0.095]},
    {at:0.5, title:["Soldan sağa şant","Left-to-right shunt"],
      text:["Sistolde yüksek basınçlı sol karıncıktan sağ karıncığa kan geçer.","During systole blood crosses from the higher-pressure left ventricle to the right ventricle."], point:[0.066,-0.106,0.065]},
    {at:0.75, title:["Artan akciğer akımı","Increased pulmonary flow"],
      text:["Şantla gelen kan da sağ karıncıktan akciğer atardamarına atılır.","The right ventricle ejects the additional shunted blood into the pulmonary artery."], point:[-1.0704,1.4436,0.1781]},
    {at:1, title:["Sol kalbe hacim yükü","Left heart volume load"],
      text:["Akciğerlerden sol kalbe dönen kan artar. Büyük bir şant sol kalp boşluklarını genişletebilir.","More blood returns from the lungs to the left heart. A large shunt can enlarge the left chambers."], point:[2.308,-0.694,-0.065]},
  ],
  build(root) {
    const s=studio(root);
    const resistanceFall=(t:number)=>ease(t,0,.32),load=(t:number)=>ease(t,.764,1);
    const systole=(t:number)=>ease(t,.245,.61)*(1-ease(t,.762,.974));
    const eject=(t:number)=>ease(t,.14,.295)*(1-ease(t,.758,.872));
    const base=1.37,apex=-2.58,zBack=-1.51,hole=-.109;
    const half=(y:number,t:number)=>.209+.064*systole(t)+.034*sin(y*1.59);
    const shift=(y:number,t:number)=>.157*sin(1.19*y)-.12*systole(t)*cos(y*.81);
    // A hemicylindrical bore at the cut plane. The two endocardial surfaces
    // extend from its semicircle to the rectangular margins of the septum.
    const rim=(a:number,h:number,t:number):P=>{
      const y=hole+.373*cos(a);
      return [shift(y,t)+h*half(y,t),y,-.373*sin(a)];
    };
    s.sheet('Muscular defect rim','#763434',45,12,(u,v,t)=>rim(pi*u,2*v-1,t));
    // Continue the septal myocardium into the rounded ventricular apex.
    s.sheet('Apical cap','#ab4d41',26,9,(u,v,t)=>{
      const drop=mix(.298,.506,u)+.058*sin(pi*u);
      return [shift(apex,t)+(2*u-1)*half(apex,t),apex-drop*v,.014*sin(pi*u)];
    });
    for(const side of [-1,1]){
      s.sweep('Defect lip','#dd9477',.034,(u,t)=>rim(pi*u,side,t),30,[1,0,0]);
      s.sheet('Septal endocardium','#ac5849',76,19,(u,v,t)=>{
        const a=pi*u,r=rim(a,side,t);
        const d=Math.min(-zBack/Math.max(.0001,sin(a)),(cos(a)>0?base-hole:hole-apex)/Math.max(.0001,Math.abs(cos(a))));
        const y=mix(r[1],hole+d*cos(a),v);
        return [shift(y,t)+side*half(y,t),y,mix(r[2],-d*sin(a),v)];
      });
      s.sheet('Septal muscle','#ba5846',35,12,(u,v,t)=>{
        const y=mix(hole+.373*side,side>0?base:apex,u);
        return [shift(y,t)+(v*2-1)*half(y,t),y,.014*sin(pi*v)];
      },true,.11);
      const left=side>0;
      const wall=(u:number,v:number,h:number,t:number):P=>{
        const y=mix(apex,base,u),z=-1.51*sin(pi*v),f=Math.sqrt(u*(2-u));
        const span=left?2.36+.418*load(t):2.18;
        const width=f*span*(1+.123*sin(pi*u))*(1-.206*systole(t)*(1-u*u));
        const start=shift(y,t)+side*half(y,t);
        const w=h*(left?.506:.298);
        return [start+side*(width+w*f)*cos(v*pi),y-w*(1-u)**3,z];
      };
      const c=left?'#863431':'#694052';
      for(const h of [0,1])s.sheet('Ventricular shell',h?'#a04438':c,43,26,(u,v,t)=>wall(u,.5*v,h,t));
      for(const [lo,hi,color] of [[0,.116,'#dfa17e'],[.116,.92,'#ac473b'],[.92,1,'#cf7861']] as const)
        s.sheet('Free wall',color,43,8,(u,v,t)=>wall(u,0,mix(lo,hi,v),t));
      for(let j=0;j<8;j++)s.sweep('Apical trabecula','#aa534a',u=>.026+.067*sin(pi*u),(u,t)=>{
        const p=wall(.095+.544*u+.042*sin(j*19),.038+.056*j+.032*sin(u*pi+j),0,t);
        p[0]-=side*.134*sin(pi*u);return p;
      },18,[1,0,0]);
      const x=left?1.07:-.951;
      const axis=outlet(s,x,base,.525,1.6,eject,side*.136,left?'#a8463f':'#7d5365');
      if(!left){
        for(const node of root.children) {
          if(node.name==='Aortic cusp')node.name='Pulmonary cusp';
          if(node.name==='Aortic wall')node.name='Pulmonary trunk wall';
        }
      }
      // Close the base around the outflow and the atrioventricular inlet.
      s.sheet('Basal muscle','#ba5b4b',17,8,(u,v,t)=>{
        const x1=shift(base,t)+side*half(base,t);
        return [mix(x1,x-side*.525,u),base+.042*sin(pi*u),-.62*v];
      });
      s.sheet('Atrioventricular inlet','#e1a482',26,13,(u,v,t)=>{
        const a=x+side*.525,b=wall(1,0,0,t)[0];
        return [mix(a,b,u),base-.163*sin(pi*u)*(1-load(t)), -v*.68-.57*load(t)*sin(pi*u)];
      });
      s.stream(left?'Systemic output':'Pulmonary output',left?'#ffbd8a':'#c6abcd',(u,t)=>{
        const y=mix(-.79,2.92,u);
        return [axis(Math.max(0,(y-base)/1.6))+side*.46*(1-ease(u,.064,.59))-(left?0:.134),y,.069];
      },16,.109,t=>(left?eject(t):ease(t,.19,.3)*(1-ease(t,.758,.872)))*(left?.87:.65+.28*resistanceFall(t)+.43*ease(t,.51,.739)),t=>1.68*t,.048);
    }
    s.stream('Left to right through the defect','#ffd39b',[[1.17,-.73,-.067],[.962,-.329,-.07],[.51,-.109,-.081],[-.41,-.109,-.081],
      [-.83,.04,-.06],[-.94,.66,.013],[-.807,1.37,.065],[-.941,2.75,.024]],23,.126,
      t=>ease(t,.209,.48)*(1-ease(t,.576,.831)),t=>1.63*t,.023);
    s.stream('Increased LV filling','#f5b68e',[[2.33,1.37,0],[2.42,.51,0],[2.17,-.65,0],[1.69,-1.71,-.08]],
      12,.131,t=>ease(t,.849,.972),t=>2.19*t,.1);
    return s.pose;
  },
};
