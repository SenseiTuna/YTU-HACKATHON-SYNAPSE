import type { Mechanism } from './types.ts';
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { studio, hash, ease as ramp, type P } from './shared/g01/tissue.ts';

// Aortic view, three sinuses with independent cusps. The coronary ostia
// are continuous with open coronary stumps in two of the sinuses.
const {sin, cos, PI, atan2} = Math;
const tau = 2*PI, R = 1.34, height=.29;
const polar = (a:number,r:number,z:number) => new Vector3(r*cos(a),r*sin(a),z);
const sat = (x:number) => Math.min(1,Math.max(0,x));
const ease = (x:number) => { const u=sat(x); return u*u*(3-2*u); };

function hinge(a:number) {
  const s=Math.abs(sin((a+PI/6)*1.5));
  return {lobe:s**1.3,z:height-.96*s};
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
  const cols=180,rows=36,stride=cols+1,layer=(rows+1)*stride;
  const ostia=[15,75], mid=26;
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
    const a=tau*x/cols,sign=x<45?1:-1;
    const center=sinus(a,mid/rows,1);
    const axis=(s:number)=>new Vector3(center.x+sign*(.57*s+.08*s*s),
      center.y+.199*s-.131*s*s,center.z-.088*s-.27*s*s);
    const loop=perimeter.map(([i,j])=>{
      const angle=atan2(j,i), co=cos(angle), si=sin(angle);
      const ai=a+.088*co, v=(mid+3*si)/rows;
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
      const end=x<45 ? .124 : .134;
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


function calcification(t:number) { return .61*ramp(t,.27,.52)+.39*ramp(t,.52,.78); }
function opening(t:number) {
  return ramp(t,0,.23)*(1-ramp(t,.28,.49))+.36*ramp(t,.54,.734)+.076*ramp(t,.75,1);
}
function leaflet(i:number,u:number,v:number,t:number):P{
  const a=PI/6+tau*i/3,theta=a+tau*(u-.5)/3;
  const f=2*u-1, w=sin(PI*u), h=hinge(theta);
  const base=polar(theta,R,h.z);
  // In diastole each half-edge coapts with the adjacent cusp on one
  // radial line. The open margins curve towards, but stay inside, the root.
  const closed=polar(a+(f>0?1:-1)*PI/3,Math.abs(f)*R,height+.043*w);
  const open=polar(theta,R-.24*w,height+.244*w);
  const travel=opening(t)*(1-(.065*i+.48*f*f)*calcification(t));
  const edge=closed.lerp(open,travel);
  const p=base.lerp(edge,v);
  p.z+=w*sin(v*PI)*(-.205+.105*travel+.021*sin(u*32+v*6));
  return [p.x,p.y,p.z];
}

export const mechanism: Mechanism = {
  title:["Kalsifik aort darlığı","Calcific aortic stenosis"], kind:'change',
  note:["Aorttan karıncığa bakış. Sağlıklı ve kalsifiye kapak farklı zamanları temsil eder. Akım izinden basınç farkı ölçülemez.","View from the aorta towards the ventricle. Healthy and calcified cusps represent different times. Traces do not measure a pressure gradient."],
  sources:[["Mayo Clinic","https://www.mayoclinic.org/diseases-conditions/aortic-stenosis/symptoms-causes/syc-20353139"],["MSD Manual Professional","https://www.msdmanuals.com/professional/cardiovascular-disorders/valvular-disorders/aortic-stenosis"]],
  center:[0,-0.07,-0.09], size:[4.95,4.16], eye:[0.02,-0.23,1],
  steps:[
    {at:0, title:["Diyastolde kapanış","Diastolic closure"],
      text:["Üç yaprakçığın serbest kenarları birleşerek aorttan sol karıncığa geri akışı sınırlar.","The free edges of three cusps meet to prevent backflow from the aorta into the left ventricle."], point:[0,-0.005,0.354]},
    {at:0.25, title:["Sistolde açılma","Systolic opening"],
      text:["Karıncık basıncı aort basıncını aşınca esnek yaprakçıklar sinüslere doğru açılır.","As ventricular pressure exceeds aortic pressure, pliable cusps open towards the sinuses."], point:[0.95,0.541,0.555]},
    {at:0.5, title:["Kalsiyum birikimi","Calcium deposits"],
      text:["Yıllar içinde yaprakçıkların aort yüzünde gelişen kalsifik odaklar dokuyu sertleştirebilir.","Calcific deposits on the aortic face of the cusps can stiffen the tissue over years."], point:[-0.749,0.424,-0.403]},
    {at:0.75, title:["Kısıtlı açılma","Restricted excursion"],
      text:["Sistolde sert yaprakçıklar yeterince açılamaz. Serbest kenarlar arasında daha dar bir geçit kalır.","Stiff cusps open less in systole, leaving a smaller passage between the free margins."], point:[0,-0.35,0.41]},
    {at:1, title:["Hızlanan çıkış akımı","Accelerated outflow"],
      text:["Benzer akım daha dar açıklıktan hızlanarak geçer. Sol karıncık ile aort arasında basınç farkı artar.","At comparable flow, blood accelerates through the smaller opening. The pressure gradient from ventricle to aorta rises."], point:[0.055,-0.004,0.715]},
  ],
  build(root) {
    const s=studio(root);
    root.add(rootWall());
    for(let i=0;i<3;i++){
      s.sheet('Semilunar cusp','#e4b18b',64,28,(u,v,t)=>leaflet(i,u,v,t),true,.071);
      s.sweep('Coapting margin','#ffe0b5',u=>.015+.009*sin(PI*u),(u,t)=>leaflet(i,u,1,t),60);
      for(const v of [.31,.53,.77])s.sweep('Circumferential collagen','#ebc39f',.006,(u,t)=>{
        const p=leaflet(i,u,v,t);p[2]+=.002;return p;
      },40);
    }
    s.cells('Calcified nodules','#f4e2bc',159,(o,j,t)=>{
      const i=j%3,group=Math.floor(j/21),u=.17+.66*hash(group+i*71)+.16*(hash(j+81)-.5);
      const v=.12+.59*hash(group+131)+.19*(hash(j+11)-.5);
      const p=leaflet(i,u,v,t),r=(.052+.097*hash(11+j))*calcification(t);
      o.position.set(...p);o.scale.set(1.22*r,.88*r,r);o.rotation.set(i*j,i*4,j);
    });
    s.cells('Systolic ejection','#d16d50',48,(o,j,t)=>{
      const f=opening(t), u=(hash(j+29)+t*2.3+2.1*ramp(t,.715,1.155))%1;
      const radius=Math.sqrt(hash(j+71))*.76*f;
      const k=Math.min(1,9*u,9*(1-u))*ramp(f,.05,.33);
      o.position.set(radius*cos(2.4*j),radius*sin(2.4*j),-1.02+u*2.59);
      o.scale.set(.057*k,.048*k,k*(.097+.128*ramp(t,.74,.98)));
      o.rotation.z=j;
    });
    return s.pose;
  },
};
