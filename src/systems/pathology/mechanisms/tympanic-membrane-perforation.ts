import * as T from 'three';
import type { Mechanism } from './types.ts';
import { add, ball, cord, flex, group, mat, patch, path, pose } from './shared/g02.ts';
import { ease, Fibres, rand, step, v, type P } from './shared/g03.ts';

// Right ear, local mm. From the external canal +X is anterior (screen
// right), +Y superior, +Z lateral. The umbo is recessed towards the cavity.
const {sin,cos,atan2,abs,exp,hypot,sqrt,PI}=Math;
const tau=2*PI, rx=4.27, ry=4.78;
const bell=(d:number)=>exp(-d*d);
const cx=-1.48,cy=-1.8; // posteroinferior pars tensa
const axisY=4.26,axisZ=-2.52;
const hinge=(x:number,y:number,z:number,a:number):P=>[
  x,axisY+(y-axisY)*cos(a)-(z-axisZ)*sin(a),
  axisZ+(z-axisZ)*cos(a)+(y-axisY)*sin(a),
];
const handleX=(y:number)=>.347*(y+.38)-.09*bell((y-1.22)/.92);
const surface=(x:number,y:number)=>{
  const margin=1-ease(.77,1,hypot(x/rx,y/ry));
  const d=hypot(x/rx,(y+.38)/ry);
  const ridge=bell((x-handleX(y))/.48)*ease(.05,2.68,y)*(1-ease(3.05,4.5,y));
  return -1.81*exp(-2.15*d)*(1-ease(.64,1,hypot(x/rx,y/ry)))+
    margin*(.35*ridge+.06*sin(2*x-y)*d)+.054*y-.042*x;
};
const rim=(a:number)=>surface(rx*cos(a),ry*sin(a));
const states=[0,1,2,3,4,5];
const rotations=[0,.219,.079,0,.074,.074];

function bend(x:number,y:number,z:number,k:number):P{
  const r=hypot(x/rx,y/ry);
  const f=1-ease(.42,1,r);
  const grip=bell((x-handleX(y))/.53)*ease(-.9,-.28,y)*(1-ease(3.15,4.6,y))*(1-ease(.85,.99999,r));
  const angle=rotations[k]*Math.max(grip,f);
  const p=hinge(x,y,z,angle);
  // Air on the canal side bends the free membrane medially. The annulus
  // stays seated and the manubrium constrains the membrane along its length.
  p[2]-=1.56*angle*(1-grip)*ease(.08,.5,r);
  return p;
}

// Ordinary sound, then a single pressure transient, then the same sound
// at the perforated drum. Motion is deliberately enlarged and slowed.
function timing(t:number){
  const load=ease(.126,.25,t);
  const split=ease(.276,.5,t);
  const loss=ease(.50,.75,t);
  const drive=sin(tau*(t*9.3+.11));
  const normal=(1-ease(.095,.15,t))*drive;
  const reduced=.34*ease(.75,.8,t)*drive;
  const poseIndex=load+split+loss;
  const angle=.219*(load-split)+.079*(split-loss)+.074*(normal+reduced);
  return {load,split,loss,poseIndex,normal,reduced,angle};
}
type Time=ReturnType<typeof timing>;
function animate(mesh:T.Mesh,select:(p:number)=>void){
  const weights=mesh.morphTargetInfluences!;
  return (s:Time)=>{
    select(s.poseIndex);
    weights[3]=s.normal;
    weights[2]-=s.reduced;
    weights[4]=s.reduced;
  };
}

// Polar grid about the wound. Its inner boundary collapses to one material
// point when intact, opens into an oblique slit, then retracts unevenly.
// No painted hole or mask. The outer boundary stays on the annulus.
const spokes=176, rows=55;
function radial(i:number){
  const a=tau*i/spokes,dx=cos(a),dy=sin(a);
  const b=dx*cx/(rx*rx)+dy*cy/(ry*ry),g=(dx/rx)**2+(dy/ry)**2;
  const edge=(sqrt(b*b+g*(1-(cx/rx)**2-(cy/ry)**2))-b)/g;
  const local=a-.75;
  const rag=1+.12*sin(3*local+.55)+.068*sin(7*a)+.041*cos(11*a)+.029*cos(23*a-.34);
  const slit=rag/hypot(cos(local)/1.14,sin(local)/.225);
  const torn=rag/hypot(cos(local)/1.36,sin(local)/1.01);
  const fold=.12+.48*bell((a-2.25)/.52)+.24*bell((a-5.2)/.43)+.04*cos(9*a);
  return {dx,dy,edge,slit,torn,fold};
}
const rays=Array.from({length:spokes},(_,i)=>radial(i));
function point(i:number,j:number,k:number):P{
  const r=rays[i],u=(j/rows)**1.28;
  const opened=k===2 ? .55 : (k===3||k===5 ? 1 : 0);
  const inner=opened===1?r.torn:opened?r.slit:0;
  // Retract only tissue adjacent to the tear. A full radial remapping
  // would pull the conical apex away from the manubrium between poses.
  const rest=r.edge*u;
  const distance=rest+inner*Math.max(0,1-rest/Math.min(1.84,r.edge));
  const x=cx+r.dx*distance,y=cy+r.dy*distance;
  const roll=opened*r.fold*bell((distance-inner)/.38);
  return bend(x,y,surface(x,y)-roll,k);
}

function membrane(root:T.Group){
  const g=new T.BufferGeometry(),ix:number[]=[];
  const n=spokes*(rows+1);
  const attr=(k:number)=>{
    const data=new Float32Array(n*3);
    for(let j=0;j<=rows;j++)for(let i=0;i<spokes;i++)data.set(point(i,j,k),3*(j*spokes+i));
    return new T.BufferAttribute(data,3);
  };
  for(let j=0;j<rows;j++)for(let i=0;i<spokes;i++){
    const a=j*spokes+i,b=j*spokes+(i+1)%spokes;
    ix.push(a,a+spokes,b,b,a+spokes,b+spokes);
  }
  g.setAttribute('position',attr(0));g.setIndex(ix);g.computeVertexNormals();
  const m=mat(0xffffff,.5,.92);m.vertexColors=true;m.forceSinglePass=true;
  const drum=add(root,'Pars tensa and pars flaccida',g,m);
  const move=animate(drum,pose(drum,states,attr));
  const base=new T.BufferAttribute(new Float32Array(n*3),3),col=new T.BufferAttribute(new Float32Array(n*3),3);
  const c=new T.Color(),amber=new T.Color(0xd7b4a4),grey=new T.Color(0x9bb6b8),ivory=new T.Color(0xe9d6b7);
  const blood=new T.Color(0x9f3636),sore=new T.Color(0xc57460);
  const border:number[]=[];
  for(let k=0;k<n;k++){
    const p=g.attributes.position,x=p.getX(k),y=p.getY(k);
    const a=atan2(y+.38,x),r=hypot(x/rx,y/ry);
    const fibre=.045*cos(49*a+.9*sin(9*a))*ease(.08,.67,r)+.047*sin(82*r+2*sin(3*a))*ease(.57,.9,r);
    const light=bell((a+1.03)/.21)*ease(.2,.6,r)*(1-ease(.68,.87,r));
    const attic=ease(3.15,3.6,y-.32*abs(x-1.1));
    c.copy(grey).lerp(amber,.19+.64*attic+.24*ease(.7,1,r)).lerp(ivory,.54*light);
    c.multiplyScalar(.955+.073*rand(k)+fibre+.045*sin(x+y*.52));
    base.setXYZ(k,c.r,c.g,c.b);col.setXYZ(k,c.r,c.g,c.b);
    if(k<17*spokes)border.push(k);
  }
  g.setAttribute('color',col);
  // Finite thickness exposes a vascular, inward-curling torn edge.
  const lip=patch(root,'Inverted tear margin',mat(0xb2574e,.61),spokes,4,(u,w,k)=>{
    const i=Math.round(u*spokes)%spokes,b=point(i,0,k),r=rays[i];
    const f=k===2 ? .58 : (k===3||k===5 ? 1 : 0);
    return [b[0]+f*r.dx*.047*sin(PI*w),b[1]+f*r.dy*.047*sin(PI*w),b[2]-.135*f*w];
  },states);
  const edge=animate(lip.o,lip.seek);
  return (s:Time)=>{
    move(s);edge(s);lip.o.visible=s.split>.00001;
    for(const k of border){
      const j=Math.floor(k/spokes),f=(1-ease(0,16,j))**2;
      const vein=.78+.17*sin(15*k*tau/spokes)+.04*cos(k*8);
      c.fromBufferAttribute(base,k).lerp(sore,f*s.split*.72).lerp(blood,vein*(1-ease(0,6,j))*s.split);
      col.setXYZ(k,c.r,c.g,c.b);
    }
    col.needsUpdate=true;
  };
}

// The superior notch interrupts the fibrous annulus. Short anterior and
// posterior malleolar folds separate the small flaccid portion above them.
function framework(root:T.Group){
  const start=2.02,end=tau+.98;
  patch(root,'Fibrous annulus',mat(0xe4c7a3,.62),160,12,(u,w)=>{
    const a=start+(end-start)*u,f=.16+.055*sin(a*5)*sin(a*2),b=tau*w;
    return [(rx+.024+f*cos(b))*cos(a),(ry+.024+f*cos(b))*sin(a),rim(a)+.14*sin(b)];
  });
  // Open the posterior and superior canal walls for a direct view of the chain.
  const canal=patch(root,'Bony canal cut',mat(0xc29373,.79),124,32,(u,w)=>{
    const a=2.12+4.95*u,r=.14+.7*w+.082*sin(7*a+w)*w;
    return [(rx+r)*cos(a),(ry+r)*sin(a),rim(a)-.11-.29*w+.05*sin(6*a)];
  }).o;
  const attr=canal.geometry.attributes.color;
  for(let i=0;i<attr.count;i++){
    const x=i%125,y=Math.floor(i/125),s=sin(x*1.8+3*cos(.7*y))+.72*cos(y*.96+sin(3*x));
    const d=(.38+.8*ease(-1.3,.56,s))*(.94+.11*rand(i));
    attr.setXYZ(i,d,d*.94,d*.88);
  }
  patch(root,'Canal lining',mat(0xc88774,.56),116,23,(u,w)=>{
    const a=2.16+4.79*u;
    const reach=.32+1.1*ease(0,.24,u)*(1-ease(.8,1,u))+.18*sin(3*a);
    const h=w*reach,r=.132+.37*h+.067*cos(8*a)*w;
    return [(rx+r)*cos(a),(ry+r)*sin(a),rim(a)-.13+h];
  });
  // Anterior and posterior folds, plus fine vessels concentrated along the
  // annulus and manubrium. The postero-inferior wound crosses neither trunk.
  const tissue=new Fibres(),veins=new Fibres(),radials=new Fibres();
  const at=(x:number,y:number,h:number)=>v(x,y,surface(x,y)+h);
  for(const sign of [-1,1]){
    const a=sign<0?start:end;
    const fold=Array.from({length:9},(_,i)=>{
      const u=i/8;
      return at(1.18+(rx*cos(a)-1.18)*u,3.13+(ry*sin(a)-3.13)*u+.11*sin(PI*u),.033);
    });
    tissue.add(fold,.093,.04,26);
    const trunk=Array.from({length:28},(_,i)=>{
      const y=3.22-i*.127;
      return at(handleX(y)+sign*(.195+.047*sin(y*5)),y,.052);
    });
    veins.add(trunk,.054,.021,39);
  }
  for(let i=0;i<7;i++){
    const pts=Array.from({length:18},(_,j)=>{
      const a=start+(end-start)*(i+j/17)/7;
      return at(.944*rx*cos(a),.944*ry*sin(a),.025);
    });
    veins.add(pts,.027,.037,27,6);
    for(let j=0;j<4;j++){
      const a=start+(end-start)*(i+.2*j+.09)/7;
      const b=Array.from({length:7},(_,k)=>{
        const r=.944-k*(a>3.2&&a<4.9?.012:.016+.014*rand(i*9+j));
        const angle=a+.037*sin(k*.82)*sin(i+j)+.009*k;
        return at(rx*r*cos(angle),ry*r*sin(angle),.03);
      });
      veins.add(b,.022,.006,9,5);
    }
  }
  for(let i=0;i<68;i++){
    const a=i*tau/68;
    if(a>.94&&a<2.12)continue;
    const limit=a>3.04&&a<4.86?.89:.18+.11*rand(i);
    const pts=Array.from({length:13},(_,j)=>{
      const f=limit+(.93-limit)*j/12;
      return at(rx*f*cos(a),-.38*(1-f)+ry*f*sin(a),.015);
    });
    radials.add(pts,.008,.012,15,4);
  }
  const moving=([['Malleolar folds',tissue,0xe1c8b2,1],['Annular and malleolar vessels',veins,0x9f5145,1],
    ['Radial fibres',radials,0xd7d4bd,.39]] as const).map(([name,line,tone,alpha])=>{
    const mesh=line.mesh(root,mat(tone,.6,alpha));mesh.name=name;mesh.renderOrder=3;
    return animate(mesh,flex(mesh,states,bend));
  });
  return (s:Time)=>{for(const tick of moving)tick(s)};
}

// Rounded, nonuniform bone sections along an anatomical centreline.
function ossicle(host:T.Group,name:string,points:P[],radii:number[],tone:number,ratio=1){
  const centre=path(points),profile=path(radii.map((r,i)=>[i,r,0]));
  const frames=centre.computeFrenetFrames(36,false);
  const axis=Array.from({length:37},(_,i)=>centre.getPointAt(i/36));
  return patch(host,name,mat(tone,.56),36,18,(u,w)=>{
    const j=Math.round(u*36),a=tau*w;
    const r=Math.max(0,profile.getPoint(centre.getUtoTmapping(u,0)).y)*(1+.051*cos(3*a+u)+.038*sin(8*u+a));
    return axis[j].clone().addScaledVector(frames.normals[j],r*cos(a)).addScaledVector(frames.binormals[j],ratio*r*sin(a)).toArray();
  }).o;
}

const contact:P=[-2.32,1.49,-3.68];
const base:P=[-2.36,1.44,-6.45];
function chain(root:T.Group){
  const linked=group(root,'Malleus and incus');
  const bone=0xf4d39f,tip=0xffe0ad;
  const stalk:P[]=Array.from({length:11},(_,i)=>{
    const y=-.38+.353*i,x=handleX(y);
    return [x,y,surface(x,y)-.082];
  });
  ossicle(linked,'Manubrium',stalk,[.15,.202,.18,.158,.16,.176,.19,.21,.232,.27,.295],tip,1.12);
  ball(linked,'Umbo',mat(tip,.46),stalk[0],[.258,.275,.176]);
  ball(linked,'Lateral process',mat(0xffe0b5),stalk[10],[.36,.39,.29]);
  ossicle(linked,'Malleus head and neck',[
    stalk[10],[1.15,3.45,-.62],[1.12,3.9,-1.21],[1.05,4.57,-1.84],
    [.91,5.13,-2.11],[.65,5.6,-2.36],[.46,6,-2.46],[.41,6.46,-2.44]],
    [.22,.34,.43,.58,.84,1.02,.86,0],bone,1.12);
  ball(linked,'Head of malleus',mat(bone),[.69,5.63,-2.36],[.89,.865,.85]);
  ossicle(linked,'Anterior process',[[1.03,4,-1.35],[1.7,4.03,-1.41],[2.49,4.13,-1.59]],[.25,.17,0],bone);
  ball(linked,'Incudomalleolar joint',mat(0xc79d7d),[-.19,5.46,-2.46],[.37,.67,.65]);
  ossicle(linked,'Incus body and short process',[
    [.03,5.53,-2.59],[-.68,5.49,-2.74],[-1.31,5.29,-2.86],[-2.24,5.01,-2.94],[-3.41,4.76,-2.77]],
    [.36,.94,.99,.53,.08],0xe5be8a,.95);
  ball(linked,'Body of incus',mat(0xe5be8a),[-1.23,5.25,-2.86],[.95,.97,.94]);
  ossicle(linked,'Long process of incus',[
    [-1.19,5.13,-2.81],[-1.57,4.61,-2.87],[-1.89,3.48,-3],[-2.14,2.31,-3.16],
    [-2.29,1.52,-3.24],contact],[.61,.53,.34,.25,.18,.16],bone);
  ball(linked,'Lenticular process',mat(0xe1b78c),contact,[.29,.255,.19]);
  const stirrup=group(root,'Stapes');
  ball(stirrup,'Head of stapes',mat(bone),[-2.32,1.49,-3.94],[.335,.32,.32]);
  for(const s of [-1,1]){
    ossicle(stirrup,s<0?'Posterior crus':'Anterior crus',[
      [-2.32,1.49,-4.04],[-2.32+s*.41,1.47,-4.47],[-2.32+s*(s<0?.98:.84),1.45,-5.09],
      [-2.36+s*1.13,1.44,-5.96],[-2.36+s*1.18,1.44,-6.45]],
      [.205,.166,s<0?.16:.126,.14,.18],tip,.87);
  }
  ball(stirrup,'Stapes footplate',mat(bone),base,[1.49,.67,.15]);
  // Rotate around the common anterior-to-posterior axis. The stapes head
  // stays at the lenticular process as the footplate moves in its ligament.
  const pivot=v(0,axisY,axisZ),joint=v(...contact);
  return (s:Time)=>{
    linked.rotation.x=s.angle;
    linked.position.copy(pivot).applyQuaternion(linked.quaternion).negate().add(pivot);
    stirrup.position.copy(joint).applyQuaternion(linked.quaternion).add(linked.position).sub(joint);
  };
}

function wall(root:T.Group){
  // The annular ligament spans from the moving footplate to a stationary
  // osseous margin. The medial wall is cut away above the oval window.
  const ring=patch(root,'Stapedial annular ligament',mat(0xb79170,.68),68,6,(u,w,k)=>{
    const p=hinge(...contact,rotations[k]),a=tau*u;
    return [
      base[0]+(1.41+.32*w)*cos(a),
      base[1]+(.59+.34*w)*sin(a)+(p[1]-contact[1])*(1-w),
      base[2]+(p[2]-contact[2])*(1-w)-.085*sin(PI*w),
    ];
  },states);
  // Form the promontory, round-window recess and the bony margin of the
  // oval window on one continuous surface. Leave the oval aperture open.
  const lining=patch(root,'Medial tympanic wall',mat(0xffffff,.63),124,45,(u,w)=>{
    const a=tau*u,dx=1.67*cos(a),dy=.872*sin(a);
    const x0=base[0]+.38,y0=base[1]+1.24;
    const A=dx*dx/21.4+dy*dy/20.98,B=dx*x0/21.4+dy*y0/20.98;
    const length=(sqrt(B*B+A*(1-x0*x0/21.4-y0*y0/20.98))-B)/A;
    const r=1+w*(length-1);
    const x=base[0]+r*dx,y=base[1]+r*dy;
    const d=hypot((x+2.11)/.85,(y+1.18)/.55);
    const mound=1.91*bell((x-.1)/2.9)*bell((y+1.66)/2.35);
    const ledge=.28*bell((d-1.03)/.37)*ease(-1.45,-.5,y);
    const z=base[2]-.15*ease(0,.29,w)+ease(0,.34,w)*(mound+ledge-.57*bell(d/.82)
      +.11*sin(4*a)*w+.16*sin(x+y+1.1))-.35*ease(.84,1,w);
    return [x,y,z];
  }).o;
  const shade=lining.geometry.attributes.color,p=lining.geometry.attributes.position;
  const niche=new T.Color(0x402b30),background=new T.Color(0x834943),bony=new T.Color(0xbf8964),paint=new T.Color();
  for(let i=0;i<shade.count;i++){
    const x=p.getX(i),y=p.getY(i),d=hypot((x+2.11)/.85,(y+1.18)/.55);
    const border=hypot((x-base[0])/1.67,(y-base[1])/.872);
    paint.copy(background).lerp(bony,1-ease(1,1.42,border)).lerp(niche,1-ease(.58,1.16,d));
    paint.multiplyScalar(.81+.18*rand(i)+.071*sin(x*3-y*4)+.046*cos(x*13+y));
    shade.setXYZ(i,paint.r,paint.g,paint.b);
  }
  // Inferior tympanic sulcus in profile, leaving a posterior viewing window.
  patch(root,'Hypotympanum',mat(0x9b5d50,.68),75,17,(u,w)=>{
    const a=3.98+2.29*u,h=sin(w*PI);
    return [rx*cos(a)*(1-.11*w)+.15*w,ry*sin(a)*(1-.28*w)-w*1.54,
      rim(a)-.12-6.4*w+.14*h*sin(13*a)];
  });
  return animate(ring.o,ring.seek);
}

// Air pressure is invisible. Sparse curved wavefronts in the exposed canal
// encode incident pressure only. Their spacing and speed are illustrative.
function waves(root:T.Group){
  const bands=Array.from({length:3},(_,j)=>{
    const m=mat(0xe7cf91,.67,.3);
    const wave=patch(root,'Incident pressure '+j,m,74,10,(u,w)=>{
      const a=3.15+3.56*u,r=2.11+1.54*w;
      return [r*cos(a),r*sin(a),-.42*cos(a)+.34*sin(PI*w)-.6*w];
    }).o;
    // Feather the wavefront on all four sides so it reads as a pressure
    // variation in air rather than a hard structure attached to the canal.
    const n=wave.geometry.attributes.position.count;
    const tint=new T.BufferAttribute(new Float32Array(n*4),4);
    for(let i=0;i<n;i++){
      const u=(i%75)/74,w=Math.floor(i/75)/10;
      const amp=ease(0,.24,u)*(1-ease(.72,1,u))*sin(w*PI)**2;
      tint.setXYZW(i,1,1,1,amp);
    }
    wave.geometry.setAttribute('color',tint);
    m.forceSinglePass=true;wave.renderOrder=5+j;
    return wave;
  });
  const neutral=new T.Color(0xa3d2cf),strong=new T.Color(0xffc090);
  return (t:number,s:Time)=>{
    const strike=s.load*(1-s.split);
    const level=.27*(1-ease(.105,.165,t)+ease(.76,.81,t))+.66*strike;
    for(let i=0;i<bands.length;i++){
      const band=bands[i],phase=(9.3*t+(i+.27)/3)%1;
      const z=(1-phase)*3.68;
      band.position.z=z+.51;
      band.scale.setScalar(1-.16*phase);
      band.material.color.copy(neutral).lerp(strong,strike);
      band.material.opacity=level*ease(0,.12,phase)*(1-ease(.8,1,phase));
      band.visible=band.material.opacity>.001;
    }
  };
}

export const mechanism:Mechanism={
  title:['Sağ kulak zarında travmatik yırtık','Traumatic perforation of the right eardrum'],
  kind:'change',eye:[0,0,1],center:[-1.02,.66,-1.1],size:[15.6,12.86],
  note:[
    'Sağ kulağın temsili kesiti. Dalgalar sesi ve basınç darbesini gösterir. Titreşimler büyütülüp yavaşlatılmıştır. İşitme kaybının derecesi ve iyileşme kişiden kişiye değişir.',
    'Illustrative cutaway of the right ear. Waves represent incident sound and the pressure pulse. Movement is amplified and slowed. Hearing loss and recovery vary among individuals.',
  ],
  sources:[
    ['MSD Manual Professional · Traumatic perforation of the tympanic membrane','https://www.msdmanuals.com/professional/ear%2C-nose%2C-and-throat-disorders/middle-ear-and-tympanic-membrane-disorders/traumatic-perforation-of-the-tympanic-membrane'],
    ['University of Wisconsin–Madison · Tympanic membrane anatomy','https://www.pediatrics.wisc.edu/education/acute-otitis-media/tympanic-membrane-anatomy/'],
    ['Brazilian Journal of Otorhinolaryngology · Inverted or everted edges of traumatic perforations','https://pmc.ncbi.nlm.nih.gov/articles/PMC9442902/'],
    ['Journal of Anatomy · Anatomy of the auditory ossicles','https://pmc.ncbi.nlm.nih.gov/articles/PMC4111926/'],
    ['Mehta et al. · Determinants of hearing loss in perforations of the tympanic membrane','https://pmc.ncbi.nlm.nih.gov/articles/PMC2918411/'],
  ],
  steps:[
    step(0,[-.53,-.21,-1.946539],'Sağlam zar ve umbo','Intact drum and umbo',
      'Dış kulak yolundan bakıldığında zar içbükeydir. Çevresini annulus adı verilen lifli halka tutar. Çekiç sapının ucundaki umbo, zarın en derin noktasıdır.',
      'Seen from the ear canal, the drum is concave. A fibrous ring, the annulus, anchors its edge. The umbo at the tip of the malleus handle is its deepest point.'),
    step(.25,[1.2,-1.15,-3.06975],'Ani basınç farkı','Sudden pressure difference',
      'Bu örnekte dış kulak yolundaki basınç aniden artar. Orta kulaktaki basınç eşitlenemeden zar içeri doğru esner ve gergin bölümü olan pars tensa zorlanır.',
      'In this example ear canal pressure rises abruptly. Before middle ear pressure can equalise, the drum bows inwards and its taut portion, the pars tensa, comes under strain.'),
    step(.5,[-1.928432,-1.738391,-1.55771],'Pars tensada yarık','A slit in the pars tensa',
      'Zarın arka alt bölümünde eğik bir yarık açılır. Yırtık bu örnekte lifli halkaya ya da çekiç sapına ulaşmaz.',
      'An oblique slit opens in the posteroinferior part of the drum. In this example it stops short of the annulus and the malleus handle.'),
    step(.75,[-2.48,-1.15,-.720495],'Kenarlar içe kıvrılır','Edges turn inwards',
      'Yırtığın düzensiz kenarları ayrılıp orta kulağa doğru kıvrılır. Açıklığın arkasında orta kulak boşluğu görülür. Kemikçikler birbirine bağlı kalır.',
      'The uneven margins separate and curl into the middle ear. The opening exposes the middle ear cavity. The ossicles remain connected.'),
    step(1,[-3.8,3.04,-.160216],'Ses iletimi azalabilir','Sound transmission may decrease',
      'Açıklık, sesin zarın iki yanında oluşturduğu basınç farkını azaltabilir. Aynı sesle çekiç, örs ve üzenginin hareketi bu örnekte daha küçüktür.',
      'The opening can reduce the sound pressure difference across the drum. In this example the same sound drives smaller movements of the malleus, incus and stapes.'),
  ],
  build(root){
    const ear=group(root,'Right ear');
    const drum=membrane(ear),support=framework(ear),ossicles=chain(ear),ligament=wall(ear),air=waves(ear);
    return t=>{
      const s=timing(t);
      ear.rotation.set(.145+.17*s.load-.13*s.loss+.285*ease(.764,.947,t),
        .265+.415*s.load-.435*s.split-.08*s.loss+.605*ease(.764,.947,t),0,'YXZ');
      drum(s);support(s);ossicles(s);ligament(s);air(t,s);
    };
  },
};
