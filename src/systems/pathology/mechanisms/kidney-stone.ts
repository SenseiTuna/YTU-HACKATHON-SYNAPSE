import type {Mechanism} from './types.ts';
import * as T from 'three';
import {type Line, type P, L, fract, cells, Tissue, curve, stream, E, bell, rand, cos, sin, PI, tau, urine} from './shared/g05.ts';

function build(root:T.Group){
  const bed=new Tissue(),ducts=new Tissue();
  const path=curve([-1.87,1.83,.12],[-1.34,1.68,.12],[-.12,.84,.12],[.62,.42,.12],[.98,-.8,.12],[1.06,-1.77,.12],[1.43,-2.54,.12]);
  // Three cups share ONE continuous renal pelvis. Their adjoining lips
  // terminate at each crotch, never passing across the common lumen.
  const level=(i:number,k:number)=>[-.652,.009,.814,1.552][i]+k*[-.271,-.034,.061,.342][i];
  const border=(j:number,k:number):P=>[-.63,level(j,k),.12];
  const dorsal=(v:number,k:number)=>.12-(.354+.218*k)*sin(PI*v);
  function strip(lo:Line,hi:Line,from:number,to:number,joint:boolean){
    ducts.surface(76,30,0xa15a50,(u,v,k)=>{
      const a=lo(u,k),b=hi(u,k);
      const z=dorsal(L(from,to,v),k);
      const floor=.12-(.18+.126*k)*sin(PI*v);
      return [L(a[0],b[0],v),L(a[1],b[1],v),joint?L(z,.12-(.19+.196*k*(1-E(u,.22,.526)))*sin(PI*v),E(u,0,.52)):L(floor,z,E(u,.53,1))];
    });
    for(const rim of [lo,hi]){
      ducts.tube(0xc97d65,rim,.077,76,11);
      ducts.tube(0xf3b995,(u,k)=>{
        const [x,y,z]=rim(u,k);
        return [x,y,z+.066];
      },.026,76,8);
    }
  }
  const inner=[0,1].map(k=>curve(border(0,k),[-.144,-.243-.27*k,.12],[.59-.115*k,-.376-.121*k,.12],[.78,-.80,.12],[.866,-1.77,.12],[1.255,-2.61,.12]));
  const outer=[0,1].map(k=>curve(border(3,k),[.317+.231*k,1.354+.256*k,.12],[.981+.248*k,.657+.113*k,.12],[1.18,-.8,.12],[1.254,-1.77,.12],[1.605,-2.47,.12]));
  strip((u,k)=>inner[k](u,k),(u,k)=>outer[k](u,k),0,1,true);
  const flows:ReturnType<typeof stream>[]=[];
  for(let i=0;i<3;i++){
    const y=1.79-1.27*i,x=i===1?-2.18:-1.95;
    const a=2.5+.76*i;
    bed.oval(0xb66056,[x-.32,y,-.49],[.6,.64,.61],undefined,undefined,undefined,a,32);
    for(let j=0;j<10;j++){
      const h=(j-4.5)*.086;
      bed.tube(j%2?0xe39b80:0xc88169,u=>[x-.75+.85*u,y+h*(1-.77*u)+.04*sin(5*u),.005+.06*sin(PI*u)],.024,15,6);
    }
    const cup=(upper:number):Line=>(u,k)=>{
      const sign=upper?1:-1,j=2-i+upper;
      const h=y+sign*(.282+.101*bell(u/.17)+.119*k);
      return [L(x-.148,-.63,u),L(h,level(j,k),E(u,.12,1)),.12];
    };
    strip(cup(0),cup(1),(2-i)/3,(3-i)/3,false);
    if(i>0){
      const branch=curve([x,y,.122],[-1.28,y+.073,.122],[-.63,i===1?.406:-.296,.122],[-.126,i===1?.584:.054,.122],[.306,.44,.122]);
      flows.push(stream(root,'Calyceal inflow',branch,7,.062,urine));
    }
  }
  bed.oval(0xb15a4d,[-1.45,.54,-1.17],[1.52,2.14,.77]);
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
  const upstream=cells(root,'Upper urine flow',15,urine);
  const distal=stream(root,'Urine downstream',path,7,.073,urine);
  return (t:number)=>{
    const k=E(t,.727,1),block=E(t,.62,.75);
    widen(k);
    const f=1/6+E(t,.25,.5)/6+E(t,.5,.75)/3;
    const p=path(f,0);
    mineral.position.set(p[0],p[1],.19);
    mineral.rotation.z=-4*f;
    mineral.scale.setScalar(.026+.206*E(t,.025,.25));
    const phase=t*1.65-2.28*Math.max(0,t-.66)**2;
    for(let i=0;i<15;i++){
      const u=fract(i/15+phase),q=path(.605*u,0);
      const dist=Math.hypot(q[0]-p[0],q[1]-p[1]);
      const r=.072*E(Math.min(u,1-u),0,.052)*E(dist,mineral.scale.x+.044,mineral.scale.x+.121);
      upstream(i,q,r,1.24*r,r,.37*sin(9*u+i));
    }
    distal(t*2.78,0,1-block,.683,1);
    for(const flow of flows)flow(2*t-2.63*Math.max(0,t-.66)**2,0,1-.6*k);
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
      point:[-1.657,1.732,0.173]},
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
      point:[0.155,0.755,0.157]},
  ],
  build,
};
