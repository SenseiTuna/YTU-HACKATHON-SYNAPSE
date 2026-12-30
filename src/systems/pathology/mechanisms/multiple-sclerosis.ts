import * as T from 'three';
import type { Mechanism } from './types.ts';
import { ease, Fibres, grain, grains, pigment, rand, step, v } from './shared/g03.ts';

const nodes=[-10,-6.3,-2.6,2.6,6.3,10];
const axis=(x:number,b:number)=>v(x,2.24*b+.32*Math.sin(.68*x+b)+.22*x,.39*Math.cos(.61*x)-.22*b);
const ring=(x:number,b:number,r:number,a:number)=>axis(x,b).add(v(-.18*r*Math.cos(a),r*Math.cos(a),r*Math.sin(a)));

// Each internode ends in a series of concentric paranodal loops. The
// demyelinated internode is exposed before either fibre is stimulated.
function sheaths(b:number){
  const positions:number[]=[],indices:number[]=[],colors:number[]=[];
  for(let n=0;n<nodes.length-1;n++){
    const exposed=b<0&&n===2;
    for(let layer=0;layer<4;layer++){
      const lo=nodes[n]+.14+.055*layer,hi=nodes[n+1]-.14-.055*layer;
      const start=positions.length/3,nx=exposed?12:36,na=44;
      const tint=new T.Color([0x8cbaa9,0xe3d4a6,0x9bc3b6,0xefe4c4][layer]);
      for(let i=0;i<=nx;i++){
        for(let j=0;j<=na;j++){
          const u=i/nx,a=2*Math.PI*j/na;
          const cuff=.68+.18*Math.sin(3*a)+.11*Math.cos(7*a)+.075*Math.sin(13*a)+.14*(3-layer);
          const x=lo+u*(exposed?cuff:hi-lo)+.042*Math.sin(a*4+n);
          const edge=Math.min(u,1-u);
          const radius=(.687+.131*layer)*(.86+.14*ease(0,.11,edge)+.024*Math.sin(3*a+x)+.012*Math.sin(18*a-2*x));
          const p=ring(x,b,radius,a),light=.78+.19*ease(.01,.15,edge)+.03*Math.cos(21*a-x*2);
          positions.push(...p.toArray());
          colors.push(tint.r*light,tint.g*light,tint.b*light);
          if(i<nx&&j<na){
            const k=start+i*(na+1)+j,l=k+na+1;
            indices.push(k,k+1,l,l,k+1,l+1);
          }
        }
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  return new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.38}));
}

export const mechanism:Mechanism={
  title:['Miyelin kaybı ve iletim bloğu','Demyelination and conduction block'],
  kind:'change',eye:[-.16,.22,1],center:[0,0,0],size:[23.5,13.2],
  note:['C4 düzeyindeki iki örnek lif büyütüldü. Alttaki lifte miyelin kaybı uyarıdan önce var. İletim bazen tamamen durmak yerine yavaşlar. Zaman ve oranlar temsilîdir.',
    'Two fibres at C4 are magnified. The lower fibre has already lost myelin before stimulation. Conduction can also slow without stopping. Timing and proportions are illustrative.'],
  sources:[['NINDS · Multiple sclerosis','https://www.ninds.nih.gov/health-information/disorders/multiple-sclerosis-ms'],
    ['PubMed · Conduction block in multiple sclerosis','https://pubmed.ncbi.nlm.nih.gov/6364291/'],
    ['Brain · MRI assessment of lesions in multiple sclerosis','https://pmc.ncbi.nlm.nih.gov/articles/PMC6598631/']],
  steps:[
    step(0,axis(.45,-1).toArray(),'Açıkta kalan akson','Exposed axon','Alt lifte iki Ranvier düğümü arasındaki miyelin büyük ölçüde kaybolmuş. Aksonun kendisi kesintisiz uzanıyor.','Most of the myelin between two nodes of Ranvier is missing on the lower fibre. The axon itself remains continuous.'),
    step(.25,axis(-6.3,1).toArray(),'Ortak uyarı','Simultaneous stimulus','Aynı anda uyarılan iki lifte de önce sağlam düğümler etkinleşir. Altın renk zarın elektriksel yanıtını gösterir.','After simultaneous stimulation, intact nodes activate in both fibres. Gold shows the electrical response of the membrane.'),
    step(.5,axis(-.45,-1).toArray(),'Yalıtım kaybı','Loss of insulation','Altta açıkta kalan zardan akım sızar. Sonraki düğüme ulaşan uyarı zayıflar.','Current leaks across the exposed membrane below. Less depolarising current reaches the next node.'),
    step(.75,axis(2.6,-1).toArray(),'Eşik aşılamıyor','Threshold is not reached','Alt lifin sonraki düğümünde yeni bir aksiyon potansiyeli oluşmaz. Üstte iletim sürer.','The next node on the lower fibre fails to fire. Conduction continues in the upper fibre.'),
    step(1,axis(10,1).toArray(),'Yalnız üst lif iletir','Only the upper fibre conducts','Üst lifin son düğümü etkinleşti. Bu örnekte alttaki sağlam akson boyunca sinyal ilerleyemedi.','The last node on the upper fibre fires. In this example the signal failed to propagate along the continuous lower axon.'),
  ],
  build(root){
    // An oligodendrocyte extends processes to more than one internode.
    const glia=new Fibres(),body=v(-4.7,-.65,-.77);
    const cells=grains(root,16,0xa385a5,14);
    grain(cells,0,body,1.19,1.02,.87);
    grain(cells,1,body.clone().add(v(-.09,.08,.41)),.65,.68,.56);
    cells.setColorAt(1,new T.Color(0x684968));
    for(let i=0;i<14;i++){
      const b=i%2?1:-1,x=[-8.5,-4.6,-3.5,4.1,5.1,-7.5,-5][i>>1];
      const tip=ring(x,b,1.04,b>0?2.65:.3);
      const mid=body.clone().lerp(tip,.54).add(v(.2*Math.sin(i),.4*Math.cos(i),-.55-rand(i)));
      glia.add([body,mid,tip],.22,.064);
      grain(cells,i+2,mid,.1,.13,.1);
    }
    glia.mesh(root,pigment(0xa88caa));
    const animate=[1,-1].map(b=>{
      root.add(sheaths(b));
      const core=new Fibres().add(Array.from({length:45},(_,j)=>axis(j*.5-11,b)),.59,.59,160,24);
      const axon=core.mesh(root,pigment(0xffffff));
      const longitudinal=new Fibres();
      for(let i=0;i<17;i++)longitudinal.add(Array.from({length:21},(_,j)=>ring(j*1.09-10.9,b,.584,i*.37+.14*Math.sin(j*.66))),.017,.022,72,5);
      longitudinal.mesh(root,pigment(0x944433));
      const pos=axon.geometry.attributes.position;
      const colors=new T.BufferAttribute(new Float32Array(pos.count*3),3);
      axon.geometry.setAttribute('color',colors);
      axon.material.vertexColors=true;
      const collars=grains(root,6*30,0xffffff,7);
      nodes.forEach((x,i)=>{
        for(let j=0;j<30;j++){
          const a=2*Math.PI*j/30;
          grain(collars,30*i+j,ring(x,b,.602,a),.13,.069,.073);
        }
      });
      const pulse=grains(root,1,0xffce59,24);
      pulse.material.emissive.setHex(0x8a4612);
      const base=new T.Color(0xb76648),hot=new T.Color(0xffdb6d),tmp=new T.Color();
      return (t:number)=>{
        const f=t<.25?4*t:t<.75?1+6*(t-.25):4+4*(t-.75);
        const i=Math.min(4,Math.floor(f));
        const x=nodes[i]+(nodes[i+1]-nodes[i])*ease(.08,.92,f-i);
        const power=ease(.01,.09,t)*(b>0?1:1-ease(-1.6,1.72,x));
        // Keep the voltage cue inside the sheath profile and short
        // of the cut end, especially at the final Ranvier node.
        const r=power*(.604+.269*Math.pow(Math.cos(Math.PI*f),4));
        const tangent=axis(x+.02,b).sub(axis(x-.02,b)).normalize();
        grain(pulse,0,axis(x,b),r,r*.69,r,tangent);
        pulse.instanceMatrix.needsUpdate=true;
        for(let j=0;j<pos.count;j++){
          tmp.copy(base).lerp(hot,power*(1-ease(.38,2.1,Math.abs(pos.getX(j)-x))));
          colors.setXYZ(j,tmp.r,tmp.g,tmp.b);
        }
        colors.needsUpdate=true;
        nodes.forEach((node,k)=>{
          const a=b<0&&k>2?0:power*(1-ease(.14,2.3,Math.abs(node-x)));
          tmp.copy(base).lerp(hot,a);
          for(let j=0;j<30;j++)collars.setColorAt(30*k+j,tmp);
        });
        collars.instanceColor!.needsUpdate=true;
      };
    });
    const leak=grains(root,48,0xf0ae4d);
    return t=>{
      for(const fn of animate)fn(t);
      const amount=ease(.39,.51,t)*(1-ease(.54,.73,t));
      for(let i=0;i<48;i++){
        const u=(t*6+rand(i))%1,a=i*2.396;
        grain(leak,i,ring(-.92+rand(i+64)*1.79,-1,.61+u*.96,a),amount*(1-u)*.136);
      }
      leak.instanceMatrix.needsUpdate=true;
    };
  },
};
