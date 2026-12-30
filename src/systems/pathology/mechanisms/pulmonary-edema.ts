import * as T from 'three';
import type {Mechanism} from './types.ts';
import {type Host,type P,type Tick,stage,mat,patch,cells,play,tint,rand,sin,cos,tau,PI,mix,rise,bell} from './shared/g02.ts';

// A longitudinal cut through the capillary in a curved alveolar septum.
// Front is the section plane. Increasing radius goes from air towards blood.
// The open upper border crops the alveolus, not the end of the capillary.
const extent=1.575, centerY=1.89, cut=.274;
const keys=[0,.25,.5,.75,1];
const theta=(u:number)=>extent*(2*u-1);
const polar=(a:number,r:number,z:number):P=>[r*sin(a),centerY-r*cos(a),z];
const step=(p:number,i:number)=>T.MathUtils.clamp(4*p-i,0,1);
const pressure=(p:number)=>step(p,0);
const swelling=(p:number)=>.121*step(p,0)+.782*step(p,1)+.097*step(p,2);
const axis=(a:number)=>3.73+.04*sin(3.1*a)**2-.031*sin(1.91*a)**2;
const lumen=(a:number,p:number)=>.409+.013*cos(12*a)+pressure(p)*(.142+.025*sin(5*a)**2);
const vessel=(a:number,p:number)=>lumen(a,p)+.102+.016*cos(8*a);
const lip=(a:number,p:number)=>vessel(a,p)*sin(cut);
const basal=(a:number,p:number)=>axis(a)-vessel(a,p)*cos(cut);
// The thin diffusion interface and the thicker, more compliant parts of the
// interstitium do not separate equally when filtration exceeds clearance.
const thickness=(a:number,p:number)=>.068+.108*sin(2.05*a)**2+
  swelling(p)*(.215+.492*sin(1.51*a)**2+.066*sin(4.1*a)**2);
const basement=(a:number,p:number)=>basal(a,p)-thickness(a,p);
const epithelium=(a:number,p:number)=>basement(a,p)-.119-.026*sin(8*a)**2;
const back=(a:number,p:number,v:number)=>lip(a,p)-1.05*v;
const lining=(a:number,p:number,v:number)=>epithelium(a,p)-.113*v*v;
const surface=(a:number,p:number,v:number):P=>polar(a,lining(a,p,v),back(a,p,v));

function septum(root:Host,ticks:Tick[]){
  const vesselWall=mat(0xce716a,.42),inside=mat(0x7f3441,.47);
  const matrix=mat(0xe5bf91,.53),base=mat(0xf4d8a9),airSide=mat(0xeea58c,.551);
  const stromalColor=tint(matrix,0x7bbdb9);
  const bloodColor=tint(inside,0x6b2e43);
  const n=112;
  const wallPoint=(u:number,q:number,p:number,t:number):P=>{
    const a=theta(u),r=mix(lumen(a,p),vessel(a,p),t);
    return polar(a,axis(a)+r*cos(q),r*sin(q));
  };
  const phi=(v:number)=>mix(PI-cut,tau+cut,v);
  for(const t of [0,1]){
    ticks.push(patch(root,t?'Outer capillary wall':'Capillary lumen',t?vesselWall:inside,n,24,
      (u,v,p)=>wallPoint(u,phi(v),p,t),keys).seek);
    ticks.push(patch(root,'Endothelium',vesselWall,n,6,
      (u,v,p)=>wallPoint(u,phi(t),p,v),keys).seek);
    ticks.push(patch(root,'Capillary cut end',vesselWall,34,6,
      (u,v,p)=>wallPoint(t,phi(u),p,v),keys).seek);
  }
  // Cross section of the interstitium and the thin epithelial lining. The
  // same boundaries also close the reverse face and both lateral cut ends.
  const layers=[matrix,base,airSide];
  const labels=['Interstitial compartment','Basal lamina','Alveolar epithelium'];
  function layerPoint(a:number,p:number,i:number,v:number):P{
    if(i===0){
      const q=PI-cut+v*(PI/2+cut),r=vessel(a,p);
      return polar(a,axis(a)+r*cos(q),r*sin(q));
    }
    const r=i===1?basement(a,p)+.029:i===2?basement(a,p):epithelium(a,p);
    return polar(a,r-.113*v*v,back(a,p,v));
  }
  function cross(a:number,p:number,i:number,v:number,w:number):P{
    const l=layerPoint(a,p,i,v),r=layerPoint(a,p,i+1,v);
    return [mix(l[0],r[0],w),mix(l[1],r[1],w),mix(l[2],r[2],w)];
  }
  for(let i=0;i<3;i++){
    for(const side of [0,1]){
      ticks.push(patch(root,labels[i],layers[i],n,i===1?2:6,
        (u,v,p)=>cross(theta(u),p,i,side,v),keys).seek);
      ticks.push(patch(root,labels[i]+' edge',layers[i],16,5,
        (u,v,p)=>cross(theta(side),p,i,u,v),keys).seek);
    }
  }
  ticks.push(patch(root,'Air-facing epithelial surface',airSide,n,16,
    (u,v,p)=>surface(theta(u),p,v),keys).seek);
  // Delicate elastin/collagen strands remain in the widening extracellular space.
  for(let j=0;j<4;j++){
    ticks.push(patch(root,'Septal connective tissue',mat(j%2?0xe8c09a:0xc99d81),116,5,(u,v,p)=>{
      const a=theta(u),f=.185+j*.176+.073*sin(18*a+j)+.037*sin(43*a-2*j);
      return polar(a,basal(a,p)-(thickness(a,p)-.03)*f+.008*sin(tau*v),lip(a,p)+.008*cos(tau*v));
    },keys).seek);
  }
  const endo=cells(root,'Flattened endothelial nuclei',mat(0x8d4354,.48),16);
  const epi=cells(root,'Type I cell nuclei',mat(0x995460),10);
  const connective=cells(root,'Interstitial fibroblasts',mat(0xa8796a),13);
  const typeII=cells(root,'Type II pneumocytes',mat(0xe89f73,.43),3,new T.SphereGeometry(1,22,14));
  const nuclei=cells(root,'Type II nuclei',mat(0x9e5557),3);
  const inclusions=cells(root,'Lamellar bodies',mat(0xffcc89,.41),33);
  ticks.push(p=>{
    stromalColor(swelling(p));bloodColor(pressure(p));
    for(let j=0;j<16;j++){
      const a=theta((j+.45+.092*sin(j))/16),sign=j%2?1:-1;
      const r=.48*(vessel(a,p)+lumen(a,p));
      endo.place(j,polar(a,axis(a)+sign*r*cos(cut),r*sin(cut)+.012),[.155,.047,.039],a);
      if(j<10){
        const b=theta((j+.61)/10);
        epi.place(j,polar(b,epithelium(b,p)+.069,lip(b,p)+.007),[.134,.047,.035],b);
      }
      if(j<13){
        const b=theta((j+.31)/13);
        const half=.5*(thickness(b,p)-.03);
        connective.place(j,polar(b,basal(b,p)-half,lip(b,p)+.01),[.126,.016+.022*swelling(p),.021],b);
      }
    }
    for(let j=0;j<3;j++){
      const a=[-1.345,.862,1.452][j],r=epithelium(a,p)-.056,z=lip(a,p)-.176;
      typeII.place(j,polar(a,r,z),[.237,.178,.227],a);
      nuclei.place(j,polar(a,r-.013,z+.204),[.084,.078,.044],a);
      for(let k=0;k<11;k++){
        const w=tau*k/11,b=a+.143*cos(w)/r;
        inclusions.place(11*j+k,polar(b,r+.115*sin(w),z+.16),[.027,.023,.026],w);
      }
    }
  });
}

// Each cell is a single biconcave disc. The offset and tumbling angles are
// bounded by the lumen at its narrowest, before capillary recruitment.
function circulation(root:Host,ticks:Tick[]){
  const g=new T.SphereGeometry(1,30,20),a=g.attributes.position;
  for(let j=0;j<a.count;j++){
    const x=a.getX(j),y=a.getY(j),z=a.getZ(j);
    a.setXYZ(j,x,y,z*(.19+.67*(x*x+y*y)));
  }
  g.computeVertexNormals();
  const count=13,red=cells(root,'Pulmonary erythrocytes',mat(0xffffff,.4),count,g);
  const venous=new T.Color(0x9a2d42),oxygenated=new T.Color(0xea5744),shade=new T.Color();
  const rotation=new T.Euler(),matrix=new T.Matrix4(),scale=new T.Vector3();
  ticks.push(p=>{
    const loss=.23*swelling(p)+.68*rise(p,.518,1);
    for(let j=0;j<count;j++){
      const u=((j+.483)/count+1.16*p)%1,b=theta(u),r=axis(b)+.023*sin(9*b+j);
      const size=.342*rise(u,0,.035)*(1-rise(u,.965,1));
      const pos=polar(b,r,.028*sin(6*b));
      scale.set(size,size*.958,size);
      rotation.set(.35*sin(j*2.34+p*4),.66*cos(7*u+j*2.47),b,'ZXY');
      matrix.makeRotationFromEuler(rotation).scale(scale).setPosition(...pos);
      red.o.setMatrixAt(j,matrix);
      red.o.setColorAt(j,shade.lerpColors(venous,oxygenated,.17+.83*rise(u,.12,.87)*(1-loss)));
    }
    red.o.instanceColor!.needsUpdate=true;
    red.o.instanceMatrix.needsUpdate=true;
  });
}

// The pool has a closed front, reverse and free surface. Its curved bottom
// coincides with the moving epithelial sheet. For each depth, solve for
// both contact lines at the same gravitational level; never scale a drop
// through the tissue. The buffers are allocated once.
function flood(root:Host,ticks:Tick[]){
  const liquid=mat(0x5bafbf,.26,.88),meniscus=mat(0x91d8d9,.17,.94);
  const cols=90,rows=16;
  const angles=new Float64Array(rows+1);
  const volume=new T.Group();volume.name='Alveolar transudate';root.add(volume);
  let level=0,depth=0,reach=0;
  type Field=(u:number,v:number,p:number)=>P;
  const updates:Tick[]=[];
  function sheet(name:string,m:T.MeshStandardMaterial,n:number,h:number,field:Field){
    const {o}=patch(volume,name,m,n,h,(u,v)=>[u,v,0]);
    o.frustumCulled=false;o.renderOrder=m===meniscus?4:3;
    const g=o.geometry,a=g.attributes.position as T.BufferAttribute;
    a.setUsage(T.DynamicDrawUsage);
    updates.push(p=>{
      for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
        const [x,y,z]=field(i/n,j/h,p);
        a.setXYZ(j*(n+1)+i,x,y,z);
      }
      a.needsUpdate=true;g.computeVertexNormals();
    });
  }
  function edge(u:number,v:number,p:number,free:boolean):P{
    const a=(u*2-1)*angles[Math.round(v*rows)];
    v*=reach;
    if(!free)return surface(a,p,v);
    const d=(level-centerY+lining(a,p,v)*cos(a));
    // A small meniscus tapers to zero at the two tissue contacts.
    const lift=(.038*bell(d,.14)+.005*sin(17*u+7*v))*rise(d,0,.049);
    return polar(a,(centerY-level-lift)/cos(a),back(a,p,v));
  }
  sheet('Fluid surface',meniscus,cols,rows,(u,v,p)=>edge(u,v,p,true));
  sheet('Fluid lining',liquid,cols,rows,(u,v,p)=>edge(u,v,p,false));
  for(const v of [0,1]){
    sheet(v?'Fluid back':'Alveolar fluid',liquid,cols,12,(u,w,p)=>{
      const a=edge(u,v,p,false),b=edge(u,v,p,true);
      return [mix(a[0],b[0],w),mix(a[1],b[1],w),a[2]];
    });
  }
  sheet('Surface reflection',mat(0xd7f2e7,.19,.83),cols,3,(u,v,p)=>{
    const q=edge(u,0,p,true);
    q[1]-=.023*v*sin(PI*u)*rise(depth,0,.11);q[2]+=.008;
    return q;
  });
  ticks.push(p=>{
    depth=1.968*rise(p,.545,1);
    volume.visible=depth>.003;
    level=centerY-epithelium(0,p)+depth;
    reach=Math.min(1,Math.sqrt(depth/.113));
    for(let i=0;i<=rows;i++){
      const v=reach*i/rows;
      let left=0,right=1.515;
      for(let k=0;k<17;k++){
        const mid=(left+right)*.5;
        if(centerY-lining(mid,p,v)*cos(mid)>level)right=mid;
        else left=mid;
      }
      angles[i]=left;
    }
    for(const apply of updates)apply(p);
  });
}

// Opposing directions: plasma water filters towards the airspace, oxygen
// diffuses into capillary blood. These are tracers on the exposed cut, not
// free blood cells, bubbles in the vessel, or an inflammatory infiltrate.
function transport(root:Host,ticks:Tick[]){
  const water=cells(root,'Water filtration',mat(0x8ed5dc,.19),32);
  const oxygen=cells(root,'Oxygen transfer',mat(0xffeb9d,.28),39);
  ticks.push(p=>{
    const filter=rise(p,.046,.247),spill=rise(p,.51,.69),pool=rise(p,.545,1);
    const reduction=.21*swelling(p)+.775*pool;
    for(let i=0;i<32;i++){
      const f=(rand(i+91)+2.17*p)%1;
      const a=1.241*(2*i/31-1)+.029*sin(i+8*f);
      const from=axis(a)-lumen(a,p)+.103;
      const to=mix(basement(a,p)+.018,epithelium(a,p)-.052,spill);
      const k=(.034+.017*rand(i+7))*filter*rise(f,0,.16)*(1-rise(f,.78,1));
      water.place(i,polar(a,mix(from,to,f),lip(a,p)+.051),[k*.87,k*1.35,k],a);
    }
    for(let i=0;i<39;i++){
      const a=(i%13-6)*.186+.066*sin(4*i+3*p);
      const f=(rand(i+28)+1.82*p-.64*rise(p,.42,1))%1;
      const end=axis(a)-.199,air=epithelium(a,p)-.992-.67*rand(i+76);
      const k=(.039+.023*rand(i+62))*rise(f,0,.12)*(1-rise(f,.89,1));
      // Residual exchange remains visible at the less flooded shoulders.
      const reserve=(i%13===1||i%13===11) ? .76 : 0;
      const size=k*mix(1,reserve,rise(reduction,.21+.7*rand(i+34),.985));
      oxygen.place(i,polar(a,mix(air,end,f),.297+.023*sin(3*i)),[size,size*1.14,size],a);
    }
  });
}

export const mechanism:Mechanism={
  title:['Kardiyojenik akciğer ödemi','Cardiogenic pulmonary edema'],kind:'change',
  note:['Büyütülmüş kesitte alveol üstte, kılcal damar alttadır. Katman kalınlıkları temsildir. Sarı izler oksijeni, mavi izler sıvıyı gösterir.',
    'In this enlarged section the alveolus lies above the capillary. Layer thicknesses are illustrative. Yellow traces show oxygen and blue traces show fluid.'],
  sources:[
    ['MSD Manual','https://www.msdmanuals.com/professional/cardiovascular-disorders/heart-failure/pulmonary-edema'],
    ['European Journal of Radiology Open','https://pmc.ncbi.nlm.nih.gov/articles/PMC7607415/'],
    ['Journal of Thoracic Disease','https://pmc.ncbi.nlm.nih.gov/articles/PMC6790471/'],
  ],
  steps:[
    stage(0,[-.739,-1.086,.159],'İnce hava-kan bariyeri','Thin air–blood barrier',
      'Oksijen alveol epitelini, ince doku aralığını ve kılcal damar endotelini geçerek kana ulaşır.',
      'Oxygen crosses the alveolar epithelium, the thin intervening tissue and the capillary endothelium to enter the blood.'),
    stage(.25,[-2.559,-.825,.115],'Kılcal damar basıncı artar','Capillary pressure rises',
      'Sol kulakçıktaki basınç artışı akciğer toplardamarlarına ve kılcal damarlara iletilir. Artan hidrostatik basınç sıvıyı damar dışına iter.',
      'Higher left atrial pressure is transmitted to pulmonary veins and capillaries. The increased hydrostatic pressure drives fluid out of the capillary.'),
    stage(.5,[1.902,-.217,.17],'İnterstisyel ödem','Interstitial edema',
      'Lenf drenajı artan sıvıyı uzaklaştırmaya yetmez. Endotel ile alveol epiteli arasındaki doku aralığı genişler.',
      'Lymphatic drainage cannot keep up with filtration. Fluid expands the tissue between the endothelium and the alveolar epithelium.'),
    stage(.75,[-.71,-.285,.165],'Sıvı alveole geçer','Fluid enters the alveolus',
      'Bu örnekte basınç yüksek kalır. Sıvı alveolün içine geçerek havanın bir bölümünün yerini alır.',
      'In this example the pressure remains high. Fluid enters the alveolar space and displaces some of the air.'),
    stage(1,[.133,1.176,-.142],'Kana daha az oksijen geçer','Less oxygen reaches the blood',
      'Alveole daha az hava ulaşırken kılcal damardan kan geçmeye devam eder. Bu bölgede kanın oksijenlenmesi azalır.',
      'Less air reaches the flooded alveolus while blood continues to flow past it. The blood picks up less oxygen in this region.'),
  ],
  eye:[.081,.195,1],center:[0,-.237,-.338],size:[9.48,5.63],
  build(root){
    const ticks:Tick[]=[];
    septum(root,ticks);
    circulation(root,ticks);
    flood(root,ticks);
    transport(root,ticks);
    const apply=play(...ticks);
    return t=>{
      const i=Math.min(3,Math.floor(4*t));
      apply((i+rise(4*t-i,0,1))*.25);
    };
  },
};
