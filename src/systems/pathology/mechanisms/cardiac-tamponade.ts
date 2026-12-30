import { BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { Mechanism } from './types.ts';
import { studio, type Studio, type P, cos, sin, pi, exp, mix, lerp, ease, pulse } from './shared/g01/tissue.ts';

// Oblique frontal section. Patient's right appears on the left. The section
// crosses the AV valves and turns anteriorly to follow the LV outflow tract.
// h is a material station from ventricular apex (-1) to atrial roof (+1).
type Side = -1 | 1;
const sides:Side[]=[-1,1];
const bell=(x:number)=>exp(-x*x);
const pressure=(t:number)=>ease(t,.224,.483);
const fluid=(t:number)=>.066+.415*ease(t,.067,.294)+.192*ease(t,.252,.623);
const atrialCollapse=(t:number)=>pulse(t,.396,.492,.645)+.64*ease(t,.899,.983);
const ventricularCollapse=(t:number)=>pulse(t,.639,.744,.902);
const squeeze=(t:number)=>pulse(t,.043,.139,.225)+pulse(t,.392,.584,.736)+.92*ease(t,.889,1);
const outflow=(t:number)=>pulse(t,.067,.115,.161)+pulse(t,.431,.54,.628)+ease(t,.919,.988);
const inflow=(t:number)=>1-ease(t,.006,.053)+pulse(t,.166,.254,.403)+pulse(t,.65,.777,.9);

// Reuse the longitudinal profile at each material latitude. Pressure, valve
// excursion and contraction vary with the pose, not with the angular sample.
function cycle(t:number) {
  return {t,p:pressure(t),beat:squeeze(t),ra:atrialCollapse(t),rv:ventricularCollapse(t),
    filling:inflow(t),ejection:outflow(t),gap:fluid(t),expansion:ease(t,.06,.37)};
}
function profile(h:number) {
  const u=Math.max(-h,0),v=Math.max(0,h);
  const c=Math.sqrt(Math.max(0,1-h*h)),low=ease(u,0,.32),high=ease(v,0,.27);
  const center=1.05*u*u-.224*v;
  const broad=2.43+.28*sin(pi*u)+.22*sin(pi*v)-.252*bell(h/.11);
  const divider=.786*u*u-.128*sin(pi*u)-.05*v;
  const reflect=1-ease(v,.54,.85);
  const taper=(a:number,b:number,d:number)=>(1-ease(u,a-.254,a))*(1-ease(v,b,d));
  const chamber=()=>({free:0,mid:0,half:0,inner:0,septal:0,back:0});
  const row={y:0,center,depth:0,right:0,left:0,ra:chamber(),la:chamber(),sacY:0,sacR:0,sacDepth:0,reflect};
  return {time:-1,row,u,v,c,low,high,center,broad,divider,reflect,
    indentationA:bell((v-.411)/.216)*high,indentationV:bell((u-.304)/.206)*low,
    taperR:taper(.833,.61,.92),taperL:taper(.937,.65,.934),apex:ease(u,.75,1),groove:bell(h/.12)};
}
type Profile=ReturnType<typeof profile>;
type Section=Profile['row'];
function chamber(a:Profile,side:Side,beat:number,septum:number) {
  const {row,divider,low,high,center,c}=a;
  const systemic=side===1,wall=systemic?row.la:row.ra;
  const free=systemic?row.left:row.right;
  const muscle=systemic?.341+.163*low+.158*beat*low-.18*high:.184+.067*beat*low-.064*high;
  const medial=divider+side*septum;
  const available=Math.max(.003,(free-medial)*side-muscle);
  const taper=systemic?a.taperL:a.taperR;
  const mid=mix(center,medial+side*.5*available,Math.min(1,c*3));
  const half=.5*available*taper;
  wall.free=free;wall.mid=mid;wall.half=half;wall.inner=mid+side*half;
  wall.septal=mid-side*half;
  wall.back=Math.min(row.depth*.78,Math.sqrt(half)*1.086)*Math.sqrt(taper);
}
function station(a:Profile,phase:ReturnType<typeof cycle>) {
  if(a.time===phase.t)return a.row;
  a.time=phase.t;
  const {row,u,v,c,low,high,center,broad,reflect}=a,{beat,p}=phase;
  row.y=.475+2.31*v-u*(3.79-.278*beat-.093*p);
  const volumeLoss=.16*p+(.142+.082*low)*beat*low;
  const ra=1.24*phase.ra*a.indentationA,rv=1.21*phase.rv*a.indentationV;
  row.right=center-broad*c+c*(volumeLoss+ra+rv);
  row.left=center+broad*c-c*(volumeLoss+.074*high*p);
  row.depth=c*(1.86-.166*beat*low-.118*p-.173*(ra+rv));
  const septum=.106+.115*low+.088*beat*low-.051*high;
  chamber(a,-1,beat,septum);chamber(a,1,beat,septum);
  // At the great vessels the layers reflect onto one another, leaving the
  // pedicle open. The fluid cut shares its inner boundary with the epicardium.
  const gap=phase.gap*reflect;
  row.sacY=row.y-(gap+.095*beat)*a.apex;
  row.sacR=(broad+gap+.204*phase.expansion*a.groove)*c;
  row.sacDepth=(1.907+gap)*c;
  return row;
}
type Sample=(h:number)=>Section;
function chamberAt(f:Section,side:Side){ return side===1?f.la:f.ra; }

// Moving sheets share topology, colours and indices with the common tissue
// builder. Accumulate the same area-weighted vertex normals on typed buffers
// once per batch, without Three's per-face vector and attribute accessors.
function updateNormals(g:BufferGeometry) {
  const p=g.attributes.position.array,n=g.attributes.normal.array,ix=g.index!.array;
  n.fill(0);
  for(let k=0;k<ix.length;k+=3){
    const a=3*ix[k],b=3*ix[k+1],c=3*ix[k+2];
    const x=p[c]-p[b],y=p[c+1]-p[b+1],z=p[c+2]-p[b+2];
    const i=p[a]-p[b],j=p[a+1]-p[b+1],l=p[a+2]-p[b+2];
    const nx=y*l-z*j,ny=z*i-x*l,nz=x*j-y*i;
    n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz;
    n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz;
    n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz;
  }
  for(let k=0;k<n.length;k+=3){
    const x=n[k],y=n[k+1],z=n[k+2];
    const d=1/(Math.sqrt(x*x+y*y+z*z)||1);
    n[k]=x*d;n[k+1]=y*d;n[k+2]=z*d;
  }
  g.attributes.normal.needsUpdate=true;
  g.attributes.position.needsUpdate=true;
  g.boundingSphere=null;g.boundingBox=null;
}

function sectionStudio(root:Studio['root']){
  const s=studio(root),build=s.sheet,changing=new Set<BufferGeometry>();
  // For each axial station the epicardium, chambers and sac are elliptical
  // arcs. Their cut margins are affine strips with a small sinusoidal relief.
  // Reconstruct all vertices analytically from three points per station.
  function section(kind:'arc'|'strip'|'edge',name:string,color:string,n:number,k:number,
                   form:Parameters<Studio['sheet']>[4],grain=.052){
    const m=build(name,color,n,k,form,false,grain);
    changing.add(m.geometry);
    const p=m.geometry.attributes.position.array;
    const factors=Array.from({length:k+1},(_,j)=>({
      f:kind==='arc'?(1-cos(pi*j/k))*.5:j/k,z:sin(pi*j/k),
    }));
    const stride=3*(n+1);
    s.drive(t=>{
      for(let i=0;i<=n;i++){
        const u=i/n,a=form(u,0,t),b=form(u,1,t),depth=kind==='edge'?0:form(u,.5,t)[2];
        for(let j=0,o=i*3;j<=k;j++,o+=stride){
          const q=factors[j];
          p[o]=mix(a[0],b[0],q.f);p[o+1]=mix(a[1],b[1],q.f);p[o+2]=kind==='edge'?mix(a[2],b[2],q.f):q.z*depth;
        }
      }
    });
    return m;
  }
  s.sheet=(name,color,n,k,form,moving=true,grain)=>{
    const m=build(name,color,n,k,form,false,grain);
    if(!moving)return m;
    changing.add(m.geometry);
    const p=m.geometry.attributes.position.array;
    s.drive(t=>{
      for(let j=0,o=0;j<=k;j++)for(let i=0;i<=n;i++,o+=3){
        const a=form(i/n,j/k,t);
        p[o]=a[0];p[o+1]=a[1];p[o+2]=a[2];
      }
    });
    return m;
  };
  // One centre and tangent per ring instead of a sample per ring vertex.
  s.sweep=(name,color,r,line,n=24,ref=[0,0,1],sides=8)=>{
    const m=build(name,color,n,sides,()=>[0,0,0],false,.018);
    const g=m.geometry,p=g.attributes.position.array;
    changing.add(g);
    const x=new Vector3(),y=new Vector3(),d=new Vector3(),h=new Vector3(...ref);
    const ring=Array.from({length:sides+1},(_,i)=>[cos(2*pi*i/sides),sin(2*pi*i/sides)]);
    const stride=3*(n+1);
    s.drive(t=>{
      for(let i=0;i<=n;i++){
        const u=i/n,c=line(u,t),a=line(Math.min(1,u+.002),t),b=line(Math.max(0,u-.002),t);
        d.set(a[0]-b[0],a[1]-b[1],a[2]-b[2]).normalize();
        x.crossVectors(d,h).normalize().multiplyScalar(typeof r==='number'?r:r(u,t));
        y.crossVectors(d,x);
        for(let j=0,o=3*i;j<=sides;j++,o+=stride){
          const q=ring[j];
          p[o]=c[0]+x.x*q[0]+y.x*q[1];
          p[o+1]=c[1]+x.y*q[0]+y.y*q[1];
          p[o+2]=c[2]+x.z*q[0]+y.z*q[1];
        }
      }
    });
    return m;
  };
  const phase=cycle(0);
  s.drive(t=>Object.assign(phase,cycle(t)));
  return {...s,section,changing,phase};
}
type SectionStudio=ReturnType<typeof sectionStudio>;

function heart(s:SectionStudio,at:Sample) {
  const n=112,latitude=(u:number)=>sin(pi*(u-.5));
  const dark=new Color('#633435');
  const epicardium=(h:number,v:number):P=>{
    const f=at(h);
    return [mix(f.right,f.left,(1+cos(pi*v))*.5),f.y,-sin(pi*v)*f.depth];
  };
  s.section('arc','Epicardial envelope','#b45543',n,30,(u,v)=>epicardium(latitude(u),v),.086);
  for(const side of sides){
    for(const atrium of [true,false]){
      const name=side<0?(atrium?'Right atrium':'Right ventricle'):(atrium?'Left atrium':'Left ventricle');
      const cavity=s.section('arc',name,side<0?'#794253':'#953e38',n/2,24,(u,v)=>{
        const f=at(latitude(.5+(atrium?.5:-.5)*u)),a=chamberAt(f,side);
        return [a.mid+a.half*cos(pi*v),f.y,-a.back*sin(pi*v)];
      },.12);
      const colors=cavity.geometry.attributes.color;
      for(let j=0;j<colors.count;j++){
        const v=Math.floor(j/(n/2+1))/30,shade=.53+.42*Math.abs(cos(pi*v));
        colors.setXYZ(j,colors.getX(j)*shade,colors.getY(j)*shade,colors.getZ(j)*shade);
      }
      cavity.material.emissive.copy(dark).multiplyScalar(.026);
    }
    const layers:[number,number,string,string][]=[
      [0,.104,'#efb591','Endocardial lining'],[.104,.83,side<0?'#ac5146':'#a04439','Myocardium'],
      [.83,.946,'#cf7255','Outer myocardium'],[.946,1,'#e8ae84','Epicardial margin'],
    ];
    for(const [a,b,color,name] of layers)s.section('strip',name,color,n,6,(u,v)=>{
      const f=at(latitude(u)),c=chamberAt(f,side);
      const border=1-ease(Math.abs(latitude(u)),side<0?.79:.885,side<0?.846:.944);
      return [mix(c.inner,c.free,mix(a===.104?a*border:a,b===.104?b*border:b,v)),f.y,.009*sin(v*pi)*border];
    },.093);
    // Delicate oblique fibres on the cut edge. They follow both compression
    // and shortening and terminate within the wall rather than the cavity.
    for(let j=0;j<(side<0?2:4);j++){
      s.sweep('Oblique myocardial fibres','#d17c5f',u=>.009*sin(pi*u),(u)=>{
        const f=at(-.86+.827*u),a=chamberAt(f,side);
        return [mix(a.inner,a.free,.235+j*.154+.046*sin(u*17+j)),f.y,.011];
      },44);
    }
    for(let j=0;j<7;j++)s.sweep('Trabeculae carneae',side<0?'#955961':'#b45547',
      u=>(.013+.05*sin(pi*u)),u=>{
        const f=at(-.748+.42*u+.022*sin(j*2.1)),a=chamberAt(f,side);
        const theta=.26+.428*j+.121*sin(j+5*u);
        return [a.mid+a.half*cos(theta),f.y,-a.back*sin(theta)+.058*sin(pi*u)];
      },23,[1,0,0]);
    const count=side<0?8:3;
    for(let i=0;i<count;i++)s.sweep(side<0?'Pectinate muscle':'Atrial fibres',
      side<0?'#94535a':'#ac4f45',u=>.034*sin(u*pi),u=>{
        const f=at(.125+.615*u),a=chamberAt(f,side);
        const q=side<0?2.84-i*.21:.34+i*.235;
        const angle=q+.129*sin(i*.55+u*4);
        return [a.mid+a.half*cos(angle),f.y,-a.back*sin(angle)+.029*sin(pi*u)];
      },20,[1,0,0]);
  }
  for(const [a,b,color] of [[0,.093,'#dda984'],[.093,.91,'#b55644'],[.91,1,'#e59c78']] as const)
    s.section('strip','Interatrial and interventricular septa',color,n,9,(u,v)=>{
      const f=at(latitude(u));
      return [mix(f.ra.septal,f.la.septal,mix(a,b,v)),f.y,.009*sin(pi*v)];
    },.109);
  // Posterior coronary vessels lie on the visceral surface, never in the blood pool.
  for(const side of sides){
    const route=(u:number,offset=0):P=>{
      const h=.068-.79*u;
      const v=side<0?.804-.187*u+offset:.188+.213*u+offset;
      return epicardium(h,v+.011*sin(7*u));
    };
    s.sweep('Epicardial coronary artery','#a23530',u=>.046*(1-.78*u),u=>route(u),48,[1,0,0]);
    s.sweep('Cardiac vein','#65506a',u=>.038*(1-.75*u),u=>route(u,.024),48,[1,0,0]);
    for(let i=0;i<4;i++)s.sweep('Myocardial branches','#963938',u=>.022*(1-u),
      u=>route(.127+i*.167+.19*u,side*.108*sin(u*1.3)),17,[1,0,0]);
  }
}


// The two curves of each half-section share the epicardial boundary.
// The fluid cut surface spans only the interval to the parietal membrane.
function pericardium(s:SectionStudio,at:Sample){
  const n=106,latitude=(u:number)=>sin(-pi/2+u*(pi/2+Math.asin(.85)));
  const edge=(u:number,v:number,q:number):P=>{
    const h=latitude(u),f=at(h),x=cos(pi*v),w=f.reflect;
    const muscle=mix(f.right,f.left,.5+.5*x);
    const shell=.085*q*Math.sqrt(1-h*h);
    const cover=f.center+(f.sacR+shell)*x;
    const thickness=.085*q*ease(-h,.712,1);
    return [mix(muscle,cover,w),f.sacY-thickness,
      -mix(f.depth,f.sacDepth+shell,w)*sin(pi*v)];
  };
  // Only the temporal phase of the two small surface waves changes.
  const rows=19,stride=n+1;
  const coeff=new Float64Array(stride*rows*5);
  for(let i=0;i<=n;i++)for(let j=0;j<rows;j++){
    const u=i/n,v=j/(rows-1),a=27*u+8*v,b=47*u-6*v;
    const k=5*(j*stride+i),h=sin(pi*v)*at(latitude(u)).reflect;
    coeff[k]=.018*h;coeff[k+1]=.009*h*sin(a);coeff[k+2]=.009*h*cos(a);
    coeff[k+3]=.005*h*sin(b);coeff[k+4]=-.005*h*cos(b);
  }
  for(const side of sides){
    const end=side<0?1:0;
    const meniscus=(u:number,v:number,t:number):P=>{
      const f=at(latitude(u)),a=edge(u,end,0);
      const wave=.009*sin(27*u+8*v+t*9)+.005*sin(u*47-v*6-t*7);
      return [mix(side<0?f.right:f.left,a[0],v),mix(f.y,a[1],v),(.018+wave)*sin(pi*v)*f.reflect];
    };
    const liquid=s.sheet('Pericardial fluid','#65a7ac',n,18,meniscus,false,.012);
    s.changing.add(liquid.geometry);
    const pos=liquid.geometry.attributes.position.array;
    s.drive(t=>{
      const c9=cos(t*9),s9=sin(t*9),c7=cos(t*7),s7=sin(t*7);
      for(let i=0;i<=n;i++){
        const f=at(latitude(i/n)),x=side<0?f.right:f.left,b=edge(i/n,end,0);
        for(let j=0,l=i;j<rows;j++,l+=stride){
          const v=j/(rows-1),k=5*l;
          pos[3*l]=mix(x,b[0],v);pos[3*l+1]=mix(f.y,b[1],v);
          pos[3*l+2]=coeff[k]+coeff[k+1]*c9+coeff[k+2]*s9+coeff[k+3]*c7+coeff[k+4]*s7;
        }
      }
    });
    liquid.material.roughness=.21;
    const color=liquid.geometry.attributes.color;
    for(let i=0;i<color.count;i++){
      const v=Math.floor(i/(n+1))/18;
      const f=.44+.52*sin(pi*v)**.66+.16*bell((v-.84)/.08)+.024*sin(47*(i%(n+1))/n);
      color.setXYZ(i,f*.79,f,f*1.02);
    }
    for(const v of [.13,.825])s.sweep('Fluid meniscus','#9ecbc6',
      u=>.009*at(latitude(u)).reflect,(u,t)=>meniscus(u,v,t),76);
    for(const [a,b,c] of [[0,.23,'#e4d5ae'],[.23,.78,'#c39a7c'],[.78,1,'#f4d6ad']] as const){
      s.section('edge','Parietal and fibrous pericardium',c,n,4,(u,v)=>edge(u,end,mix(a,b,v)));
    }
  }
  const sac=s.section('arc','Fibrous pericardial sac','#d0a489',n,30,(u,v)=>edge(u,v,1),.088);
  // Translucent back wall preserves the view of subepicardial vessels on rotation.
  sac.material.transparent=true;sac.material.opacity=.44;sac.material.depthWrite=false;
  sac.material.forceSinglePass=true;
  for(let j=0;j<7;j++)s.sweep('Pericardial collagen','#d8b399',
    u=>.009*sin(pi*u),u=>edge(u,.118+.122*j+.023*sin(u*6+j*.675),1),44,[0,0,1]);
}

function atrioventricular(s:SectionStudio,at:Sample,side:Side){
  const left=side>0;
  function hinge(){
    const a=chamberAt(at(0),side);
    const l=left?.764:a.inner, r=left?a.inner:a.septal;
    return {l,r,mid:mix(l,r,left?.57:.51),y:at(0).y};
  }
  // The tricuspid subvalvular apparatus follows the indented free wall.
  // Limit excursion against the local endocardial ellipse, including depth.
  function inside(p:P,clearance:number):P{
    if(left||p[1]>.475)return p;
    const h=(p[1]-.475)/(.475-at(-1).y),c=at(h).ra;
    const span=c.half*Math.sqrt(Math.max(0,1-(p[2]/c.back)**2));
    p[0]=Math.max(c.mid-span+clearance,Math.min(c.mid+span-clearance,p[0]));
    return p;
  }
  for(const sign of sides){
    const cusp=(u:number,v:number,_t:number):P=>{
      const a=hinge(),open=s.phase.filling,h=sign<0?a.l:a.r;
      const reach=mix(a.mid,h,open*.725);
      const len=left?(sign<0?.748:.585):.648;
      const y=a.y-u*(.107+open*len)+.082*sin(pi*u)*(1-open);
      return inside([mix(h,reach,u)+.049*sign*sin(u*pi)*open,y-.059*v,-(left?.71:.547)*v],.024*u);
    };
    s.sheet(left?'Mitral leaflet':'Tricuspid leaflet','#e6bb93',23,12,cusp,true,.048);
    s.sweep('Free margin','#ffe2af',.025,(u,t)=>cusp(u,0,t),24);
    const papillary=(u:number):P=>{
      const h=mix(left?-.723:-.643,left?-.374:-.351,u);
      const a=at(h),c=chamberAt(a,side);
      const f=.818-.254*u;
      return [c.mid+sign*c.half*f,a.y,-c.back*(.52-.257*u)];
    };
    s.sweep('Papillary muscle',left?'#b6604c':'#a65955',
      u=>(left?.155:.114)*(.43+.69*sin(pi*u)**.64),papillary,24,[0,0,1],14);
    for(let j=0;j<4;j++)s.sweep('Chordae tendineae','#e5ba92',.011,(u,t)=>{
      const p=lerp(papillary(1),cusp(.667+.103*j,.079+j*.129,t),u);
      p[0]+=sign*.063*sin(pi*u)*s.phase.filling;return inside(p,.027);
    },16);
  }
  // Sample the cavity at the height of each tracer so that atrial and
  // ventricular collapse move the stream together with the free wall.
  s.stream(left?'Transmitral filling':'Transtricuspid filling',left?'#f9aa82':'#a5cad9',u=>{
    const h=mix(.719,-.532,u),f=at(h),c=chamberAt(f,side);
    const x=mix(c.mid,hinge().mid,1-ease(Math.abs(h),.06,.34));
    return [x,f.y,.051];
  },15,.099,()=>s.phase.filling*(1-(left?.49:.56)*s.phase.p),t=>t*2.26,.034);
}

function vessels(s:SectionStudio,at:Sample){
  // The anterior cut turns toward the aortic root. Above the annulus the
  // far wall of the aorta remains in front of the atrial septum.
  const aorta=(u:number):P=>[.424-.539*u+.102*sin(4.6*u),at(0).y+2.976*u,.058+.56*ease(u,0,.37)];
  const width=(u:number)=>.34+.073*bell((u-.15)/.101);
  const shell=(u:number,v:number,w:number):P=>{
    const p=aorta(u),r=width(u)+.089*w;
    return [p[0]+r*cos(pi*v),p[1],p[2]-r*sin(pi*v)];
  };
  for(const h of [0,1])s.sheet('Ascending aorta',h?'#b25846':'#873430',39,21,(u,v)=>shell(u,v,h),false);
  for(const end of [0,1]){
    s.sheet('Aortic media','#da8265',39,6,(u,v)=>shell(u,end,v),false);
    s.sheet('Aortic rim','#e9ab83',21,5,(u,v)=>shell(end,u,v),false);
  }
  for(const side of sides){
    const leaflet=(u:number,v:number,_t:number):P=>{
      const q=s.phase.ejection,x=u*(.132+.042*q);
      const p=shell(x,side<0?1:0,0);
      p[0]-=side*width(x)*u*(1-.83*q);
      p[1]+=.038*sin(pi*u);p[2]-=.252*v;
      return p;
    };
    s.sheet('Aortic valve','#f1c89b',16,10,leaflet);
    s.sweep('Semilunar margin','#f9dcb1',.019,(u,t)=>leaflet(u,0,t),16);
  }
  s.stream('Stroke volume','#ffd199',u=>{
    const q=(u-.283)/.717;
    if(q>=0){const p=aorta(q);p[2]+=.042;return p;}
    const f=at(q*.85);
    return [mix(.424,f.la.mid,ease(-q,0,.39)),f.y,.102];
  },19,.109,t=>s.phase.ejection*(1-.409*ease(t,.37,.956)),t=>1.97*t-.451*ease(t,.593,1),.029);

  // Short venous inlets are seen behind the cut atrial roof.
  for(const [x,y,dx,r] of [[-1.44,2.23,-.1,.336],[1.345,2.134,.88,.221],[1.57,1.945,1.03,.187]]){
    const tube=(u:number,v:number,h:number):P=>{
      const a=2*pi*v;
      return [x+dx*u+r*h*cos(a),y+u*(dx<0?1.073:.716)-dx*r*h*cos(a),-.479+r*h*sin(a)];
    };
    for(const h of [.776,1])s.sheet('Venous inlet',h===1?'#845265':'#603444',8,25,(u,v)=>tube(u,v,h),false);
    s.sheet('Venous cut edge','#cf9485',25,3,(u,v)=>tube(1,u,mix(.776,1,v)),false);
  }
}

// Repeated chordae, muscle ridges and membrane strips share one draw per
// tissue and colour. The driver keeps writing to the same vertex arrays.
function groupSheets(s:SectionStudio) {
  type Patch=Mesh<BufferGeometry,MeshStandardMaterial>;
  const batches=new Map<string,Patch[]>();
  for(const mesh of s.root.children){
    if(!(mesh instanceof Mesh)||mesh instanceof InstancedMesh||!mesh.geometry.index
        ||!mesh.geometry.attributes.color||mesh.material.transparent)continue;
    const key=mesh.name+'-'+mesh.material.color.getHexString();
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key)!.push(mesh as Patch);
  }
  for(const patches of batches.values()){
    if(patches.length<2)continue;
    const geometry=new BufferGeometry(),index:number[]=[];
    const total=patches.reduce((n,m)=>n+m.geometry.attributes.position.count,0);
    const alloc=()=>new Float32BufferAttribute(new Float32Array(total*3),3);
    const xyz=alloc(),normals=alloc(),colors=alloc();
    let k=0;
    const ranges=patches.map(mesh=>{
      const src=mesh.geometry;
      const offset=k*3;
      colors.array.set(src.attributes.color.array,offset);
      for(const i of src.index!.array)index.push(i+k);
      k+=src.attributes.position.count;
      s.root.remove(mesh);
      return {src,offset};
    });
    geometry.setIndex(index);
    geometry.setAttribute('position',xyz);
    geometry.setAttribute('normal',normals);
    geometry.setAttribute('color',colors);
    const combined=new Mesh(geometry,patches[0].material);
    combined.name=patches[0].name;
    s.root.add(combined);
    const moving=ranges.some(({src})=>s.changing.has(src));
    for(const {src} of ranges)s.changing.delete(src);
    const fill=()=>{
      for(const {src,offset} of ranges){
        xyz.array.set(src.attributes.position.array,offset);
        if(!moving)normals.array.set(src.attributes.normal.array,offset);
      }
      xyz.needsUpdate=true;normals.needsUpdate=true;
      geometry.boundingSphere=null;geometry.boundingBox=null;
    };
    if(moving){s.drive(fill);s.changing.add(geometry);}else fill();
  }
}

export const mechanism:Mechanism={
  title:['Kardiyak tamponad','Cardiac tamponade'],
  kind:'function',
  note:[
    'Her perikard efüzyonu tamponad yapmaz. Bu eğik kesitte turkuaz alan kalbin dışındaki sıvıdır. Hızlı birikim örneğinde zaman ve akım izleri temsilidir.',
    'Not every pericardial effusion causes tamponade. Turquoise shows fluid outside the heart in this oblique section. Timing and flow traces illustrate one rapid accumulation scenario.',
  ],
  sources:[
    ['Frontiers in Pediatrics · Echocardiographic Evaluation of Pericardial Effusion and Cardiac Tamponade','https://pmc.ncbi.nlm.nih.gov/articles/PMC5401877/'],
    ['European Society of Cardiology · Pericardiocentesis in cardiac tamponade','https://www.escardio.org/communities/councils/cardiology-practice/scientific-documents-and-publications/ejournal/volume-15/Pericardiocentesis-in-cardiac-tamponade-indications-and-practical-aspects/'],
  ],
  center:[0,-.245,-.377],size:[7.42,7.95],eye:[-.081,.098,1],
  steps:[
    {at:0,point:[-1.0616,.161,.128],title:['Normal doluş','Normal filling'],
      text:['Diyastolde kan açık kapaklardan karıncıklara geçer. Kalp ile perikard kesesi arasında ince bir sıvı tabakası vardır.',
        'In diastole, blood passes through the open valves into the ventricles. A thin layer of fluid separates the heart from the pericardial sac.']},
    {at:.25,point:[-2.77,-.54,.016],title:['Hızlı sıvı birikimi','Rapid fluid accumulation'],
      text:['Sıvı perikard boşluğunda hızla birikir. Kese yeterince esneyemediğinde kalbin dışındaki basınç yükselir.',
        'Fluid collects rapidly in the pericardial space. If the sac cannot stretch fast enough, pressure around the heart rises.']},
    {at:.5,point:[-1.16,1.424,.011],title:['Sağ kulakçığa bası','Right atrial collapse'],
      text:['Karıncıklar kasılırken perikard basıncı sağ kulakçık basıncını aşabilir. İnce kulakçık duvarı içe çöker.',
        'During ventricular systole, pericardial pressure can exceed right atrial pressure. The thin atrial wall buckles inwards.']},
    {at:.75,point:[-1.025,-.646,.008],title:['Sağ karıncığa bası','Right ventricular collapse'],
      text:['Erken diyastolde sağ karıncık basıncı düşer. Serbest duvar içe çöker ve açık triküspit kapağa rağmen doluş kısıtlanır.',
        'Right ventricular pressure falls in early diastole. The free wall collapses inwards and limits filling despite the open tricuspid valve.']},
    {at:1,point:[.15627,2.24959,.68717],title:['Azalan atım hacmi','Reduced stroke volume'],
      text:['Kalp yeterince dolamayınca sol karıncık sonraki atımlarda aorta daha az kan pompalar. Kan basıncı düşebilir.',
        'With impaired filling, the left ventricle pumps less blood into the aorta on subsequent beats. Blood pressure may fall.']},
  ],
  build(root){
    const s=sectionStudio(root);
    // Cache only fixed stations seen at construction. Valve edges and
    // travelling particles request additional dynamic positions each pose.
    let building=true;
    const fixed=new Map<number,Profile>(),transient=new Map<number,Profile>();
    const at:Sample=h=>{
      let a=fixed.get(h)??transient.get(h);
      if(!a){a=profile(h);(building?fixed:transient).set(h,a);}
      return station(a,s.phase);
    };
    s.drive(()=>transient.clear());
    heart(s,at);
    pericardium(s,at);
    for(const side of sides)atrioventricular(s,at,side);
    vessels(s,at);
    groupSheets(s);
    let previous=-1;
    const pose=(t:number)=>{
      if(t===previous)return;
      s.pose(t);
      for(const g of s.changing)updateNormals(g);
      previous=t;
    };
    pose(0);building=false;
    return pose;
  },
};
