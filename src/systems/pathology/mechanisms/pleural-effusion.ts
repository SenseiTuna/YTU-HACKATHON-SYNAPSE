import * as T from 'three';
import type {Mechanism} from './types.ts';
import {
  type P,type Tick,type Host,stage,mat,patch,path,seq,play,rise,rand,sin,cos,PI,tau,mix,
  exp,bell,cells,flex,bundle,
} from './shared/g02.ts';

// Oblique coronal slab viewed from the front. Patient's right is at -X.
// All exposed layers share a radial grid about the hilar region. Increasing
// contour indices go down the costal wall, across the dome and up medially.
const outline=path([
  [-1.35,3.03,0],[-1.85,2.44,0],[-2.18,1.68,0],[-2.43,.73,0],
  [-2.55,-.20,0],[-2.59,-1.22,0],[-2.54,-2.43,0],[-2.43,-3.35,0],
  [-2.235,-3.22,0],[-1.61,-2.68,0],[-.57,-2.25,0],[.58,-2.154,0],
  [1.39,-2.29,0],[1.86,-2.40,0],[1.95,-1.86,0],[1.68,-1.05,0],
  [1.56,-.3,0],[1.76,.42,0],[1.83,1.24,0],[1.76,2.28,0],
  [1.32,3.19,0],[.69,3.75,0],[-.09,3.84,0],[-.79,3.58,0],
],true);
const n=192,depth=12,ox=.1,oy=.6;
const keys=[0,.09,.17,.25,.375,.5,.625,.75,1];
const contour=seq(n+1,i=>outline.getPoint(i/n));
const unit=seq(n+1,i=>new T.Vector2(contour[i].x-ox,contour[i].y-oy).normalize());
type Ring={wall:P;outer:P;inner:P;lung:P};
type Grid=Ring[][];
type Face=keyof Ring;
const fill=(t:number)=>rise(t,.16,.25);
const pool=(t:number)=>rise(t,.25,.54);
const load=(t:number)=>rise(t,.46,.75);
const breath=(t:number)=>rise(t,0,.09)-rise(t,.09,.17);
const effort=(t:number)=>rise(t,.75,1);
const ribLift=(t:number)=>.094*breath(t)+.076*effort(t);
const span=(x:number,y:number,t:number)=>rise(-x,.26,2.34)*(
  (.063*pool(t)+.162*load(t))*(1-rise(y,-1.82,1.74))+ribLift(t));
function shift(x:number,y:number,t:number){
  const overDome=bell(x-.08,2.06);
  return rise(-y,1.38,2.47)*(
    (.154*pool(t)+.379*load(t)+.411*breath(t)+.128*effort(t))*overDome
    +.045*load(t));
}

// Construct the cut through the fluid itself, with no air–fluid level.
// The rising lateral margin follows the displaced lung. The dependent
// posterior recess extends deeper than the corresponding anterior edge.
function layers(i:number,v:number,t:number):Ring{
  const q=contour[i],axis=unit[i],z=-2.26*v;
  const x=q.x-span(q.x,q.y,t);
  const y=q.y-shift(q.x,q.y,t)-.24*v*rise(-q.y,1.1,3.26);
  const depthScale=1-.19*v*v+.044*sin(v*PI);
  const point=(d:number):P=>[
    ox+(x-ox-d*axis.x)*depthScale+.054*v,
    oy+(y-oy-d*axis.y)*(1-.049*v*v),z,
  ];
  const hilar=rise(i/8,15.68,16.42)*(1-rise(i/8,17.99,18.46));
  const rim=1-hilar;
  const film=.026*rim;
  const resting=.079*rim+.085*bell(i/8-7.11,.54)*(1-.61*breath(t));
  let d=resting;
  if(y<.75&&axis.y<0&&i<16*8){
    const h=-3.83+.98*fill(t)+.71*pool(t)+.81*load(t)-.134*effort(t);
    const lateral=.714*fill(t)+.567*pool(t)+.76*load(t);
    const level=(u:number)=>{
      const X=x-axis.x*u;
      const edge=Math.max(0,X+2.6+span(q.x,q.y,t));
      return h+lateral*exp(-edge/.54)-.23*rise(X,.18,1.6);
    };
    // Intersect each radial line with the meniscus. Avoid full-lung
    // scaling: basal displacement falls away at both ends of the pool.
    if(y-axis.y*d<level(d)){
      let lo=d,hi=Math.hypot(x-ox,y-oy)*.89;
      for(let iter=0;iter<16;iter++){
        const mid=(lo+hi)*.5;
        if(y-axis.y*mid<level(mid))lo=mid;else hi=mid;
      }
      d+=((lo+hi)*.5-d)*(1-rise(i/8,12.06,15.8));
    }
  }
  return {wall:point(0),outer:point(.048*rim),inner:point(d+film),lung:point(d+film+.051*rim)};
}
const between=(a:P,b:P,s:number):P=>[mix(a[0],b[0],s),mix(a[1],b[1],s),mix(a[2],b[2],s)];
const range=(u:number,end:number)=>Math.round(u*end);

// Reparameterise the visceral side along the chest wall in inspiration.
// The adjacent parietal attachment keeps its own material coordinates.
function crossSection(t:number,j:number){
  const ring=seq(n+1,i=>layers(i,j/depth,t));
  const slide=1.45*breath(t)+.39*effort(t);
  if(!slide)return ring;
  return ring.map((q,i)=>{
    const offset=slide*rise(i,7,27)*(1-rise(i,36,47));
    if(!offset)return q;
    const k=i+Math.floor(offset),v=offset%1;
    return {...q,inner:between(ring[k].inner,ring[k+1].inner,v),lung:between(ring[k].lung,ring[k+1].lung,v)};
  });
}

function cavity(root:Host,grids:Grid[],ticks:Tick[]){
  const parietal=mat(0xf5dfb7,.36),visceral=mat(0xffc5a1,.33);
  const fluid=mat(0x599ea9,.24),film=mat(0x8fcbd1,.33);
  const attached=mat(0xb66d65,.56);
  const layer=(name:string,m:T.MeshStandardMaterial,a:Face,b:Face,j:number,slices:number)=>{
    const p=patch(root,name,m,n,slices,(u,v,t)=>{
      const q=grids[keys.indexOf(t)][j][range(u,n)];
      const r=between(q[a],q[b],v);
      // Convex specular edge on each exposed membrane. The fluid has
      // matching boundaries and its own shallow optical depth gradient.
      if(!j){
        const gap=Math.hypot(q.outer[0]-q.inner[0],q.outer[1]-q.inner[1]);
        r[2]+=sin(PI*v)*(a==='outer'?.025*gap:.021*rise(gap,0,.04));
      }
      return r;
    },keys);
    ticks.push(p.seek);return p.o;
  };
  for(const j of [0,depth]){
    layer('Parietal pleura',parietal,'wall','outer',j,3);
    layer('Visceral pleura',visceral,'inner','lung',j,3);
    const sheet=layer('Pleural fluid',j?film:fluid,'outer','inner',j,13);
    if(!j){
      const c=sheet.geometry.attributes.color;
      for(let k=0;k<c.count;k++){
        const v=Math.floor(k/(n+1))/13;
        const f=.73+.31*v+.53*bell(v-.923,.059)+.25*bell(v-.076,.057)+.066*cos(.053*(k%(n+1)));
        c.setXYZ(k,f,f,f);
      }
    }
  }
  for(const [key,name,m] of [
    ['wall','Thoracic lining',parietal],['lung','Investing membrane',attached],
    ['outer','Fluid against parietal pleura',fluid],['inner','Fluid against visceral pleura',fluid],
  ] as const){
    const side=patch(root,name,m,n,depth,(u,v,t)=>
      grids[keys.indexOf(t)][range(v,depth)][range(u,n)][key],keys);
    if(key!=='lung'){
      // At the pleural reflection only one surface spans the exposed
      // root. Omit coplanar side triangles where both leaves coincide.
      const geo=side.o.geometry;
      const ids=geo.index!.array,kept:number[]=[];
      const sealed=grids[0][0].map(q=>q.wall[0]===q.lung[0]&&q.wall[1]===q.lung[1]);
      for(let k=0;k<ids.length;k+=3){
        const a=ids[k],b=ids[k+1],c=ids[k+2];
        if(!sealed[a%(n+1)]||!sealed[b%(n+1)]||!sealed[c%(n+1)])kept.push(a,b,c);
      }
      geo.setIndex(kept);
    }
    ticks.push(side.seek);
  }
}

// A material coordinate on the section. The central branches stay rooted
// while peripheral vessels and parenchyma travel with the visceral sheet.
function lung(root:Host,grids:Grid[],ticks:Tick[]){
  const base=grids[0][0];
  const start=Math.atan2(base[0].lung[1]-oy,base[0].lung[0]-ox);
  const angles=base.map(({lung:[x,y]})=>{
    const a=Math.atan2(y-oy,x-ox);
    return a<start?a+tau:a;
  });
  angles[n]=start+tau;
  const warp=(x:number,y:number,z:number,t:number):P=>{
    const a=Math.atan2(y-oy,x-ox);
    const angle=a<start?a+tau:a;
    let lo=0,hi=n;
    while(hi-lo>1){
      const i=(lo+hi)>>1;
      if(angles[i]<angle)lo=i;else hi=i;
    }
    const s=(angle-angles[lo])/(angles[hi]-angles[lo]);
    const p=between(base[lo].lung,base[hi].lung,s);
    const ring=grids[keys.indexOf(t)][0];
    const dest=between(ring[lo].lung,ring[hi].lung,s);
    const f=Math.min(1,Math.hypot(x-ox,y-oy)/Math.hypot(p[0]-ox,p[1]-oy));
    const k=f*(.6+.4*f);
    return [x+k*(dest[0]-p[0]),y+k*(dest[1]-p[1]),z];
  };
  const face=(j:number,u:number,v:number,t:number):P=>{
    const i=range(u,n);
    const q=grids[0][j][i].lung;
    const w=grids[keys.indexOf(t)][j][i].lung;
    const k=v*(.6+.4*v);
    const x=mix(ox,q[0],v)+k*(w[0]-q[0]),y=mix(oy,q[1],v)+k*(w[1]-q[1]);
    const z=j?q[2]:.013*sin(PI*v)*sin(14*x+2*y)*cos(17*y+3*x);
    return [x,y,z];
  };
  const parenchyma=mat(0xffffff,.61);
  const section=patch(root,'Cut right lung',parenchyma,n,54,(u,v,t)=>face(0,u,v,t),keys);
  const colors=section.o.geometry.attributes.color,position=section.o.geometry.attributes.position;
  const normal=new Float32Array(colors.count*3),compressed=new Float32Array(normal.length);
  const blush=new T.Color(0xe29287),basal=new T.Color(0xd6857c),dark=new T.Color(0x834254);
  for(let i=0;i<colors.count;i++){
    const x=position.getX(i),y=position.getY(i);
    const lower=1-rise(y+.31*x,-.75,-.51);
    const grain=.913+.117*rand(i+12)+.058*sin(21*x+11*y)*cos(21*y-7*x)
      +.086*cos(35*y-8*x+1.56*sin(15*y))*sin(24*x+5*y);
    const f=blush.clone().lerp(basal,lower).multiplyScalar(grain);
    f.toArray(normal,3*i);
    const dependent=1-rise(y+.22*x,-2.31,-.34);
    f.lerp(dark,.9*dependent).multiplyScalar(.93+.125*rand(i+8)).toArray(compressed,3*i);
  }
  const back=patch(root,'Posterior lung section',mat(0xbf756c),n,9,(u,v,t)=>face(depth,u,v,t),keys);
  ticks.push(section.seek,back.seek,t=>{
    const k=.2*pool(t)+.8*load(t);
    for(let i=0;i<normal.length;i++)colors.array[i]=mix(normal[i],compressed[i],k);
    colors.needsUpdate=true;
  });

  // Pulmonary tree seen in the plane of section. The oblique fissure
  // separates the compressed base from the middle lobe in this view.
  const fissures:[P[],number][]=[
    [[[-2.21,.49,.009],[-1.72,.53,.009],[-1.18,.46,.009],[-.64,.4,.009],[-.29,.32,.009]],.026],
    [[[-2.26,.15,.008],[-1.95,-.08,.008],[-1.33,-.55,.008],[-.34,-.98,.008],[.36,-1.3,.008],[1.02,-1.88,.008]],.029],
  ];
  ticks.push(flex(bundle(root,'Interlobar fissures',mat(0x924d53),fissures),keys,warp));
  const bronchi:[P[],number][]=[],arteries:[P[],number][]=[],veins:[P[],number][]=[];
  function twig(line:P[],r:number){
    bronchi.push([line,r]);
    arteries.push([line.map(([x,y,z])=>[x,y+1.27*r,z-.027]),r*.57]);
  }
  twig([[2.23,1.16,.059],[1.68,.887,.076],[1.32,.648,.083],[.96,.45,.093]],.161);
  twig([[1.32,.648,.089],[.93,1.08,.079],[.33,1.68,.061],[.28,2.48,.043]],.101);
  twig([[.77,1.26,.06],[.18,1.55,.06],[-.48,1.7,.05],[-1.18,2.16,.039]],.074);
  twig([[.96,.45,.093],[.44,.382,.09],[-.12,.186,.074],[-.94,.046,.055]],.095);
  twig([[.96,.45,.09],[.9,-.054,.09],[.636,-.49,.07],[.161,-.756,.064],[-.36,-1.4,.05]],.12);
  twig([[.636,-.49,.066],[.83,-.951,.062],[1.18,-1.416,.049]],.062);
  twig([[.161,-.756,.066],[-.529,-.776,.049],[-1.24,-1.43,.042]],.077);
  for(const [x,y,dx,dy] of [
    [.28,2.48,-.32,.56],[.28,2.48,.61,.54],[-1.18,2.16,-.23,.22],
    [-.48,1.7,-.303,.57],[.33,1.68,.76,.47],[-.94,.046,-.68,.12],
    [-.94,.046,-.34,-.28],[.161,-.756,.015,-.89],[-.36,-1.4,-.42,-.44],
    [-.36,-1.4,.204,-.409],[-1.24,-1.43,-.43,-.64],[-1.24,-1.43,-.56,-.07],
  ]){
    const tip:P=[x+dx,y+dy,.027];
    twig([[x,y,.041],[x+dx*.47+.04,y+dy*.5,.039],tip],.038);
    for(const sign of [1,-1]){
      const x1=tip[0]+dx*.22-sign*dy*.16,y1=tip[1]+dy*.19+sign*dx*.16;
      twig([tip,[x1,y1,.013],[x1+.079*dx,y1+.084*dy,-.012]],.018);
    }
  }
  for(const [x,y] of [[-.96,1.24],[.91,2.36],[-.58,-.28],[.52,-1.63],[-1.37,-1.98]]){
    const mid=.49*x+.52,level=.56*y+.11;
    veins.push([[[1.59,.326,.047],[1.1,.22,.074],[mid,level,.041],[x,y,.03]],.039]);
    veins.push([[[mid,level,.04],[.53*x+.47*mid,.42*y+.58*level,.03],[x+.347,y+.172,.024]],.028]);
  }
  // Exposed branches decrease in calibre toward the periphery. Their
  // smaller daughters turn into the section rather than terminating bluntly.
  const extra:[P[],number][]=[];
  for(const [line,r] of veins){
    const [x,y,z]=line[line.length-1];
    for(const turn of [-1,1]){
      extra.push([[[x,y,z],[x-.075+.07*turn,y+.137*turn,.019],
        [x-.158+.095*turn,y+.243*turn,-.015]],r*.57]);
    }
  }
  veins.push(...extra);
  const airways:[P[],number][]=[];
  for(const [line,r] of bronchi){
    if(r<.06)continue;
    airways.push([line.map(([x,y,z])=>[x,y,z+.885*r]),r*.315]);
  }
  for(const [name,hue,paths] of [
    ['Bronchi',0xeac098,bronchi],['Pulmonary arterial branches',0x765062,arteries],
    ['Pulmonary venous branches',0xa54249,veins],
    ['Exposed airway lumen',0x955b49,airways],
  ] as const){
    const o=bundle(root,name,mat(hue,.53),paths,8);
    const vertex=o.geometry.attributes.position;
    let offset=0;
    const p=new T.Vector3(),c=new T.Vector3();
    for(const [line,r] of paths){
      const rows=line.length*3;
      for(let j=0;j<=rows;j++){
        c.set(0,0,0);
        for(let k=0;k<8;k++)c.add(p.fromBufferAttribute(vertex,offset+k));
        c.multiplyScalar(.125);
        const calibre=paths===airways?r/.315:r;
        const radial=1-(calibre>.09?.26:.55)*rise(j/rows,.1,1);
        for(let k=0;k<=8;k++){
          p.fromBufferAttribute(vertex,offset+k).sub(c).multiplyScalar(radial).add(c);
          if(paths===airways)p.z-=(1-radial)*calibre*.885;
          vertex.setXYZ(offset+k,p.x,p.y,p.z);
        }
        offset+=9;
      }
    }
    o.geometry.computeVertexNormals();
    ticks.push(flex(o,keys,warp));
  }
  // Airways and vessels intersected obliquely by the cut. Their elliptical
  // profiles narrow together with the locally compressed tissue.
  const sites=[
    [-.21,3.06],[-.84,2.48],[1.17,2.16],[-1.51,1.28],[-.59,1.06],
    [.59,.906],[-1.85,.737],[-1.86,-.26],[-.26,-.463],[-1.44,-1.095],
    [-1.98,-1.64],[-.74,-1.703],[.504,-1.63],[1.459,-1.826],[-1.996,-2.355],
  ];
  const airway=cells(root,'Sectioned bronchioles',mat(0xefbc91),sites.length);
  const lumen=cells(root,'Small airway lumen',mat(0x7e3f41),sites.length);
  const vessel=cells(root,'Adjacent vascular profile',mat(0x914353),sites.length);
  const profiles=sites.map(([x,y])=>keys.map(t=>warp(x,y,.006,t)));
  ticks.push(t=>{
    let k=1;
    while(k<keys.length-1&&keys[k]<t)k++;
    const f=(t-keys[k-1])/(keys[k]-keys[k-1]);
    profiles.forEach((profile,i)=>{
      const [x,y]=between(profile[k-1],profile[k],f);
      const r=.047+.029*rand(i+18);
      const h=r*(1-.67*load(t)*(1-rise(sites[i][1],-1.86,-.12)));
      const a=.3*sin(i*7.57);
      airway.place(i,[x,y,.007],[r*1.3,h,.027],a);
      lumen.place(i,[x,y,.031],[r*.856,h*.675,.01],a);
      vessel.place(i,[x+.009,y-h*1.69,.007],[r*.74,h*.56,.019],a);
    });
  });
}

function thorax(root:Host,grids:Grid[],ticks:Tick[]){
  // The parietal sheet reflects from the inner chest wall onto the
  // hemidiaphragm. The muscle and its costal insertion meet on one grid.
  const ribEnd=56,domeEnd=110;
  const at=(i:number,j:number,t:number,d:number):P=>{
    const ring=grids[keys.indexOf(t)][j],q=ring[i].wall;
    const a=ring[i===0?n-1:i-1].wall,b=ring[i+1].wall;
    const dx=b[0]-a[0],dy=b[1]-a[1],f=d/Math.hypot(dx,dy);
    return [q[0]+f*dy,q[1]-f*dx,q[2]];
  };
  const width=(i:number)=>mix(.713+.022*cos(.67*i),.289+.041*sin(.148*i),rise(i,53,66));
  const costal=mat(0xb36357,.58),dome=mat(0xa94d4c,.49),fascia=mat(0xe49a80,.58);
  for(const [first,last,m,name] of [[0,ribEnd,costal,'Intercostal wall'],[ribEnd,domeEnd,dome,'Right hemidiaphragm']] as const){
    const seg=last-first;
    for(const j of [0,depth]){
      ticks.push(patch(root,name,m,seg,9,(u,v,t)=>{
        const i=first+range(u,seg);
        return at(i,j,t,width(i)*v);
      },keys).seek);
    }
    ticks.push(patch(root,name,m,seg,depth,(u,v,t)=>{
      const i=first+range(u,seg);
      return at(i,range(v,depth),t,width(i));
    },keys).seek);
  }
  for(const i of [0,domeEnd]){
    ticks.push(patch(root,'Cut muscle margin',fascia,depth,5,(u,v,t)=>
      at(i,range(u,depth),t,width(i)*v),keys).seek);
  }
  for(let j=0;j<5;j++){
    ticks.push(patch(root,'Diaphragmatic fascicles',j===0?fascia:mat(0xce7867),54,2,(u,v,t)=>{
      const i=ribEnd+range(u,54);
      const f=.141+.172*j+.043*sin(13*u+.6*j)+.058*v;
      const p=at(i,0,t,width(i)*f);
      p[2]=.008+.009*sin(v*PI);return p;
    },keys).seek);
  }
  const ribs=[4,11,18,25,32,39,46,52];
  const bone=cells(root,'Rib cortex',mat(0xf2d9a7,.64),8,new T.SphereGeometry(1,20,14));
  const marrow=cells(root,'Cancellous bone',mat(0xc18461,.62),8,new T.SphereGeometry(1,18,12));
  const pits=cells(root,'Marrow spaces',mat(0x89554b,.6),8*23,new T.SphereGeometry(1,6,4));
  const grooves=cells(root,'Intercostal vessels',mat(0x8c4046),16);
  const marks=ribs.map((i,j)=>{
    const coords=keys.map(t=>{
      const c=at(i,0,t,.359),p=at(i,0,t,.01);
      const angle=Math.atan2(p[1]-c[1],p[0]-c[0]);
      return {c,angle};
    });
    const seed=seq(23,k=>{
      const h=tau*rand(k+j*23),r=Math.sqrt(rand(17+k+53*j));
      return [.087*r*cos(h),.157*r*sin(h),.011+.013*rand(k+j*101)];
    });
    return {coords,seed};
  });
  ticks.push(t=>{
    let k=1;
    while(k<keys.length-1&&keys[k]<t)k++;
    const f=(t-keys[k-1])/(keys[k]-keys[k-1]);
    for(let j=0;j<8;j++){
      const {coords,seed}=marks[j],a=coords[k-1],b=coords[k];
      const angle=mix(a.angle,b.angle,f)-.13;
      const [x,y]=between(a.c,b.c,f);
      const offset=(u:number,v:number,z:number):P=>[x+u*cos(angle)-v*sin(angle),y+u*sin(angle)+v*cos(angle),z];
      bone.place(j,[x,y,0],[.186,.273+.018*sin(j),.057],angle);
      marrow.place(j,offset(-.009,.002,.042),[.126,.209,.036],angle);
      seed.forEach(([u,v,r],i)=>pits.place(23*j+i,offset(u,v,.075),[r,r*.89,.009],i));
      grooves.place(2*j,offset(.06,-.317,.013),[.042,.04,.02]);
      grooves.place(2*j+1,offset(-.019,-.322,.013),[.03,.026,.019]);
    }
  });
}

export const mechanism:Mechanism={
  title:['Sağ plevral efüzyon','Right pleural effusion'],kind:'change',
  note:[
    'Dik konumda, önden görülen sağ göğüs kesiti. Mavi sıvı serbestçe yer değiştirir. Plevra yaprakları ve ince sıvı filmi büyütüldü. Birikim süresi ve solunum hareketleri temsilidir.',
    'Anterior view of the right chest in an upright patient with free-flowing fluid in blue. The pleural layers and thin fluid film are enlarged. The time course and breathing movements are illustrative.',
  ],
  sources:[
    ['MSD Manual Professional','https://www.msdmanuals.com/professional/pulmonary-disorders/mediastinal-and-pleural-disorders/pleural-effusion'],
    ['NCBI Bookshelf · Anatomy of the pleurae','https://www.ncbi.nlm.nih.gov/books/NBK541079/'],
    ['NCBI Bookshelf · Diseases of the chest wall, pleura, and diaphragm','https://www.ncbi.nlm.nih.gov/books/NBK553862/'],
    ['Journal of Hospital Medicine','https://pmc.ncbi.nlm.nih.gov/articles/PMC4715558/'],
    ['European Respiratory Review','https://pmc.ncbi.nlm.nih.gov/articles/PMC9488781/'],
  ],
  steps:[
    stage(0,[-2.528504,-1.178398,.001414],'İnce sıvı filmi','Thin fluid film',
      'Visseral plevra akciğeri sarar. Pariyetal plevra göğüs duvarını ve diyaframı örter. İnce sıvı filmi solunum sırasında yaprakların birbiri üzerinde kaymasını sağlar.',
      'Visceral pleura covers the lung. Parietal pleura lines the chest wall and diaphragm. A thin film of fluid lets the layers slide past one another during breathing.'),
    stage(.25,[-2.277682,-2.845331,.016074],'Kostofrenik reseste sıvı','Fluid in the costophrenic recess',
      'Sıvı oluşumu emilimi aşar. Bu örnekte serbest sıvı önce kaburgalarla diyafram arasındaki resesin alt ve arka bölümünde birikir.',
      'Fluid formation exceeds absorption. In this example, fluid first collects in the dependent posterior recess between the ribs and diaphragm.'),
    stage(.5,[-2.366052,-1.686322,.01265],'Kavisli sıvı sınırı','Curved fluid margin',
      'Sıvı akciğer tabanının altına yayılır ve yan göğüs duvarı boyunca yükselir. Bu kavis önden bakıldığında menisküs görünümü verir.',
      'Fluid spreads beneath the lung base and extends up the lateral chest wall. This curve gives a meniscus appearance from the front.'),
    stage(.75,[-.765814,-1.031936,-.000255],'Kompresyon atelektazisi','Compressive atelectasis',
      'Artan sıvı diyaframı aşağı iter ve sağ alt lobu dıştan sıkıştırır. Bası altındaki bazı alveoller kapanır ve bu bölgenin havalanması azalır.',
      'The growing effusion pushes the diaphragm down and compresses the right lower lobe. Some alveoli close, reducing aeration in this region.'),
    stage(1,[.190137,-2.930083,.010473],'Sınırlı genişleme','Restricted expansion',
      'Soluk alırken sağ diyafram kubbesi daha az alçalır. Sıvı iki plevra yaprağı arasında kalır ve akciğer tabanı yeterince genişleyemez.',
      'On inspiration, the right hemidiaphragm descends less. Fluid remains between the pleural layers and the lung base cannot fully expand.'),
  ],
  center:[-.34,-.099,-.74],size:[7.32,8.41],eye:[-.26,.158,1],
  build(root){
    const grids=keys.map(t=>seq(depth+1,j=>crossSection(t,j)));
    const ticks:Tick[]=[];
    thorax(root,grids,ticks);
    cavity(root,grids,ticks);
    lung(root,grids,ticks);
    const draw=play(...ticks);
    return t=>{
      let k=1;
      while(k<keys.length-1&&t>keys[k])k++;
      draw(mix(keys[k-1],keys[k],rise(t,keys[k-1],keys[k])));
    };
  },
};
