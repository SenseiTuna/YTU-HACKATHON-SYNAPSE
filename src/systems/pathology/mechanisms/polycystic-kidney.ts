import type {Mechanism} from './types.ts';
import * as T from 'three';
import {type P, type Line, Tissue, cells, curve, E, bell, cos, sin, PI, tau} from './shared/g05.ts';

function build(root:T.Group){
  const organ=new Tissue(),system=new Tissue();
  const cysts=[
    [.56,1.69,.531],[1.26,.88,.49],[1.37,-.4,.516],[.15,-1.86,.577],
    [-.56,1.85,.47],[.58,.26,.37],[.73,-.94,.35],[-.77,-1.36,.34],
    [-.08,1.1,.29],[1.55,.28,.189],[.91,-1.58,.271],[-.62,.96,.27],
    [1.316,1.52,.144],[.742,-.224,.139],[.19,-.85,.21],[.053,2.22,.173],
  ];
  const map=(x:number,y:number,z:number,k:number):P=>{
    let dx=0,dy=0;
    for(const [a,b,r] of cysts){
      const g=bell(Math.hypot(x-a,y-b)/(r*1.35));
      dx+=(x-a)*g*.74;dy+=(y-b)*g*.74;
    }
    return [x+k*(dx+.092*x),y+k*(dy+.064*y),z];
  };
  const outline=(a:number,r:number,z:number,k:number):P=>map(
    1.75*r*cos(a)+.72*r*bell((a-PI)/.43)+.078*sin(3*a)*r,2.51*r*sin(a),z,k);
  organ.surface(110,42,0xac514b,(u,v,k)=>outline(tau*u,v,-.044+.017*sin(41*v+6*u),k),0xb36357,.103);
  organ.surface(110,20,0x9b4643,(u,v,k)=>outline(tau*u,cos(PI*v/2),-.044-1.23*sin(PI*v/2),k));
  organ.tube(0xe19874,(u,k)=>outline(u*tau,1,-.037,k),.044,112,9);
  for(let j=0;j<8;j++){
    const a=-2.19+.623*j,tip:P=[.67*cos(a),1.05*sin(a),.026];
    // Taper displacement towards the papilla so its tip stays in its cup.
    const fan:Line=(v,k)=>map((.67+.64*v)*cos(a),(1.05+.84*v)*sin(a),.002,k*E(v,0,.57));
    organ.surface(20,16,0xd68769,(u,v,k)=>{
      const p=fan(v,k),h=(u-.5)*(.13+.56*v);
      return [p[0]-sin(a)*h,p[1]+cos(a)*h,.033+.012*cos(40*u)];
    });
    for(let i=0;i<10;i++)organ.tube(i%2?0xefad85:0xb47154,(u,k)=>{
      const p=fan(u,k),h=(i-4.5)*(.012+.053*u);
      return [p[0]-sin(a)*h,p[1]+cos(a)*h,.044];
    },.009,18,5);
    system.tube(0xe5aa7e,curve(tip,[tip[0]*.46,tip[1]*.68,.094],[-.37,.03,.054]),u=>.104+.072*bell(u/.17),22,12);
  }
  system.tube(0xefba90,curve([-.19,.11,.09],[-.9,.015,.13],[-1.55,-.42,.1],[-1.78,-1.47,.05],[-1.89,-2.7,.02]),
    u=>.131+.27*bell((u-.109)/.151),68,18);
  system.mount(root,'Calyces, pelvis and left ureter');
  const swell=organ.mount(root,'Renal cortex and displaced medullary rays');
  const shell=cells(root,'Lining of the cysts',cysts.length,0xf3c7a7,25);
  const lumen=cells(root,'Fluid cavities within the parenchyma',cysts.length,0x657f88,28);
  const rim=cells(root,'Stretched cyst wall nuclei',cysts.length*19,0xad7767,8);
  return (t:number)=>{
    const k=E(t,.27,1);
    swell(k);
    cysts.forEach(([x,y,d],i)=>{
      const r=d*(.29*E(t,.055+.019*i,.27+.022*i)+.71*E(t,.29+.017*i,.69+.02*i));
      const a=x*(1+.092*k),b=y*(1+.064*k);
      shell(i,[a,b,.076],r,r*.955,r*.71);
      lumen(i,[a,b,.082+.161*r],.905*r,.857*r,.735*r);
      for(let j=0;j<19;j++){
        const h=j*tau/19;
        rim(19*i+j,[a+.94*r*cos(h),b+.91*r*sin(h),.078+.245*r],.045*r,.091*r,.029*r,h);
      }
    });
  };
}

export const mechanism:Mechanism={
  title:["Polikistik sol böbrek","Polycystic left kidney"],kind:'change',
  note:["Yalnız sol böbreğin kesiti gösteriliyor. Kist sayısı ve büyüme hızı örnektir. Böbrek boyutu tek başına işlevi göstermez.","Only the left kidney is shown. Cyst count and growth rate are illustrative. Organ size alone does not indicate function."],
  sources:[["NIDDK · Polycystic kidney disease","https://www.niddk.nih.gov/health-information/kidney-disease/polycystic-kidney-disease/what-is-pkd"]],
  eye:[0.16,0.092,1],center:[-0.13,-0.04,0],size:[5.08,6.06],
  steps:[
    {at:0,title:["Korteks ve piramitler","Cortex and pyramids"],
      text:["Dıştaki korteks piramitleri sarar. Papillalardan gelen idrar kalikslere ve pelvise boşalır.","The outer cortex surrounds the pyramids. Urine drains from the papillae into the calyces and pelvis."],
      point:[1.2239,0.3223,0.0445]},
    {at:0.25,title:["Küçük kistler","Small cysts"],
      text:["Bazı tübül bölümlerinden sıvı dolu küçük kesecikler gelişir.","Small fluid-filled sacs develop from segments of kidney tubules."],
      point:[0.558,1.689,0.216]},
    {at:0.5,title:["Sıvı birikimi","Fluid accumulation"],
      text:["Kist duvarını döşeyen hücreler çoğalıp sıvı salgıladıkça bazı boşluklar büyür.","As lining cells multiply and secrete fluid, some cyst cavities enlarge."],
      point:[1.2652,0.883,0.3525]},
    {at:0.75,title:["Komşu dokuya bası","Local compression"],
      text:["Farklı boyutlardaki kistler komşu böbrek dokusunu sıkıştırır ve yerinden iter.","Cysts of different sizes compress and displace adjacent tissue."],
      point:[1.269,-0.423,0.508]},
    {at:1,title:["Hacim artışı","Kidney enlargement"],
      text:["Kist yükü artınca böbrek büyüyebilir. İşlev gören doku zamanla azalabilir.","With a larger cyst burden, the kidney may enlarge and functioning tissue can decline over time."],
      point:[0.191,-1.8,0.566]},
  ],
  build,
};
