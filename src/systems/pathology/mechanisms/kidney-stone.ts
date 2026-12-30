import type {Mechanism} from './types.ts';
import * as T from 'three';
import {Tissue, curve, stream, E, bell, rand, cos, sin, PI, tau, urine} from './shared/g05.ts';

function build(root:T.Group){
  const bed=new Tissue(),ducts=new Tissue();
  const path=curve([-1.87,1.83,.12],[-1.34,1.68,.12],[-.12,.84,.12],[.62,.42,.12],[.98,-.8,.12],[1.06,-1.77,.12],[1.43,-2.54,.12]);
  const radius=(u:number,k:number)=>.193+.18*bell(u/.115)+.34*bell((u-.37)/.15)+
    .136*(1-E(u,.49,.66))+k*(1-E(u,.55,.665))*(.18+.18*bell((u-.38)/.21));
  ducts.duct(path,radius,.132,0xd18773);
  const flows:ReturnType<typeof stream>[]=[];
  for(let i=0;i<3;i++){
    const y=1.79-1.27*i,x=i===1?-2.18:-1.95;
    const a=2.5+.76*i;
    bed.oval(0xb66056,[x-.32,y,-.49],[.6,.64,.61],undefined,undefined,undefined,a,32);
    for(let j=0;j<10;j++){
      const h=(j-4.5)*.086;
      bed.tube(j%2?0xe39b80:0xc88169,u=>[x-.75+.85*u,y+h*(1-.77*u)+.04*sin(5*u),.005+.06*sin(PI*u)],.024,15,6);
    }
    if(i>0){
      const branch=curve([x,y,.085],[-1.28,y+.13,.085],[-.64,.76-.48*i,.085],[-.09,.83,.085]);
      ducts.duct(branch,(u,k)=>.194+.17*bell(u/.16)+k*.145,.106,0xd78975,0xf2ba98,39);
      flows.push(stream(root,'Calyceal inflow',branch,7,.066,urine));
    }
  }
  bed.oval(0xb15a4d,[-1.45,.54,-.87],[1.52,2.14,.77]);
  bed.mount(root,'Papillae and medullary collecting ducts');
  const widen=ducts.mount(root,'Calyces, renal pelvis and proximal ureter');
  const mineral=new T.Group();
  const rock=new T.IcosahedronGeometry(1,1);
  const field=new T.InstancedMesh(rock,new T.MeshStandardMaterial({color:0xcca05f,flatShading:true}),62);
  field.name='Crystalline calculus';
  const piece=new T.Object3D();
  for(let j=0;j<62;j++){
    const a=tau*rand(j),h=2*rand(220+j)-1,r=Math.sqrt(1-h*h);
    piece.position.set(r*cos(a)*.73,h*.75,r*sin(a)*.71);
    piece.scale.setScalar(j?.24+.18*rand(411+j):.82);
    if(!j)piece.position.setScalar(0);
    piece.rotation.set(a,h,11*j);piece.updateMatrix();
    field.setMatrixAt(j,piece.matrix);
    field.setColorAt(j,new T.Color().setHSL(.085+.023*rand(j),.47,.53+.34*rand(112+j)));
  }
  mineral.add(field);root.add(mineral);
  const upstream=stream(root,'Upper urine flow',path,15,.072,urine);
  const distal=stream(root,'Urine downstream',path,7,.073,urine);
  return (t:number)=>{
    const k=E(t,.727,1),block=E(t,.62,.75);
    widen(k);
    const f=1/6+E(t,.25,.5)/6+E(t,.5,.75)/3;
    const p=path(f,0);
    mineral.position.set(p[0],p[1],.19);
    mineral.rotation.z=-4*f;
    mineral.scale.setScalar(.026+.206*E(t,.025,.25));
    upstream(t*1.65-.5*k,0,1-.61*k,0,.635);
    distal(t*2.78,0,1-block,.683,1);
    for(const flow of flows)flow(2*t-.52*k,0,1-.6*k);
  };
}

export const mechanism:Mechanism={
  title:["Sağ üreterde taş","Stone in the right ureter"],kind:'change',
  note:["Üst idrar yolu kesitinde tek bir tıkanma örneği gösteriliyor. Her taş tıkanmaya yol açmaz. Akış izleri ve süre temsilîdir.","This section shows one upper tract obstruction. Not every stone obstructs urine flow. Tracers and timing are illustrative."],
  sources:[["Cleveland Clinic · Hydronephrosis","https://my.clevelandclinic.org/health/diseases/15417-hydronephrosis"],["NIDDK · Kidney stones","https://www.niddk.nih.gov/health-information/urologic-diseases/kidney-stones/definition-facts"]],
  eye:[0.11,0.08,1],center:[-0.35,0,0],size:[5.55,5.62],
  steps:[
    {at:0,title:["Kalikslerde idrar","Urine in the calyces"],
      text:["Sağ böbreğin papillalarından gelen idrar kalikslerden böbrek pelvisine akar.","Urine from the right renal papillae drains through the calyces into the renal pelvis."],
      point:[-1.6588,1.7308,0.1596]},
    {at:0.25,title:["Taşın büyümesi","Stone growth"],
      text:["Üst kaliksteki küçük kristaller bir araya gelerek taş oluşturabilir.","Small crystals in an upper calyx can aggregate into a stone."],
      point:[-1.32,1.7111,0.4008]},
    {at:0.5,title:["Pelvise geçiş","Entering the pelvis"],
      text:["Yerinden ayrılan taş, idrarla birlikte böbrek pelvisine ilerler.","The stone breaks free and moves with urine into the renal pelvis."],
      point:[-0.055,0.861,0.4134]},
    {at:0.75,title:["Üreterde takılma","Impaction"],
      text:["Taş daralan üst üreterde takılır. Taşın aşağısına idrar geçişi kesilir.","The stone lodges in the narrowing upper ureter and blocks downstream flow."],
      point:[0.9857,-0.7959,0.3717]},
    {at:1,title:["Geri basınç","Back pressure"],
      text:["Taşın üzerinde idrar birikir. Üreterin üst bölümü, pelvis ve kaliksler genişler.","Urine builds up above the stone. The proximal ureter, pelvis and calyces dilate."],
      point:[0.1571,0.7562,0.1721]},
  ],
  build,
};
