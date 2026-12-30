import type {Mechanism} from './types.ts';
import {BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector3} from 'three';

// Local aortic frame. The viewer looks back down the root from the ascending
// aorta (+Z). The two commissures bracket a wider, congenitally fused R/L cusp.
const {sin, cos, PI, exp, abs, pow, atan2} = Math;
const tau = 2*PI, R = 1.34, offset = PI/12, height = .29;
const polar = (a:number,r:number,z:number) => new Vector3(r*cos(a),r*sin(a),z);
const sat = (x:number) => Math.min(1,Math.max(0,x));
const ease = (x:number) => { const u=sat(x); return u*u*(3-2*u); };
const bell = (x:number) => exp(-x*x);
const blend = (a:number,b:number,t:number) => a+(b-a)*t;

function hinge(a:number) {
  const half=PI/2+offset;
  const d=abs(atan2(sin(a-PI/2),cos(a-PI/2)));
  const wave=sin(PI*(d<half?d/half:(d-half)/(2*(PI-half))));
  const lobe=pow(Math.max(0,wave),1.3);
  // The insertion beneath the raphe sits lower than the true commissures.
  return {lobe,z:height-.85*wave-.35*bell(d/.32)};
}

type GridPoint = (u:number,v:number)=>Vector3;
type Tint = (u:number,v:number)=>Color;
function patch(cols:number,rows:number) {
  const g=new BufferGeometry(),ix:number[]=[];
  const xyz=new Float32Array((cols+1)*(rows+1)*3);
  const rgb=new Float32Array(xyz.length);
  const pos=new Float32BufferAttribute(xyz,3);
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){
    const k=j*(cols+1)+i,b=k+cols+1;
    ix.push(k,k+1,b,k+1,b+1,b);
  }
  g.setAttribute('position',pos);
  g.setIndex(ix);
  return { g, fill(point:GridPoint,tint?:Tint) {
    for(let j=0,k=0;j<=rows;j++) for(let i=0;i<=cols;i++,k++){
      const u=i/cols,v=j/rows,p=point(u,v);
      pos.setXYZ(k,p.x,p.y,p.z);
      if(tint) tint(u,v).toArray(rgb,k*3);
    }
    if(tint)g.setAttribute('color',new Float32BufferAttribute(rgb,3));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }};
}
function tissue(g:BufferGeometry,name:string,roughness=.59) {
  const mesh=new Mesh(g,new MeshStandardMaterial({side:DoubleSide,vertexColors:true,roughness}));
  mesh.name=name;
  return mesh;
}

// The top edge cuts across the upper sinuses, exposing both ostia. The
// annular floor is continuous with the muscular outflow tract below.
function sinus(a:number,v:number,outer=0) {
  const h=hinge(a),z=-1.05+v*1.72;
  const f=sat((z-h.z)/(.67-h.z));
  const r=R+(.089+.356*h.lobe)*(.72*ease(f)+.28*f)
    +outer*(.126+.117*ease((-z-.31)/.65))+.047*ease((h.z-z)/.65);
  return polar(a,r,z);
}

function rootWall() {
  const coords:number[]=[], colors:number[]=[], ix:number[]=[];
  function put(p:Vector3,c:Color) {
    coords.push(p.x,p.y,p.z); colors.push(c.r,c.g,c.b);
    return coords.length/3-1;
  }
  function quad(a:number,b:number,c:number,d:number) {ix.push(a,b,c,b,d,c);}
  const cols=240,rows=48,stride=cols+1,layer=(rows+1)*stride;
  const ostia=[23,97], mid=34;
  for(const outer of [0,1]) for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const a=tau*i/cols,v=j/rows,p=sinus(a,v,outer),s=hinge(a);
    const muscle=new Color('#813c3a').lerp(new Color('#bc6659'),v);
    const lining=new Color(outer?'#a95549':'#ce8a75').lerp(new Color('#e5b092'),v*.33);
    const tint=muscle.lerp(lining,ease((p.z-s.z+.2)/.45));
    const striation=.024*sin(a*21+v*41)+.026*sin(a*5+v*130+sin(a*9));
    const k=put(p,tint.multiplyScalar(.48+.51*ease(v*1.21)+striation));
    if(j===rows||i===cols||ostia.some(x=>i>=x-5&&i<x+5&&j>=mid-5&&j<mid+5))continue;
    if(outer)quad(k,k+1,k+stride,k+stride+1);
    else quad(k,k+stride,k+1,k+stride+1);
  }
  // Separate cut normals reveal the intimal edge, media and outer coat.
  for(const j of [0,rows]){
    for(let i=0;i<=cols;i++){
      const a=tau*i/cols,v=j/rows;
      const k=put(sinus(a,v),new Color(j?'#f1c4a2':'#bd6b5c'));
      for(const t of [.14,.42,.64,.86,1]){
        const p=sinus(a,v,t);
        p.z+=(j?1:-1)*.01*sin(PI*t)*(1+.26*sin(37*a));
        const color=j? (t===.14?'#f2c19e':t>.8?'#ad6253':'#d68969'):'#a54e47';
        put(p,new Color(color).multiplyScalar(1+.051*cos(29*a+6*t)));
      }
      if(i)for(let m=0;m<5;m++)quad(k-6+m,k-5+m,k+m,k+1+m);
    }
  }

  // Each real aperture through the sinus wall continues into its own short,
  // open-ended artery. No surface covers the bore or the distal cut end.
  for(const x of ostia){
    const perimeter:[number,number][]=[];
    for(let k=-5;k<5;k++)perimeter.push([k,-5]);
    for(let k=-5;k<5;k++)perimeter.push([5,k]);
    for(let k=5;k>-5;k--)perimeter.push([k,5]);
    for(let k=5;k>-5;k--)perimeter.push([-5,k]);
    const a=tau*x/cols,sign=x<60?1:-1;
    const center=sinus(a,mid/rows,1);
    const axis=(s:number)=>new Vector3(center.x+sign*(.57*s+.08*s*s),
      center.y+.199*s-.131*s*s,center.z-.088*s-.27*s*s);
    const loop=perimeter.map(([i,j])=>{
      const angle=atan2(j,i), co=cos(angle), si=sin(angle);
      const ai=a+.088*co, v=(mid+4*si)/rows;
      const wall=x+i+(j+mid)*stride;
      const rim=sinus(ai,v), far=sinus(ai,v,1);
      const lip=rim.clone().addScaledVector(polar(ai,1,0),-.019);
      lip.z+=.014;
      const row=[wall,put(lip,new Color('#efb292')),put(rim,new Color('#b36b57'))];
      function section(s:number,r:number) {
        const tangent=axis(s+.001).sub(axis(s-.001)).normalize();
        const normal=new Vector3(-tangent.y,tangent.x,0).normalize();
        const binormal=new Vector3().crossVectors(tangent,normal);
        return axis(s).addScaledVector(normal,co*r).addScaledVector(binormal,si*r);
      }
      const end=x<60 ? .124 : .134;
      row.push(put(far.clone().lerp(center,.13),new Color('#78362f')));
      for(let n=1;n<=20;n++){
        const s=n/20;
        row.push(put(section(s,end*(1-.14*s)),new Color('#61292b').lerp(new Color('#8c443c'),s)));
      }
      row.push(put(section(1,end*1.03),new Color('#efb894')));
      for(let n=20;n>=2;n--){
        const s=n/20;
        row.push(put(section(s,end*(1.33-.17*s)),new Color('#ae584a').multiplyScalar(1+.031*sin(n*3+si))));
      }
      row.push(put(far,new Color('#b76c58')),wall+layer);
      return row;
    });
    loop.forEach((a,i)=>{
      const b=loop[(i+1)%loop.length];
      for(let j=0;j<a.length-1;j++)quad(a[j],a[j+1],b[j],b[j+1]);
    });
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(coords,3));
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  g.setIndex(ix);g.computeVertexNormals();
  return tissue(g,'sinuses-and-coronary-ostia');
}

const axisX=R*cos(offset), axisY=-R*sin(offset);
function opening(t:number) {
  return ease((t-.085)/.31)*(1-ease((t-.515)/.315));
}

// v=0 is the crown-shaped hinge. The free margin (v=1) follows a
// common curve at closure. The two opening excursions are unequal.
function leaflet(fused:boolean,u:number,v:number,open:number) {
  const a=fused?blend(-offset,PI+offset,u):blend(PI+offset,tau-offset,u);
  const side=fused?1:-1, w=sin(PI*u), q=side*cos(PI*u);
  const h=hinge(a);
  const base=polar(a,R,h.z);
  const x=axisX*q*(1-.073*open*w);
  const seam=axisY+.116*w*w-.051*q*w;
  const travel=(fused ? .963:-.755)*w*(1+.10*q-.067*q*q);
  const edge=new Vector3(x,blend(seam,axisY+travel,open),height+w*(.024+.25*open));
  const p=base.lerp(edge,v);
  const arch=sin(PI*v)*w;
  const ridge=fused?bell((u-.507-.007*sin(v*4))/.026):0;
  p.z-=arch*((fused ? .283:.206)-open*.116);
  p.z+=arch*(.015*sin(28*u+4*v)+.008*cos(41*u-v)+.105*ridge);
  // The closing edges thicken towards each other without crossing.
  p.z+=.019*bell((v-.955)/.046)*w;
  p.y+=side*.053*arch*open;
  return p;
}

function leafletColor(fused:boolean,u:number,v:number) {
  const bundle=sin(104*v+13*sin(PI*u)+2*sin(10*u+6*v));
  const grain=sin(109*u+9*sin(5*v)+4*cos(9*u))*cos(42*v+17*u);
  const crescent=.16*ease((v-.846)/.122);
  const tone=.14+.46*v+.085*sin(PI*u)+crescent;
  const c=new Color(fused?'#ab6346':'#ad684e').lerp(new Color('#ffdfb2'),tone);
  if(fused)c.lerp(new Color('#b87946'),.64*bell((u-.508)/.052)*(1-ease((v-.57)/.23)));
  return c.multiplyScalar(1+.043*bundle+.055*grain+.027*cos(26*u+29*v));
}

function rim(fused:boolean,u:number,v:number,open:number) {
  const p=leaflet(fused,u,1,open);
  const tangent=leaflet(fused,Math.min(1,u+.001),1,open)
    .sub(leaflet(fused,Math.max(0,u-.001),1,open)).normalize();
  const normal=new Vector3(-tangent.y,tangent.x,0).normalize();
  const r=.013+.014*bell((u-.49)/.067)+.005*pow(cos(PI*u),4);
  return p.addScaledVector(normal,r*cos(tau*v)).addScaledVector(new Vector3().crossVectors(tangent,normal),r*sin(tau*v));
}

function raphe(u:number,v:number,open:number) {
  // Low seam, broad at the attachment and dissipating before the free
  // edge. Unlike the two lateral commissures it never separates.
  const f=.014+.778*u;
  const s=.507+.007*sin(4*f)+(2*v-1)*(.015-.006*u);
  const p=leaflet(true,s,f,open);
  p.z+=.004+(.063-.034*u)*sin(PI*v)*pow(sin(PI*u),.48);
  return p;
}

type Pose = (u:number,v:number,open:number)=>Vector3;
function moving(cols:number,rows:number,name:string,point:Pose,color:Tint) {
  const grid=patch(cols,rows);
  const g=grid.fill((u,v)=>point(u,v,0),color);
  const mesh=tissue(g,name,.46);
  // Both poses have identical topology and a fixed annular attachment.
  const pos=g.getAttribute('position');
  const start=new Float32Array(pos.array);
  const end=new Float32Array(start.length);
  for(let j=0,k=0;j<=rows;j++)for(let i=0;i<=cols;i++,k++)point(i/cols,j/rows,1).toArray(end,k*3);
  mesh.frustumCulled=false;
  return {mesh,set(open:number){
    for(let k=0;k<start.length;k++)pos.array[k]=blend(start[k],end[k],open);
    pos.needsUpdate=true;
    g.computeVertexNormals();
    g.boundingSphere=null;
    g.boundingBox=null;
  }};
}

const mark=(p:Vector3):[number,number,number]=>[p.x,p.y,p.z];

export const mechanism:Mechanism = {
  title:['Bir kalp atımında biküspit aort kapağı','One beat of a bicuspid aortic valve'],
  kind:'function',
  note:[
    'Aorttan sol karıncığa bakış. Sağ ve sol koroner yaprakçıklar doğuştan birleşiktir. Üç sinüslü bu örnek darlık veya kaçak derecesi göstermez.',
    'View from the aorta towards the left ventricle. The right and left coronary cusps are fused from birth. This three-sinus example does not grade stenosis or regurgitation.',
  ],
  sources:[
    ['International Consensus on Bicuspid Aortic Valve','https://pmc.ncbi.nlm.nih.gov/articles/PMC8424700/'],
    ['Academic Radiology','https://pubmed.ncbi.nlm.nih.gov/25769698/'],
    ['American Heart Association','https://www.heart.org/en/-/media/Files/Health-Topics/Heart-Valve-Disease/Understanding-Aortic-Stenosis.pdf'],
  ],
  eye:[.047,-.155,1],center:[0,.025,-.12],size:[4.43,3.96],
  steps:[
    {at:0,title:['Diyastolde iki yaprakçık','Two cusps in diastole'],
      text:['İki işlevsel yaprakçık kapalıdır. İki koroner ağzın arasındaki kabartı, geniş yaprakçığın birleşme izi olan rafedir.',
        'Two functional cusps are closed. The ridge between the coronary openings is the raphe along the fused cusp.'],
      point:mark(raphe(.37,.5,0))},
    {at:.22,title:['Sistol başında açılma','Opening in early systole'],
      text:['Sol karıncık basıncı aort basıncını aşınca serbest kenarlar birbirinden uzaklaşır. Rafe geniş yaprakçıkla birlikte hareket eder.',
        'When left ventricular pressure exceeds aortic pressure, the free margins separate. The raphe moves with the fused cusp.'],
      point:mark(leaflet(true,.53,1,opening(.22)))},
    {at:.455,title:['Asimetrik açıklık','Asymmetric opening'],
      text:['Yaprakçıkların boyutları ve hareketleri farklıdır. Kan, iki komissür arasında uzanan oval açıklıktan aorta geçer.',
        'The cusps differ in size and excursion. Blood enters the aorta through the oval opening between the two commissures.'],
      point:mark(leaflet(false,.63,1,1))},
    {at:.69,title:['İleri akım yavaşlıyor','Forward flow slows'],
      text:['Sistolün sonunda basınç farkı azalır. Yaprakçıkların serbest kenarları yeniden birbirine yaklaşır.',
        'Near the end of systole the pressure difference falls. The free margins move back towards each other.'],
      point:mark(leaflet(false,.39,1,opening(.69)))},
    {at:1,title:['Diyastolde kapanma','Closure in diastole'],
      text:['Aort basıncı sol karıncık basıncını aşar. Bu örnekte iki yaprakçık boyunca temas oluşur ve geri akım önlenir.',
        'Aortic pressure exceeds left ventricular pressure. In this example the two cusps meet along their margins and prevent backflow.'],
      point:mark(leaflet(true,.53,1,0))},
  ],
  build(root){
    root.add(rootWall());
    const movingParts:ReturnType<typeof moving>[]=[];
    for(const fused of [true,false]){
      const name=fused?'fused-coronary-cusp':'noncoronary-cusp';
      movingParts.push(moving(124,46,name,(u,v,o)=>leaflet(fused,u,v,o),(u,v)=>leafletColor(fused,u,v)));
      movingParts.push(moving(110,9,name+'-margin',(u,v,o)=>rim(fused,u,v,o),
        (u,v)=>new Color('#efca9c').lerp(new Color('#ffe5bd'),.27+.18*sin(tau*v)+.09*cos(14*u))));
    }
    movingParts.push(moving(52,12,'raphe',raphe,(u,v)=>new Color('#a55731')
      .lerp(new Color('#f6cb8e'),.12+.53*sin(PI*v)+.1*sin(15*u))));
    for(const {mesh} of movingParts)root.add(mesh);
    let last=-1;
    return t=>{
      const amount=opening(sat(t));
      if(amount!==last)for(const part of movingParts)part.set(amount);
      last=amount;
    };
  },
};
