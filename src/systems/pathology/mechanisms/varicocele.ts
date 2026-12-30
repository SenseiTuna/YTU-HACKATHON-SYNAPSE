import type {Mechanism} from './types.ts';
import * as T from 'three';
import {type P, type Line, Tissue, cells, curve, stream, E, L, bell, cos, sin, PI} from './shared/g05.ts';

function build(root:T.Group){
  const testis=new Tissue(),plexus=new Tissue();
  testis.oval(0xe1b48b,[.104,-1.51,-.28],[1.103,1.34,.829],undefined,undefined,undefined,-.188,52,.012);
  testis.oval(0xc58a69,[.906,-.56,-.215],[.523,.435,.593],undefined,undefined,undefined,-.36,29);
  testis.tube(0xbf8261,curve([1.08,-.54,-.16],[1.29,-1.32,-.26],[1.19,-2.16,-.213],[.725,-2.64,-.258]),
    u=>.167+.121*bell((u-.935)/.14),44,12);
  testis.tube(0xdbad83,curve([.725,-2.64,-.26],[1.596,-2.01,-.49],[1.727,-.51,-.411],[1.38,1.13,-.264],[1.19,2.892,-.27]),.094,56,11);
  // The surface vessels follow the same tilted, slightly lobulated surface
  // as the tunica. Lateral twigs share an origin with a descending branch.
  const surface=(a:number,r:number):P=>{
    const h=Math.asin(r);
    const w=1+.012*(sin(5*a+4*h)*sin(h)+.7*cos(7*h+3*a)*sin(h));
    const x=1.103*r*cos(a)*w,y=1.34*r*sin(a)*w;
    return [.104+x*cos(.188)+y*sin(.188),-1.51+y*cos(.188)-x*sin(.188),-.274+.829*cos(h)*w];
  };
  const trunk:Line=u=>surface(1.825+.218*sin(5*u)+(.906<1.72*u?PI:0),Math.abs(.906-1.72*u));
  testis.tube(0xb55249,trunk,u=>.024-.013*u,48,7);
  for(let i=0;i<13;i++){
    const t=.15+.058*i;
    const s=i%2?1:-1;
    testis.tube(i%2?0xac584c:0xb46555,u=>{
      const along=.906-1.72*t-.189*u-.038*sin(9*u+i)*sin(PI*u);
      const across=s*u*(.647+.203*cos(11*i));
      const rho=Math.hypot(along,across);
      return surface(1.825+.218*sin(5*t)+Math.atan2(across,along),Math.min(.952,rho));
    },u=>.016*(1-.91*u),24,6);
  }
  const artery=curve([.382,2.907,.024],[.393,1.724,.032],[.171,.815,.043],[.329,.103,.054],[.121,-.253,.016],trunk(0,0));
  testis.duct(artery,.047,.034,0xad3631,0xd86044);
  const supply=stream(root,'Testicular artery towards the testis',artery,14,.035,0xffac70);
  testis.mount(root,'Left testis, epididymis, vas deferens and artery');
  const main:Line=(u,k)=>[-.203+.072*sin(3*u)+.058*k*sin(4*u),1.18+1.714*u,.119];
  plexus.duct(main,(_u,k)=>.122+.065*k,.052,0x564e6c,0xa68ba0);
  const paths:Line[]=[];
  for(let i=0;i<6;i++){
    const path:Line=(u,k)=>{
      const v=i-2.5,base=main(0,k);
      const lateral=v*(.168+(.065+.225*k)*E(u,0,.29))*Math.pow(1-u,.574);
      const coil=(.068+.158*k)*sin(19*u+2.1*i)*sin(PI*u);
      return [base[0]*u+lateral+coil,-.591+.058*cos(i*2)*(1-u)+1.771*u+.102*k*cos(12*u+i)*sin(PI*u),
        L(-.136,.119,E(u,0,.18))+.089*sin(10*u+2*i)*sin(PI*u)+.041*(1-u)*v];
    };
    paths.push(path);
    plexus.tube(i%2?0x676486:0x805979,path,(u,k)=>.056+.081*k*(.89+.164*cos(17*u+i)),56,12);
  }
  const expand=plexus.mount(root,'Pampiniform plexus and testicular vein');
  const normal=stream(root,'Cranial drainage',main,7,.076,0x87b4c7);
  const back=stream(root,'Caudal reflux',main,8,.093,0xd18485);
  const front=cells(root,'Retrograde blood in the plexus',30,0xd09199,12);
  return (t:number)=>{
    const k=E(t,.504,1);expand(k);
    normal(1.67*t,k,1-E(t,.09,.394));
    back(1.13-1.73*t,k,E(t,.362,.576),1-E(t,.346,.619),1);
    supply(t*2.73);
    for(let i=0;i<30;i++){
      const v=E(t,.513,.989)-.143*(i%5),p=paths[Math.floor(i/5)](1-Math.max(0,v)*.89,k);
      p[2]+=.058+.069*k;
      front(i,p,.058*E(v,0,.045));
    }
  };
}

export const mechanism:Mechanism={
  title:["Sol varikoselde venöz reflü","Venous reflux in a left varicocele"],kind:'function',
  note:["Duruşla belirginleşebilen tek bir örnektir. Damar çapı ve akış ölçüm değildir. Varikosel her zaman ağrı veya üreme sorunu yaratmaz.","One example of reflux that can become more apparent on standing. Diameter and flow are illustrative. Varicoceles do not always cause pain or fertility problems."],
  sources:[["Guy’s and St Thomas’ NHS · Varicocele","https://www.guysandstthomas.nhs.uk/health-information/varicocele-embolisation"],["Johns Hopkins Medicine · Varicocele","https://www.hopkinsmedicine.org/health/conditions-and-diseases/varicocele"]],
  eye:[0.13,0.09,1],center:[0,0.02,0],size:[4.83,6.1],
  steps:[
    {at:0,title:["Venöz dönüş","Venous return"],
      text:["Sol testisin üzerindeki pampiniform pleksus kanı testis venine boşaltır.","The pampiniform plexus above the left testis drains into the testicular vein."],
      point:[-0.1729,1.1449,0.1747]},
    {at:0.25,title:["Dönüş yavaşlar","Slower drainage"],
      text:["Ayakta artan hidrostatik yük altında bu örnekte yukarı yönlü venöz dönüş azalır.","In this example upward venous drainage declines under the greater hydrostatic load of standing."],
      point:[-0.2482,2.257,0.0751]},
    {at:0.5,title:["Geri akım başlar","Reflux begins"],
      text:["Geri akım yeterince önlenemezse kan sol testis veninden aşağı doğru döner.","If backflow is not adequately prevented, blood moves down the left testicular vein."],
      point:[-0.1363,1.8696,0.1295]},
    {at:0.75,title:["Pleksus dolar","Plexus fills"],
      text:["Geri dönen kan testisin üstündeki venlere ulaşır. Venler genişlemeye başlar.","Reflux reaches the veins above the testis. These veins begin to dilate."],
      point:[0.3757,0.5957,0.1548]},
    {at:1,title:["Genişlemiş venler","Dilated veins"],
      text:["Kıvrımlı venler belirginleşir. Komşu testis arterindeki kan testise doğru akmaya devam eder.","Tortuous veins become prominent. Blood in the adjacent testicular artery continues to flow towards the testis."],
      point:[-0.745,0.1779,0.1837]},
  ],
  build,
};
