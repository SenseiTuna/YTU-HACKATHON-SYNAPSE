import * as T from 'three';
import type { Mechanism } from './types.ts';
import { flex } from './shared/g02.ts';
import { anatomy, ease, field, Fibres, grain, grains, overlay, pigment, rand, step, v, type P } from './shared/g03.ts';

// BodyParts3D in millimetres. The sagittal plane passes between the two
// ventricular casts, slightly to the right of world zero. +Z is anterior.
const mid = -.66, cut = -8.72;
type Warp = (x:number,y:number,z:number) => P;
const bell = (d:number) => Math.exp(-d*d);
const waist = (y:number) => 1-ease(0,6.9,Math.abs(y-1615.5));
const ductZ = (y:number) => -25.45+.134*(y-1615.5)+.038*Math.max(0,y-1615.5)**2;
const stenosis:Warp = (x,y,z) => {
  const f=.77*waist(y);
  return [x-f*(x-mid),y,z-f*(z-ductZ(y))];
};

// Preserve the two foramina and both ends of the aqueduct. Distend the
// frontal horns, atria and temporal horns about different local axes.
// The superior bank of the white matter section follows the same field.
const dilate:Warp = (x,y,z) => {
  const dx=x-mid, u=Math.abs(dx);
  const neck=ease(2,9,Math.hypot(u-4.4,y-1642,z+4.6));
  const body=ease(1624,1644,y)*(1-ease(1657,1692,y))*(1-ease(16,44,u));
  const roof=body*neck;
  const atrium=bell((z+49)/19)*bell((y-1629)/16);
  const temporal=bell((u-32)/12)*bell((y-1618)/9)*(1-ease(1,18,z));
  const hornCentre=1613-.21*z;
  const side=7.8*roof*ease(0,14,u)+atrium*(2.2+4*Math.tanh((u-21)/7))+
    temporal*(1.1+3.7*Math.tanh((u-31)/5));
  const rise=roof*((11+4.2*bell(u/10))*ease(1642,1656,y)-2.7*(1-ease(1637,1648,y)))+
    5.5*atrium*Math.tanh((y-1629)/6)+4.2*temporal*Math.tanh((y-hornCentre)/3.6);
  return [x+side*Math.tanh(dx/2),y+rise,z+4.1*neck*ease(4,27,z)*ease(1625,1641,y)];
};
const third:Warp = (x,y,z) => {
  const gain=ease(2,9,Math.hypot(y-1623,z+22.5))*ease(1,7,Math.hypot(y-1635,z+4.4));
  return [x+(x-mid)*1.48*gain,y-3.6*(1-ease(1620,1630,y))*gain,z+2.9*gain*ease(-8,4,z)];
};
function deform(mesh:T.Mesh,warp:Warp,unit=1000){
  return flex(mesh,[0,1],(x,y,z)=>{
    const [a,b,c]=warp(x*unit,y*unit,z*unit);
    return [a/unit,b/unit,c/unit];
  });
}

// Take a coronal section through the actual upper white matter and callosal
// roof. Atlas vertices are duplicated along normal seams, so join edges by
// position. Follow only the closed superior contour, omitting temporal tissue.
function section(source:T.Mesh){
  const g=source.geometry, a=g.attributes.position, ix=g.index!;
  const nodes:T.Vector2[]=[], links:number[][]=[], index=new Map<string,number>();
  const level=cut/1000;
  function cross(i:number,j:number){
    const f=(level-a.getZ(i))/(a.getZ(j)-a.getZ(i));
    const x=T.MathUtils.lerp(a.getX(i),a.getX(j),f)*1000;
    const y=T.MathUtils.lerp(a.getY(i),a.getY(j),f)*1000;
    const key=Math.round(x*1e5)+','+Math.round(y*1e5);
    let k=index.get(key);
    if(k===undefined){
      k=nodes.length;index.set(key,k);nodes.push(new T.Vector2(x,y));links.push([]);
    }
    return k;
  }
  for(let i=0;i<ix.count;i+=3){
    let start=-1;
    for(let j=0;j<3;j++){
      const u=ix.getX(i+j),w=ix.getX(i+(j+1)%3);
      if((a.getZ(u)>level)===(a.getZ(w)>level))continue;
      const k=cross(u,w);
      if(start<0)start=k;
      else if(start!==k){links[start].push(k);links[k].push(start)}
    }
  }
  const top=nodes.reduce((best,p,i)=>p.y>nodes[best].y?i:best,0);
  let cur=top,prev=-1;
  const loop:T.Vector2[]=[];
  do{
    loop.push(nodes[cur]);
    const next=links[cur][0]===prev?links[cur][1]:links[cur][0];
    prev=cur;cur=next;
  }while(cur!==top&&cur!==undefined&&loop.length<nodes.length);
  if(cur!==top||loop.length<3)throw Error('Open white matter contour');
  if(T.ShapeUtils.isClockWise(loop))loop.reverse();

  // The cut has finite thickness. Subdivide long chords so that both
  // faces deform smoothly and the periventricular gradient stays local.
  const xy=loop.slice(), flat:number[]=[], cache=new Map<number,number>();
  function triangle(i:number,j:number,k:number){
    const l=xy[i].distanceToSquared(xy[j]),m=xy[j].distanceToSquared(xy[k]),n=xy[k].distanceToSquared(xy[i]);
    if(Math.max(l,m,n)<7){flat.push(i,j,k);return}
    if(m>l&&m>=n){triangle(j,k,i);return}
    if(n>l&&n>m){triangle(k,i,j);return}
    const key=65536*Math.min(i,j)+Math.max(i,j);
    let h=cache.get(key);
    if(h===undefined){h=xy.length;xy.push(xy[i].clone().lerp(xy[j],.5));cache.set(key,h)}
    triangle(i,h,k);triangle(h,j,k);
  }
  for(const [i,j,k] of T.ShapeUtils.triangulateShape(loop,[]))triangle(i,j,k);
  const verts:number[]=[],indices=flat.slice(),count=xy.length;
  for(const depth of [0,4.4])for(const p of xy)verts.push(p.x/1000,p.y/1000,(cut-depth)/1000);
  for(let i=0;i<flat.length;i+=3)indices.push(count+flat[i],count+flat[i+2],count+flat[i+1]);
  function rim(i:number,j:number){
    const h=cache.get(65536*Math.min(i,j)+Math.max(i,j));
    if(h!==undefined){rim(i,h);rim(h,j)}
    else indices.push(i,i+count,j,j,i+count,j+count);
  }
  loop.forEach((_,i)=>rim(i,(i+1)%loop.length));
  const geometry=new T.BufferGeometry();
  const pos=new T.Float32BufferAttribute(verts,3);
  geometry.setAttribute('position',pos);
  geometry.setAttribute('restPosition',pos);
  geometry.setAttribute('shade',new T.BufferAttribute(Float32Array.from({length:pos.count},(_,i)=>i<count?.99:.88),1));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return new T.Mesh(geometry,source.material);
}

// Leave an oblique viewing window through the anterior white matter. Outside
// the window, retain the original folds and inferior temporal components of
// both hemispheres. The excised foreground cannot wash out the CSF tracers.
function hemisphere(root:T.Group,source:T.Mesh){
  const g=source.geometry, ix=g.index!, a=g.attributes.position, shade=g.attributes.shade;
  const rgba=new T.BufferAttribute(new Float32Array(a.count*4),4);
  const faces:number[]=[];
  for(let i=0;i<a.count;i++){
    const x=a.getX(i)*1000-mid,y=a.getY(i)*1000,z=a.getZ(i)*1000+16;
    const radial=Math.hypot((x-.57*z)/56,(y-1641)/50);
    const front=ease(-18,0,.57*x+z);
    const alpha=1-front*(1-ease(.78,1.14,radial));
    const depth=.62+.38*shade.getX(i);
    rgba.setXYZW(i,depth,depth,depth,alpha);
  }
  for(let i=0;i<ix.count;i+=3){
    const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);
    if(rgba.getW(a)+rgba.getW(b)+rgba.getW(c)>.005)faces.push(a,b,c);
  }
  g.setIndex(faces);g.setAttribute('color',rgba);
  const mat=pigment(0xe2c1a3,.21);
  mat.roughness=.72;mat.vertexColors=true;
  const m=new T.Mesh(g,mat);
  m.scale.setScalar(1000);m.name=source.name+' white matter';m.renderOrder=-1;
  root.add(m);
  return deform(m,(x,y,z)=>{
    const [a,b,c]=dilate(x,y,z);
    const local=(1-ease(32,61,Math.abs(x-mid)))*(1-ease(36,67,Math.abs(z+11)));
    return [x+(a-x)*local,y+(b-y)*local,z+(c-z)*local];
  });
}

// The bundles illustrate fibre direction on the cut face, not tractography.
// Their attachment points and the section itself follow the same displacement.
function fibres(root:T.Group){
  const lines=new Fibres();
  for(const s of [-1,1]){
    for(let i=0;i<17;i++){
      const f=(i+rand(i)*.55)/17;
      const row=1653.5+4.6*f;
      lines.add([
        v(mid,row,cut),v(mid+s*3.6,row+.7,cut+.07),
        v(mid+s*9,1656.9+3.2*f,cut+.05),v(mid+s*14,1659.7+4*f,cut+.05),
        v(mid+s*(17+3*(1-f)),1662+7*f,cut+.04),
        v(mid+s*(17+7*(1-f)),1668+8*f,cut),
      ],.08+.041*rand(i+20),.043,20,5);
    }
    for(let i=0;i<29;i++){
      const f=i/29;
      lines.add([
        v(mid+s*(14+8*f),1659.6+rand(i+8),cut),
        v(mid+s*(14.7+9*f),1665+rand(i+14),cut+.07),
        v(mid+s*(13.2+11*f),1669+rand(i+5),cut+.04),
        v(mid+s*(12.4+13*f),1689-13*f,cut),
      ],.076,.037,10,5);
    }
  }
  const mat=pigment(0xffedcb,.64),original=mat.color.clone(),pale=new T.Color(0xc4ebf3);
  const m=lines.mesh(root,mat);
  m.name='Callosal and periventricular fibres';
  const bend=deform(m,dilate,1);
  return (p:number,t:number)=>{bend(p);mat.color.copy(original).lerp(pale,t)};
}

// A partly opened periaqueductal wall on the exposed side of the midbrain.
// Retain the dorsolateral tissue, leaving a window towards the viewer. The
// inner margin approaches the same centre line as the actual FJ1738 lumen.
function lining(root:T.Group){
  const g=new T.BufferGeometry(),a:number[]=[],ix:number[]=[],col:number[]=[];
  const rows=40,n=22,sides=2*n+10;
  for(let i=0;i<=rows;i++){
    const y=1608+14*i/rows;
    const taper=Math.sin(Math.PI*i/rows);
    // A longitudinal opening into the lumen. The deep bank is partly in
    // the atlas half-midbrain, the exposed bank shows the cut tissue.
    for(let j=0;j<sides;j++){
      const face=j<=n?0:j<=n+5?1:j<=2*n+5?2:3;
      const angle=face===0?j/n:face===1?1:face===2?(2*n+5-j)/n:0;
      const f=face===0?0:face===1?(j-n)/5:face===2?1:(sides-j)/5;
      const b=2.23+3.86*angle;
      const r=1.16+.07*Math.sin(i*.32)+.1*Math.cos(3*b+.48*i)+f*(.26+3.1*taper);
      a.push(mid+r*Math.cos(b),y,ductZ(y)+r*Math.sin(b));
      const pale=.95+.065*Math.sin(9*b+1.4*i)-.17*f;
      col.push(pale,pale*(.78+.22*f),pale*(.71+.29*f));
      if(!i)continue;
      const k=i*sides+j,h=i*sides+(j+1)%sides;
      ix.push(k-sides,k,h,h,h-sides,k-sides);
    }
  }
  g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(a,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
  const mat=pigment(0xe8b296);
  mat.side=T.DoubleSide;mat.vertexColors=true;
  const m=new T.Mesh(g,mat);m.name='Periaqueductal lining';root.add(m);
  const motion=deform(m,(x,y,z)=>{
    const f=.77*waist(y)*(1-ease(1.3,4.3,Math.hypot(x-mid,z-ductZ(y))));
    return [x-f*(x-mid),y,z-f*(z-ductZ(y))];
  },1);
  const normal=mat.color.clone(),emphasis=new T.Color(0xd56c46);
  return (t:number)=>{motion(t);mat.color.copy(normal).lerp(emphasis,t)};
}

// Paired paths measured in the FJ1767/1814 bodies and FJ1752, then one
// channel ventral to the interthalamic adhesion. The distal track ends
// inside the fourth ventricle, before its outlets. No pressure/velocity data.
const tracks = [
  ...[-1,1].map(s=>[
    [16,1636,-41],[12,1642,-35],[9,1646,-26],[7.6,1649,-16],[6,1649,-8],
    [5.25,1644,-4.55],[4.45,1641,-4.4],[3.6,1639,-4.15],[2.75,1637,-4.05],
    [2.1,1635,-4.1],[1,1633,-4],[0,1631.5,-4.2],
  ].map(([x,y,z])=>v(mid+s*x,y,z))),
  [[1631.5,-4.2],[1628,-5],[1626.7,-9],[1626.8,-15],[1625,-20.7],
   [1623,-22.3],[1620,-24.1],[1618,-24.8],[1615.5,-25.45],[1611,-26.0],
   [1607,-26.64],[1603,-28.1],[1598,-31.5],[1593,-33],[1585,-33.5],[1576,-37]]
    .map(([y,z])=>v(mid,y,z)),
];
function flow(root:T.Group){
  const grainsPerTrack=[8,8,13];
  const samples=224;
  const rails=tracks.map((controls,i)=>{
    const route=new T.CatmullRomCurve3(controls);
    const p=route.getSpacedPoints(samples),q=p.map(a=>{
      if(i<2&&a.y>1643)return v(...dilate(a.x,a.y,a.z));
      if(i===2&&a.y>1623)return a.clone().lerp(v(...third(a.x,a.y,a.z)),ease(0,4,1631.5-a.y));
      return a.clone();
    });
    return {p,q};
  });
  const seeds=grains(root,grainsPerTrack.reduce((a,b)=>a+b),0xffefaf,10);
  seeds.name='CSF tracers';
  const light=overlay(seeds,6);
  light.emissive.setHex(0xb88135);light.emissiveIntensity=.59;
  const point=v(),target=v(),dir=v(),next=v();
  return (t:number,proximal:number,central:number,block:number)=>{
    let k=0;
    for(let i=0;i<rails.length;i++){
      const {p,q}=rails[i],count=grainsPerTrack[i],weight=i===2?central:proximal;
      // Throughput is indicated by fewer downstream tracers. The markers
      // show net passage and are not a simulation of pulsatile CSF speeds.
      const advance=(i===2?2.92:4.9)*(t-.38*t*t);
      for(let j=0;j<count;j++){
        const u=((j+.23+i*.29)/count+advance)%1;
        const a=Math.floor(u*samples),f=u*samples-a;
        point.lerpVectors(p[a],q[a],weight);
        next.lerpVectors(p[a+1],q[a+1],weight);
        dir.subVectors(next,point).normalize();
        target.lerpVectors(point,next,f);
        const y=target.y;
        const taper=ease(0,.035,Math.min(u,1-u));
        const downstream=i===2?1-ease(1614,1619,y):0;
        const rate=1-downstream*block*(j%3===0?.13:.98);
        const r=i<2?.56+.34*ease(1643,1649,y):
          (.49+.38*ease(1622,1627,y)+.42*(1-ease(1599,1608,y)))*(1-.71*waist(y)*block);
        const size=Math.max(.001,r*rate*taper);
        grain(seeds,k++,target,size,1.97*size,size,dir);
      }
    }
    seeds.instanceMatrix.needsUpdate=true;
  };
}

export const mechanism:Mechanism={
  title:['Akuadukt darlığına bağlı hidrosefali','Hydrocephalus from aqueductal stenosis'],
  kind:'change',atlas:true,
  eye:[.57,-.04,1],center:[-.66,1634,-16],size:[152,137],
  note:[
    'Erişkin atlasında olası bir seyir. Beyaz cevher yarı saydam, koronal kesit kalın gösterilmiştir. İzler net akış yönünü belirtir. Süre ve doku hareketleri temsilîdir. Basınç ya da hız ölçülmez.',
    'One possible course in an adult atlas. White matter is translucent with a thickened coronal slice. Tracers show net flow. Timing and tissue motion are illustrative. Pressure and velocity are not measured.',
  ],
  sources:[
    ['Insights into Imaging · CSF flow and aqueductal stenosis','https://pmc.ncbi.nlm.nih.gov/articles/PMC6352391/'],
    ['BJA Education · Perioperative management of hydrocephalus','https://pmc.ncbi.nlm.nih.gov/articles/PMC7808083/'],
    ['AJNR · Diffusion imaging in obstructive hydrocephalus','https://pmc.ncbi.nlm.nih.gov/articles/PMC8148995/'],
  ],
  steps:[
    step(0,[3.095188,1637.340689,-2.757215],'İki yoldan üçüncü ventriküle','Two routes into the third ventricle',
      'Beyin omurilik sıvısı (BOS) her lateral ventrikülden kendi Monro deliğiyle üçüncü ventriküle geçer. Altın renkli izler buradan akuadukta ve dördüncü ventriküle ilerler.',
      'Cerebrospinal fluid (CSF) enters the third ventricle through a foramen of Monro on each side. Gold tracers continue through the aqueduct to the fourth ventricle.'),
    step(.25,[-0.504511,1615.489088,-25.177212],'Akuadukt daralır','The aqueduct narrows',
      'Mezensefalondan geçen ince kanalın ortası daralır. BOS’un üçüncü ventrikülden dördüncüye geçişi kısıtlanır. Monro delikleri açıktır.',
      'The middle of the narrow channel through the midbrain constricts. Less CSF can pass from the third ventricle into the fourth. Both foramina of Monro remain open.'),
    step(.5,[5.177919,1628.776988,-11.124703],'Üçüncü ventrikül genişler','The third ventricle expands',
      'BOS üretimi sürerken çıkış yetersiz kalır. Darlığın üstündeki üçüncü ventrikülün yan duvarları birbirinden uzaklaşır, tabanı aşağı doğru bombeleşir.',
      'As CSF production continues, outflow falls short. Above the narrowing, the walls of the third ventricle spread apart and its floor bows downwards.'),
    step(.75,[-9.199692,1646.873663,22.158436],'İki lateral ventrikül de genişler','Both lateral ventricles enlarge',
      'Her iki lateral ventrikülün gövdesi ve boynuzları genişler. Darlığın aşağısındaki dördüncü ventrikül aynı boyutta kalır.',
      'The bodies and horns of both lateral ventricles expand. The fourth ventricle downstream remains unchanged in size.'),
    step(1,[20.018183,1672.998724,-8.6881],'Komşu beyaz cevher etkilenir','Effects on adjacent white matter',
      'Genişleyen ventriküller üzerlerindeki lifleri gerer. BOS, ventrikül duvarını döşeyen ependimi aşarak komşu beyaz cevherde ödem oluşturabilir. Açık mavi bölge bu olasılığı gösterir.',
      'The expanding ventricles stretch overlying fibres. CSF may cross the ependymal lining and cause oedema in nearby white matter. Light blue marks this possible change.'),
  ],
  build(root,parts){
    const native=(n:number,colour:number,opacity=1)=>{
      const id='FJ'+n,m=parts.get(id)!;
      const mat=anatomy(root,id,m,colour,opacity);
      if(n===1730||n===1731||n===1738||n===1752||n===1767||n===1814){
        mat.roughness=.29;
        mat.emissive.setHex(0x185365);mat.emissiveIntensity=.48;
      }
      return m;
    };
    const lateral=[1767,1814].map(n=>deform(native(n,0x68b5c9),dilate));
    native(1752,0x9ddde1);
    const middle=deform(native(1730,0x6bc6cb),third);
    const tube=native(1738,0x7cd1e3);
    const stricture=deform(tube,stenosis), liningMotion=lining(root);
    native(1731,0x63acc9);
    const midbrain=native(1817,0xc99685);
    const emphasis=field(midbrain,[mid,1615.5,-25.45],[8,8,9],0xcf5731);
    native(1822,0xcca693);
    const tract=fibres(root),tracers=flow(root);
    const tissue=[1758,1806,1742].map(n=>{
      const id='FJ'+n,slab=section(parts.get(id)!);
      anatomy(root,id+' coronal cut',slab,n===1742?0xede0c4:0xdbc6aa);
      return {
        distend:deform(slab,dilate),
        mantle:n===1742?undefined:hemisphere(root,parts.get(id)!),
        tint:field(slab,[mid+(n===1742?0:n===1758?12:-12),1657,-9],[24,18,13],0x83c4e6),
      };
    });
    return t=>{
      const block=ease(.03,.29,t),central=ease(.27,.61,t),proximal=ease(.36,.93,t);
      stricture(block);liningMotion(block);emphasis(block);
      middle(central);
      for(const update of lateral)update(proximal);
      const oedema=ease(.74,1,t);
      tract(proximal,oedema);
      for(const {distend,tint,mantle} of tissue){
        mantle?.(proximal);
        distend(proximal);
        tint(oedema);
      }
      tracers(t,proximal,central,block);
    };
  },
};
