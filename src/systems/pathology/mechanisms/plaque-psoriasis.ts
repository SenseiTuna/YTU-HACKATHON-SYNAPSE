import type { Mechanism } from './types.ts';
import * as T from 'three';
import { cable, cloud, cos, lerp, mesh, noise, PI, ramp, sheet, sin, TAU } from './shared/g06.ts';

type Phase={inflammation:number,growth:number,horn:number,scale:number};
type Pose=(s:Phase)=>void;

const half=3.32,depth=3.82,pitch=.756;
const front=(x:number)=>1.06-.011*x*x+.018*sin(3.1*x);
const width=(v:number)=>half*(1-.054*v-.057*v**5+.009*sin(5*v));
const bottom=(x:number,z:number)=>-1.54+.037*cos(4*x-z)+.026*sin(7*z+x);
const edge=(x:number,z:number)=>Math.hypot((x+.06*sin(3*z))/2.53,(z+.095)/2.27)
  +.038*sin(5*x+2.5*z)+.029*cos(7*z-2*x)+.014*sin(15*z-7*x)+.01*sin(25*x+14*z);

// Aperiodic furrows between small skin islands. This relief is sampled
// once in material space, so it follows the plaque without sliding.
function microrelief(x:number,z:number){
  const a=2.65*x+.41*z+.16*sin(3*z+1.27*x)+.072*cos(9*x-5*z);
  const b=3.86*z-.87*x+.25*cos(4*x-2*z)+.039*sin(17*x+6*z);
  let nearest=10,second=10;
  for(let i=Math.floor(a)-1;i<=Math.floor(a)+1;i++)for(let j=Math.floor(b)-1;j<=Math.floor(b)+1;j++){
    const k=i*127+j*41;
    const u=a-i-.09-.82*noise(k+9),v=b-j-.07-.86*noise(k+235);
    const d=u*u+v*v;
    if(d<nearest){second=nearest;nearest=d}else if(d<second)second=d;
  }
  const crease=1-ramp(Math.sqrt(second)-Math.sqrt(nearest),.01,.246);
  const pore=1-ramp(nearest,.001,.025);
  return .004-.012*crease-.009*pore+.0047*(noise(135.7*x+26.3*z)-.5);
}

// One field drives both the elbow surface and the cut through it. The
// suprapapillary plate thins as the intervening rete ridges lengthen.
// Store the growth terms at rest so seeking never accumulates deformation.
function column(x:number,z:number,surface=true){
  const d=edge(x,z),extent=1-ramp(d,.87,1.016);
  const wiggle=front(x)-z;
  const a=.5-.5*cos(TAU*x/pitch+.51*sin(wiggle*3.2));
  const crest=.385-.009*x*x+.023*sin(4*x-1.4*z)+.012*cos(10*z+3*x);
  const grain=surface?microrelief(x,z):0;
  const basal=crest-.376-.15*a;
  const rete=extent*(.455-.888*(.32*a+.68*ramp(a,.11,.89)));
  const rise=extent*(.294+.02*cos(7*x+z));
  const cap=.111+grain;
  const thick=extent*(.257+.025*sin(13*x+z)+.021*cos(11*z-x)+grain);
  return {x,z,d,extent,crest,basal,rete,rise,cap,thick};
}
type Column=ReturnType<typeof column>;
const floorAt=(q:Column,s:Phase)=>q.basal+q.rete*s.growth;
const topAt=(q:Column,s:Phase)=>q.crest+q.rise*s.growth;
const cornified=(q:Column,s:Phase)=>q.cap+q.thick*s.horn;

// A closed specimen with a continuous perimeter. The front, sides, back,
// and roof use the same boundary samples, even at the advancing plaque edge.
function skin(root:T.Group):Pose {
  const nx=184,nz=88,n=2*(nx+nz);
  function grid(i:number,j:number){
    const v=j/nz,x=width(v)*(i*2/nx-1);
    return column(x,front(x)-depth*v);
  }
  const border=Array.from({length:n},(_,k)=>k<nx?grid(k,0):k<nx+nz?grid(nx,k-nx)
    :k<2*nx+nz?grid(2*nx+nz-k,nz):grid(0,n-k));
  const actions:Pose[]=[];
  const hue=new T.Color(),tone=new T.Color(),cream=new T.Color(0xffdfb2);
  const red=new T.Color(0xb7373b),silver=new T.Color(0xebd8cf),pink=new T.Color(0xbb6d69);
  function panel(name:string,roof:boolean){
    const rows=roof?nz:32,stride=roof?nx+1:n,total=stride*(rows+1);
    const resting=new Float32Array(total),growth=resting.slice(),horn=resting.slice();
    const pigment=new Float32Array(total*3),flare=pigment.slice(),pale=pigment.slice();
    const face=sheet(root,0xffffff,roof?nx:n,rows,(u,v,_t,p)=>{
      const i=Math.round(u*(roof?nx:n)),j=Math.round(v*rows),k=j*stride+i;
      const q=roof?grid(i,j):border[i];
      const {x,z,basal,rete,crest,rise,cap,thick,extent,d}=q;
      const ripple=roof?55*(cap-.111)+.36*sin(3*x+sin(4*z))+noise(i+347*j)-.5:
        sin(18*x+12*z)+cos(31*x-7*z)+.8*sin(34*z+51*x);
      let y=crest+cap,dy=rise,dh=thick;
      if(roof){
        hue.setHex(0xcf9371).multiplyScalar(1+.064*ripple);
        const heat=.905+.05*sin(6*x+1.7*z+sin(5*z))+.037*cos(13*z-7*x);
        tone.copy(hue).lerp(red,(1-ramp(d,.917,1.055))*heat);
      }else if(j<=17){
        const f=j/17;
        y=lerp(bottom(x,z),basal,f);dy=rete*f;dh=0;
        const fibre=sin(35*y+5*x+4*sin(3*x+z))+cos(62*y-2*x+2*sin(7*x-2*z));
        hue.setHex(0xc78070).lerp(cream,.09*f+.049*fibre);
        if(j===17)hue.setHex(0x874956);
        tone.copy(hue).lerp(red,.33*extent*f);
      }else if(j<=26){
        const f=(j-17)/9;
        y=lerp(basal,crest,f);dy=lerp(rete,rise,f);dh=0;
        hue.setHex(j===26?0x9b6063:0xc68077).lerp(cream,.29*f);
        tone.copy(hue).lerp(pink,.57*extent);
      }else{
        const f=(j-26)/6;
        y=crest+cap*f;dh=thick*f;
        hue.setHex(0xeab78d).multiplyScalar(1+.056*cos(f*19));
        tone.copy(hue).lerp(red,.32*extent);
      }
      p.set(x,y,z);resting[k]=y;growth[k]=dy;horn[k]=dh;
      const texture=roof?1+.039*ripple:1+.021*ripple+.021*sin(64*y+8*x-11*z);
      hue.multiplyScalar(texture);tone.multiplyScalar(texture);
      // Signed differences preserve the reduction in blue and green.
      hue.toArray(pigment,3*k);tone.toArray(flare,3*k);
      for(let l=3*k;l<3*k+3;l++)flare[l]-=pigment[l];
      if(roof||j>26){
        const tint=roof?(1-ramp(d,.38,.83))*(.16+.038*ripple):extent*(.58+.17*cos(3*j+x));
        silver.toArray(pale,3*k);
        for(let l=3*k;l<3*k+3;l++)pale[l]=(pale[l]*texture-pigment[l]-flare[l])*tint;
      }
    },1,!roof).obj;
    face.name=name;face.material.roughness=.79;face.material.vertexColors=true;
    const pos=face.geometry.attributes.position as T.BufferAttribute;
    const color=new T.BufferAttribute(new Float32Array(pigment.length),3);
    face.geometry.setAttribute('color',color);
    let lastGrowth=-1,lastHorn=-1;
    actions.push(s=>{
      const glow=roof ? .51*s.inflammation+.49*s.growth : s.inflammation;
      if(lastGrowth!==s.growth||lastHorn!==s.horn){
        for(let k=0;k<total;k++)pos.setY(k,resting[k]+growth[k]*s.growth+horn[k]*s.horn);
        lastGrowth=s.growth;lastHorn=s.horn;pos.needsUpdate=true;
        if(roof)face.geometry.computeVertexNormals();
      }
      for(let k=0;k<pigment.length;k++)color.array[k]=pigment[k]+glow*flare[k]+(roof?s.scale:s.horn)*pale[k];
      color.needsUpdate=true;
    });
  }
  panel('Extensor skin surface',true);panel('Dermis and epidermis',false);
  const base=sheet(root,0xad6d5d,n,6,(u,v,_t,p)=>{
    const b=border[Math.round(u*n)],x=b.x*v,z=lerp(-.86,b.z,v);
    p.set(x,bottom(x,z),z);
  },1,true);
  base.obj.name='Deep dermis';
  return s=>{for(const update of actions)update(s)};
}

// Low relief on the section plane. The back of each cell is embedded
// in its tissue, so the same small dome can serve many cut cells.
function relief(){
  const xyz=[0,0,1],faces:number[]=[];
  const sides=8;
  for(let j=0;j<2;j++)for(let k=0;k<sides;k++){
    const a=TAU*k/sides,r=j?1:.78;
    xyz.push(r*cos(a),r*sin(a),j?-.37:.63);
    const b=1+j*sides+k,c=1+j*sides+(k+1)%sides;
    if(j===0)faces.push(0,b,c);
    else faces.push(b-sides,b,c,c,c-sides,b-sides);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(faces);g.computeVertexNormals();
  return g;
}

// A looping capillary rises within each papilla from the superficial
// vascular plexus. No vessel is allowed through the basal contour.
function dermis(root:T.Group):Pose {
  const feed=(x:number)=>-1.105+.047*sin(4.3*x)+.023*cos(9*x);
  const drain=(x:number)=>-1.356+.046*sin(4.3*x+.32)+.023*cos(7*x);
  const depthAt=(x:number,side:number)=>front(x)+.008+.05*side;
  let active:Phase={inflammation:0,growth:0,horn:0,scale:0};
  let lastGrowth=-1,lastResponse=-1;
  const tubes:((t:number)=>void)[]=[];
  for(const side of [0,1]){
    const trunk=cable(root,side?0x83374d:0xab393b,(u,_t,p)=>{
      const x=(u-.5)*6.58;
      p.set(x,side?drain(x):feed(x),depthAt(x,side)-.13*ramp(Math.abs(x),3.13,3.29));
    },u=>.038+.009*side+.005*sin(17*u)+.011*active.inflammation*(1-ramp(Math.abs(u-.5),.13,.39)),
    94,9,1,undefined,[0,1,0]);
    trunk.obj.name=side?'Superficial venous plexus':'Superficial arterioles';
    tubes.push(trunk.update);
  }
  for(let j=-4;j<=4;j++){
    const centre=j*pitch,mask=column(centre,front(centre)).extent;
    const peak=column(centre,front(centre));
    const loop=cable(root,0xffffff,(u,_t,p)=>{
      const left=u<.5,w=left?-1:1,v=1-Math.abs(2*u-1),r=Math.min(v/.81,1);
      const event=mask*active.inflammation;
      const curl=.023*sin(9*r+2*j)+.039*event*sin(16*r+j);
      const x=centre+w*((.186+.018*cos(4*j))*(1-r)+.085*r*cos(PI*.5*Math.max(0,v-.81)/.19))
        +curl*r*(1-r)*3.4;
      const start=left?feed(x):drain(x),bend=Math.max(0,v-.81)/.19;
      const height=floorAt(peak,active)-.218+.085*sin(PI*.5*bend);
      const q=column(x,front(x),false);
      const y=Math.min(lerp(start,height,r),floorAt(q,active)-.083);
      // The return limb passes in front of the arteriole in section.
      const bridge=ramp(u,.79,.87)*(1-ramp(u,.95,.995));
      const z=depthAt(x,ramp(u,.335,.665))+.022*sin(u*TAU*3+j)*sin(PI*u)+.055*bridge;
      p.set(x,y,z);
    },u=>.018+.003*cos(7*u+j)+.017*mask*active.inflammation,48,8);
    loop.obj.name='Papillary capillary '+j;
    const colors=new Float32Array(loop.obj.geometry.attributes.position.count*3);
    const red=new T.Color(0xbc3531),purple=new T.Color(0x872e47),mixed=new T.Color();
    for(let i=0;i<colors.length/3;i++)mixed.copy(red).lerp(purple,ramp(i/(8*49),.34,.95)).toArray(colors,3*i);
    loop.obj.geometry.setAttribute('color',new T.BufferAttribute(colors,3));loop.obj.material.vertexColors=true;
    tubes.push(loop.update);
  }
  // Oblique collagen bundles in the reticular dermis give the
  // cut a fibrous grain. Their positions stay deep to the longest rete.
  const fibres=cloud(root,230,0xffffff,7,relief());
  fibres.inst.name='Reticular collagen';
  for(let i=0;i<230;i++){
    const x=(noise(i+140)-.5)*6.19;
    const q=column(x,front(x));
    const h=Math.min(q.basal,q.basal+q.rete,-.625);
    const y=lerp(-1.42,h-.092,noise(i+58));
    fibres.put(i,x,y,front(x)-.008,.041+.15*noise(i+13),.006+.009*noise(i),.018,.38*sin(11*y+x)+.22*cos(i));
    fibres.shade(i,[0xd59b81,0xdfab91,0xa65f59,0xcd8267][i%4]);
  }
  fibres.end();

  const sites=Array.from({length:44},(_,i)=>{
    // Two spaces remain open throughout elongation: inside a loop
    // and below the neighbouring rete tip. Stagger the cells in both.
    const inside=i<20,band=inside?i%5-2:(i-20)%6-2.5;
    const row=Math.floor((i-(inside?0:20))/(inside?5:6));
    const jitter=noise(i+42)-.5;
    const x=band*pitch+(inside ? .025*jitter : .041*jitter+(row%2?1:-1)*.066);
    const y=inside?-.897+.184*row+.079*jitter:-.909+.143*Math.floor(row/2)+.072*jitter;
    return {x,y,size:.041+.014*noise(63+i),onset:noise(i+2)*.54};
  }).filter((_,i)=>i===12||noise(i+931)>.25);
  const cells=cloud(root,sites.length,0xe7afbc,10),nuclei=cloud(root,sites.length,0x6b395c,10);
  cells.inst.name='Perivascular lymphocytes';nuclei.inst.name='Lymphocyte nuclei';
  return s=>{
    if(s.growth===lastGrowth&&s.inflammation===lastResponse)return;
    active=s;lastGrowth=s.growth;
    for(const update of tubes)update(s.inflammation);
    if(s.inflammation===lastResponse)return;
    lastResponse=s.inflammation;
    for(let i=0;i<sites.length;i++){
      const {x,y,size,onset}=sites[i];
      const a=ramp(s.inflammation,onset,onset+.46),r=size*(i%11===0 ? .72+.28*a : a);
      const yy=lerp(feed(x)+.129,y,a),z=front(x)+.016;
      cells.put(i,x,yy,z,r,r*.95,r*.69);
      nuclei.put(i,x+.084*r,yy,z+.51*r,r*.667,r*.728,r*.32,.6*sin(i));
    }
    cells.end();nuclei.end();
  };
}

// Sectioned keratinocytes are stratified from the granular layer down
// to the moving basal boundary. Growing columns add cells at the base.
// The thin suprapapillary plate never inherits the neighbouring row count.
function epidermis(root:T.Group):Pose {
  const n=59,rows=12;
  const cut=relief();
  const cells=cloud(root,n*rows,0xffffff,7,cut),nuclei=cloud(root,n*rows,0x733d53,7,cut);
  cells.inst.name='Epidermal keratinocytes';nuclei.inst.name='Keratinocyte nuclei';
  const corn=cloud(root,5*41,0xffffff,8,cut),retained=cloud(root,5*41,0x683d52,8,cut);
  corn.inst.name='Flattened corneocytes';retained.inst.name='Retained nuclei';
  const positions=Array.from({length:n*rows},(_,i)=>{
    const j=Math.floor(i/n),x=(i%n-29)*.1105+.021*sin(j*2.24)+.009*sin(47*i);
    cells.shade(i,[0xcf8b80,0xd69283,0xe5a394,0xd99787,0xe1a097][i%5]);
    const q=column(x,front(x)),L=column(x-.054,front(x-.054)),R=column(x+.054,front(x+.054));
    return {q,L,R,j,w:.05+.011*noise(i+65),shift:.015*sin(x*19)+.006*cos(i*23)};
  });
  const flakes=Array.from({length:205},(_,i)=>{
    const j=Math.floor(i/41),x=(i%41-20)*.157+.028*sin(j*7.9)+.012*cos(i);
    corn.shade(i,[0xefd0a8,0xe4b58d,0xeac59d,0xecc9ac][i%4]);
    return {q:column(x,front(x)),j,retain:noise(i+24)>.28};
  });
  let lastGrowth=-1,lastHorn=-1;
  return s=>{
    if(s.growth===lastGrowth&&s.horn===lastHorn)return;
    lastGrowth=s.growth;lastHorn=s.horn;
    for(let i=0;i<positions.length;i++){
      const {q,L,R,j,w,shift}=positions[i];
      const floor=floorAt(q,s),a=topAt(q,s);
      const b=floor+.61*Math.max(0,floorAt(L,s)-floor,floorAt(R,s)-floor)+.009;
      const increment=.103-.013*q.extent*s.growth;
      const high=Math.min(a,a-j*increment+shift);
      const low=Math.max(b,a-(j+1)*increment+shift);
      const height=Math.max(0,high-low);
      const fill=ramp(height,.014,.074);
      const y=height>0?(high+low)*.5:b+.008;
      const slope=(floorAt(R,s)-floorAt(L,s))/.108;
      const angle=Math.atan(slope)*.53*(1-ramp(y-b,0,.18))+.045*cos(i);
      const rx=w*fill,ry=.51*height;
      cells.put(i,q.x,y,q.z+.002,rx,ry,.026*fill,angle);
      nuclei.put(i,q.x+.009*cos(i),y,q.z+.025*fill,.021*fill,.47*ry,.011*fill,angle+.21*sin(i));
    }
    for(let i=0;i<flakes.length;i++){
      const {q,j,retain}=flakes[i],thick=cornified(q,s);
      const y=topAt(q,s)+thick*(.1+.2*j);
      const keep=retain?q.extent*s.horn:0;
      const tilt=.063*sin(8*q.x+j*.4);
      corn.put(i,q.x,y,q.z,.1,.108*thick,.022,tilt);
      retained.put(i,q.x,y,q.z+.022*keep,.038*keep,.015*keep,.01*keep,tilt);
    }
    cells.end();nuclei.end();corn.end();retained.end();
  };
}

// Overlapping, irregular keratin lamellae. One edge of each flake stays
// seated in the same surface field as the skin. The opposite edge curls.
// All scales share one indexed buffer and a stable, seeded distribution.
function scales(root:T.Group):Pose {
  const xyz:number[]=[],rgb:number[]=[],faces:number[]=[],lift:number[]=[],onset:number[]=[];
  const hue=new T.Color(),ivory=new T.Color(0xfffaf0),shadow=new T.Color(0xa49b91);
  const count=13;
  for(let i=0;i<535;i++){
    const cx=4.54*(noise(i+20)-.5),cz=-2.09+2.967*noise(837+i);
    const d=edge(cx,cz);
    if(d>.87-.1*noise(200+i))continue;
    const a=TAU*noise(i+2000),ax=cos(a),az=sin(a);
    const size=.071+.171*noise(15*i+8)**2;
    const curl=.039+.111*noise(i+755),width=.47+.43*noise(432+i);
    const start=.03+.29*noise(i+267)+.39*d;
    const id=xyz.length/3;
    function add(dx:number,dz:number,under:boolean){
      const x=cx+ax*dx-az*dz,z=Math.min(front(x)-.019,cz+az*dx+ax*dz);
      const q=column(x,z);
      // The scalloped rim can extend past either end of the nominal
      // radius. Clamp the curl coordinate before the fractional power.
      const e=T.MathUtils.clamp((dx/size+1)*.5,0,1);
      const height=-.023+curl*e**1.56+.015*sin(11*dz)*e+.008*cos(42*dx+19*dz)+.021*e;
      xyz.push(x,q.crest+q.cap+q.rise+q.thick,z);
      lift.push(height-(under ? .018 : 0));
      onset.push(start);
      hue.copy(shadow).lerp(ivory,under ? .12 : .33+.41*noise(i+39)+.22*e);
      hue.multiplyScalar(1+.034*cos(38*dz+8*dx)).toArray(rgb,rgb.length);
    }
    add(0,0,false);
    for(let j=1;j<=4;j++)for(let k=0;k<count;k++){
      const u=TAU*k/count;
      const r=Math.min(j/3,1)*size*(.78+.24*noise(k+39*i)+.075*sin(4*u+19*i));
      add(r*cos(u),r*width*sin(u),j===4);
      const a=id+1+(j-1)*count+k,b=id+1+(j-1)*count+(k+1)%count;
      if(j===1)faces.push(id,b,a);
      else faces.push(a-count,b-count,b,a-count,b,a);
    }
  }
  const g=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',pos);g.setIndex(faces);g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const flakes=mesh(root,g,0xffffff);
  flakes.name='Adherent silvery scale';flakes.material.vertexColors=true;flakes.material.roughness=.46;
  flakes.frustumCulled=false;
  // Cache normals for the curled lamellae. Each is tiny and has the
  // same local curvature after emerging from the cornified layer.
  for(let i=0;i<pos.count;i++)pos.setY(i,xyz[i*3+1]+lift[i]);
  g.computeVertexNormals();
  return s=>{
    flakes.visible=s.scale>0;
    if(!flakes.visible){pos.array.set(xyz);pos.needsUpdate=true;return}
    const delta=(1-s.horn)*.33;
    for(let i=0;i<pos.count;i++){
      const k=ramp(s.scale,onset[i],onset[i]+.29);
      pos.setY(i,xyz[i*3+1]+lerp(-.086,lift[i],k)-delta);
    }
    pos.needsUpdate=true;
  };
}

export const mechanism:Mechanism={
  kind:'change',
  title:['Dirsekte plak tipi sedef','Plaque psoriasis of the elbow'],
  note:[
    'Sağ dirseğin arka yüzünden örnek bir kesit. Yüzey ve mikroskobik yapılar birlikte görülsün diye ölçekler değiştirildi. Birbiriyle örtüşen süreçler gösteriliyor. Bunlar klinik evreler değildir.',
    'An example from the back of the right elbow. Scales differ to show the surface and microscopic structures together. These overlapping processes are not clinical stages.',
  ],
  sources:[
    ['DermNet · Chronic plaque psoriasis','https://dermnetnz.org/topics/chronic-plaque-psoriasis'],
    ['Psoriasis: Overview and Diagnosis','https://pmc.ncbi.nlm.nih.gov/articles/PMC7122924/'],
    ['Psoriasis Pathogenesis and the Development of Novel, Targeted Immune Therapies','https://pmc.ncbi.nlm.nih.gov/articles/PMC5600287/'],
  ],
  eye:[.24,.55,1],center:[0,-.155,-.76],size:[7.46,4.71],
  steps:[
    {at:0,point:[-0.7083,-0.1169,1.1012],title:['Deri kesiti','Skin in section'],
      text:['Epidermis, alttaki dermisin papillalarını örter. Papillaların içindeki kılcal damarlar epidermise girmez.',
        'The epidermis covers the dermal papillae. Loops of small blood vessels stay within the papillae and do not enter the epidermis.']},
    {at:.25,point:[0.0117,-0.499,1.113],title:['Bağışıklık yanıtı','Immune activation'],
      text:['Deride T hücreleri etkinleşir. IL-17 gibi sinyaller iltihabı sürdürür. Yüzeyel kılcal damarlar genişleyip kıvrımlı hâle gelir.',
        'T cells become active in the skin. Signals such as IL-17 sustain inflammation. Superficial capillaries widen and become more tortuous.']},
    {at:.5,point:[-0.3386,-0.2117,1.0777],title:['Epidermis kalınlaşır','Epidermal thickening'],
      text:['Keratinositler hızla çoğalır. Rete çıkıntıları dermise doğru derinleşir. Papillaların üzerindeki epidermis görece ince kalır.',
        'Keratinocytes multiply rapidly. Epidermal rete ridges grow deeper into the dermis. The epidermis over the papillae stays relatively thin.']},
    {at:.75,point:[0.3175,0.9032,1.1015],title:['Parakeratoz','Parakeratosis'],
      text:['Olgunlaşma aksar. Kalınlaşan boynuzsu tabakada bazı yassı hücreler çekirdeklerini korur. Bu bulguya parakeratoz denir.',
        'Maturation is disrupted. Some flattened cells in the thickened outer layer retain their nuclei, a finding called parakeratosis.']},
    {at:1,point:[0.268,1.0913,-0.8768],title:['Gümüşî pullu plak','Plaque with silvery scale'],
      text:['Dirseğin arka yüzünde sınırları belirgin, kabarık bir plak görülür. Biriken keratin gümüşî pullar oluşturur. Alttaki renk cilt tonuna göre değişebilir.',
        'A raised, sharply defined plaque forms over the back of the elbow. Accumulated keratin forms silvery scales. The underlying colour varies with skin tone.']},
  ],
  build(root){
    const updates=[skin(root),dermis(root),epidermis(root),scales(root)];
    const pose=(t:number)=>{
      const state={inflammation:ramp(t,.012,.29),growth:ramp(t,.228,.65),horn:ramp(t,.48,.769),scale:ramp(t,.70,1)};
      for(const update of updates)update(state);
    };
    pose(0);return pose;
  },
};
