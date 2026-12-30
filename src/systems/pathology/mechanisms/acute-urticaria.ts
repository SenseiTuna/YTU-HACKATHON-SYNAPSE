import type { Mechanism } from './types.ts';
import * as T from 'three';
import { type P, ball, bell, cable, cloud, cos, curve, lerp, noise, ramp, sheet, sin, TAU, tint } from './shared/g06.ts';

type Pose = (t:number)=>void;

// This is one section through the same wheal throughout the sequence.
// Resolve mediator effects, permeability and retained fluid at different rates.
const release=(t:number)=>ramp(t,.025,.295);
const dilation=(t:number)=>ramp(t,.13,.5)*(1-ramp(t,.76,.985));
const oedema=(t:number)=>ramp(t,.265,.735)*(1-ramp(t,.765,1));
const itch=(t:number)=>ramp(t,.34,.69)*(1-ramp(t,.765,.94));
const extent=3.1;
const face=(x:number)=>-.145-.012*x*x+.018*sin(3.6*x);
const junction=(x:number,z:number)=>.443+.065*sin(8*x+2*z)+.034*sin(15*x-4*z);
const surface=(x:number,z:number)=>.805+.026*sin(4*x+1.3*z)+.015*cos(9*z-5*x)
  +.009*sin(34*x+8*z)*cos(19*z-12*x)+.005*cos(49*x+27*z);
const floor=(x:number,z:number)=>-1.56+.048*sin(3.9*x+z)+.026*cos(8*x+4*z);
function radial(x:number,z:number){
  return Math.hypot((x+.04+.12*sin(z*3))/1.76,(z+.58+.1*sin(x*2))/1.48);
}
function displacement(x:number,y:number,z:number){
  const r=radial(x,z);
  return .965*(1-ramp(r,.13,1.22))*ramp(y,-.89,.34);
}
function sectionZ(x:number,v:number){return face(x)-2.42*v}
function sectionX(u:number,v:number){
  return extent*(2*u-1)*(1-.025*v-.104*v**4+.008*sin(4*v));
}

// Continuous upper and lower surfaces and a perimeter with shared boundary
// coordinates. Under expansion the epidermis translates as an intact layer.
// Only the dermal matrix beneath it widens.
function tissue(root:T.Group,poses:Pose[]){
  const nx=118,nz=42;
  const perimeter=2*(nx+nz);
  function panel(name:string,n:number,m:number,layer:'skin'|'cut'|'base'){
    const {obj}=sheet(root,0xffffff,n,m,(u,v,_t,p)=>{
      let a=u,b=v;
      if(layer==='cut'){
        const k=u*perimeter;
        if(k<=nx){a=k/nx;b=0}
        else if(k<=nx+nz){a=1;b=(k-nx)/nz}
        else if(k<=2*nx+nz){a=1-(k-nx-nz)/nx;b=1}
        else {a=0;b=(perimeter-k)/nz}
      }
      const x=sectionX(a,b),z=sectionZ(x,b),low=floor(x,z),high=surface(x,z);
      const basal=junction(x,z),cornified=high-.067;
      const y=layer==='skin'?high:layer==='base'?low:v<=.72?lerp(low,basal,v/.72)
        :v<=.94?lerp(basal,cornified,(v-.72)/.22):lerp(cornified,high,(v-.94)/.06);
      p.set(x,y,z);
    });
    obj.name=name;
    const g=obj.geometry,pos=g.attributes.position as T.BufferAttribute;
    const colors=new T.BufferAttribute(new Float32Array(pos.count*3),3).setUsage(T.DynamicDrawUsage);
    g.setAttribute('color',colors);
    obj.material.vertexColors=true;obj.material.roughness=.72;
    const original=new Float32Array(pos.count),lift=new Float32Array(pos.count);
    const base=new Float32Array(pos.count*3),red=base.slice(),swollen=base.slice();
    const c=new T.Color(),pink=new T.Color(0xb63f39),pale=new T.Color(0xf4c5a0);
    const fluid=new T.Color(0xaec2bb);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const r=radial(x,z),h=y-junction(x,z),d=surface(x,z)-y;
      original[i]=y;lift[i]=displacement(x,y,z);
      const grain=.024*sin(29*x+36*y+7*z)+.029*sin(53*z+11*x)+.025*sin(64*x+4*y-21*z);
      if(d<.065)c.setHex(layer==='skin'?0xcf916e:0xe6b68b);
      else if(h>-.003)c.setHex(h<.065?0x915351:0xbd7763);
      else c.setHex(0xbb7866).lerp(pale,.15+.15*sin(13*y+sin(3*x+z)));
      c.multiplyScalar(1+grain).toArray(base,3*i);
      const flare=bell((r-.84)/.43)*.9*ramp(y,-1,.48);
      c.lerp(pink,flare).toArray(red,3*i);
      if(h<-.006)c.lerp(fluid,.83*lift[i]*ramp(y,-.85,-.05));
      else c.lerp(pale,(1-ramp(r,.24,.82))*(d<.065?.88:.39));
      c.toArray(swollen,3*i);
    }
    poses.push(t=>{
      const w=oedema(t),v=dilation(t);
      for(let i=0;i<pos.count;i++)pos.setY(i,original[i]+w*lift[i]);
      for(let i=0;i<base.length;i++)colors.array[i]=lerp(base[i],red[i],v)+w*(swollen[i]-red[i]);
      pos.needsUpdate=true;colors.needsUpdate=true;g.computeVertexNormals();
    });
  }
  panel('Continuous epidermal surface',nx,nz,'skin');
  panel('Dermis and epidermis in section',perimeter,50,'cut');
  panel('Deep cut surface',nx,nz,'base');

  // Nuclei in the viable epidermis follow the undulating basal boundary.
  const cells=cloud(root,3*66,0x8f514d,10);
  cells.inst.name='Epidermal nuclei';
  const nuclei=Array.from({length:198},(_,i)=>{
    const row=Math.floor(i/66);
    const x=-3.03+6.06*(i%66)/65+.02*sin(13*i),z=face(x);
    const y=lerp(junction(x,z),surface(x,z)-.067,[.17,.48,.76][row]);
    cells.shade(i,[0xedc1b1,0xffdfcc,0xffedde][row]);
    return {x,y,z,dy:displacement(x,y,z),row};
  });
  poses.push(t=>{
    const k=oedema(t);
    nuclei.forEach(({x,y,z,dy,row},i)=>cells.put(i,x,y+dy*k,z+.004,.029+.004*row,.037-.009*row,.016,.29*sin(i*2)));
    cells.end();
  });

  // Short oblique fibre bundles make interstitial separation readable
  // without creating a blister cavity or a liquid layer under the skin.
  const fibres=cloud(root,328,0xf1c8a8,9);
  fibres.inst.name='Superficial dermal collagen';
  const collagen=Array.from({length:328},(_,i)=>{
    const x=5.88*(noise(5*i+1)-.5),z=face(x),y=-1.4+1.67*noise(5*i+3);
    fibres.shade(i,[0xe2b99c,0xffeed1,0xe0b29c,0xeed4c0][i%4]);
    return {x,y,z,dy:displacement(x,y,z),tilt:.18*sin(5*x+7*y)+.16*cos(i),len:.059+.099*noise(5*i+2)};
  });
  poses.push(t=>{
    const w=oedema(t);
    collagen.forEach(({x,y,z,dy,tilt,len},i)=>{
      fibres.put(i,x,y+w*dy,z+.009,len,.012+.006*noise(i),.008,tilt-w*dy*.48*x);
    });
    fibres.end();
  });
}

// The section plane exposes the near side of the superficial plexus.
// Capillary loops return to the venule. Only plasma crosses its wall.
function vein(u:number,t:number,p:T.Vector3){
  const x=lerp(-1.69,3.095,u),z=face(x);
  const y=-.605+.104*cos(2.33*x+.5)-.078*x;
  p.set(x,y+displacement(x,y,z)*oedema(t),z+.072);
}
function microcirculation(root:T.Group,poses:Pose[]){
  const radius=(u:number,t:number)=>.086+.049*u+.077*dilation(t);
  const wall=cable(root,0x9b4147,vein,radius,72,18,.69,undefined,[0,0,1]);
  wall.obj.name='Postcapillary venule';
  wall.obj.material.side=T.FrontSide;
  const blood=cable(root,0x833344,vein,(u,t)=>radius(u,t)*.67,72,14,1,undefined,[0,0,1]);
  blood.obj.name='Venular lumen';
  poses.push(t=>{
    wall.update(t);blood.update(t);
    tint(wall.obj,0x983f49,0xb83c37,dilation(t));
  });
  const p=new T.Vector3();
  function loop(through:P[],end:number){
    vein(end,0,p);
    const line=curve([...through,[p.x,p.y,0]]);
    const cap=cable(root,0xac4642,(u,t,v)=>{
      line(u,t,v);
      v.z=face(v.x)+.072;v.y+=displacement(v.x,v.y,v.z-.072)*oedema(t);
    },(u,t)=>(.039+.046*ramp(u,.65,1)+.026*(1-ramp(u,0,.32)))*(1+.43*dilation(t)),
    58,12,1,undefined,[0,0,1]);
    cap.obj.name='Papillary capillary loop';
    poses.push(t=>{cap.update(t);tint(cap.obj,0x9e3c3d,0xc23229,dilation(t))});
  }
  loop([[-3.095,-.67,0],[-2.65,-.46,0],[-2.4,.18,0],[-2.23,.261,0],[-2.08,.093,0],[-1.93,-.45,0]],0);
  loop([[3.095,-.34,0],[2.7,-.22,0],[2.34,.217,0],[2.15,.238,0],[1.96,-.09,0],[1.83,-.49,0]],.692);

  const cells=cloud(root,22,0xd74d3c,14);
  cells.inst.name='Intravascular red cells';
  const efflux=cloud(root,44,0x85c3cc,12);
  efflux.inst.name='Plasma crossing the venular wall';
  poses.push(t=>{
    for(let i=0;i<22;i++){
      const u=(i/22+.42*t+.06*ramp(t,.17,.76))%1;
      vein(u,t,p);
      const s=radius(u,t);
      const r=Math.min(.069,.65*s)*ramp(u,0,.033)*(1-ramp(u,.968,1));
      cells.put(i,p.x,p.y+.20*s*sin(i*2),p.z+.54*s,r,.59*r,.46*r,.44*cos(i));
    }
    const leak=ramp(t,.265,.42)*(1-ramp(t,.68,.88));
    for(let i=0;i<44;i++){
      const u=.062+.52*noise(i+145);
      vein(u,t,p);
      const travel=(noise(22+i)+t*2.26)%1;
      const s=radius(u,t);
      const r=.043*leak*ramp(travel,0,.14)*(1-ramp(travel,.7,1));
      const drift=travel*(.46+.54*noise(i+16))*(.54+.65*oedema(t));
      const x=p.x+.42*travel*sin(i*4);
      efflux.put(i,x,p.y+s*.72+drift,face(x)+.151,r,r*1.33,r,.42*sin(i*4));
    }
    cells.end();efflux.end();
  });
}

function sensory(root:T.Group,poses:Pose[]){
  // A continuous afferent with unencapsulated terminal branches.
  const fork:P=[.88,-.096,0];
  const branches:P[][]=[
    [[1.59,-1.366,0],[1.45,-1.15,0],[1.23,-.94,0],[1.11,-.52,0],fork],
    [fork,[.67,.035,0],[.61,.217,0],[.36,.353,0],[.24,.448,0]],
    [fork,[1.04,.036,0],[1.3,.164,0],[1.335,.315,0]],
    [[.61,.217,0],[.69,.349,0],[.64,.437,0]],
  ];
  const flash=cloud(root,3,0xffcd68,16);
  flash.inst.name='Sensory activity';
  const axes=branches.map((pts,i)=>{
    const path=curve(pts);
    const axis=(u:number,t:number,p:T.Vector3)=>{
      path(u,t,p);
      const z=face(p.x);
      p.y+=oedema(t)*displacement(p.x,p.y,z);
      p.z=z+.146+.193*(1-ramp(p.y,-.85,-.32));
    };
    const fibre=cable(root,0xd7a04b,axis,u=>i===0?.057-.016*u:.042-.031*u,32,10,1,undefined,[0,0,1]);
    fibre.obj.name=i?'Free nerve ending':'Sensory afferent';
    poses.push(t=>{fibre.update(t);tint(fibre.obj,0xc08b42,0xffbe41,itch(t))});
    return axis;
  });
  const p=new T.Vector3();
  poses.push(t=>{
    for(let i=0;i<3;i++){
      const s=(t*2.1+i/3)%1;
      if(s<.43)axes[1](1-s/.43,t,p);
      else axes[0](1-(s-.43)/.57,t,p);
      const r=.065*itch(t)*ramp(s,0,.084)*(1-ramp(s,.915,1));
      flash.put(i,p.x,p.y,p.z+.017,r);
    }
    flash.end();
  });
}

function mastCell(root:T.Group,poses:Pose[]){
  const x=-.789,y=-.024,z=face(x)+.109;
  const lift=displacement(x,y,face(x));
  const body=ball(root,0xb87a91,[x,y,z],[.359,.317,.19]);
  body.name='Dermal mast cell';
  const cytoplasm=body.geometry.attributes.position;
  for(let i=0;i<cytoplasm.count;i++){
    const a=cytoplasm.getX(i),b=cytoplasm.getY(i);
    const r=1+.046*cos(9*a+7*b)*sin(12*b-3*a);
    cytoplasm.setXYZ(i,a*r,b*r,cytoplasm.getZ(i)*r);
  }
  body.geometry.computeVertexNormals();
  const nucleus=ball(root,0x593256,[x-.063,y,z+.167],[.122,.156,.072]);
  nucleus.rotation.z=-.57;nucleus.name='Mast cell nucleus';
  const granules=cloud(root,56,0x754064,12),signals=cloud(root,42,0x884083,12);
  granules.inst.name='Secretory granules';signals.inst.name='Released mediators';
  const particles=Array.from({length:56},(_,i)=>{
    const a=TAU*i*.381966,r=.475+.465*Math.sqrt((i+.5)/56);
    granules.shade(i,i%2?0xffdfed:0xc4aed1);
    return {a,r};
  });
  poses.push(t=>{
    const w=oedema(t),cy=y+lift*w;
    body.position.y=nucleus.position.y=cy;
    particles.forEach(({a,r},i)=>{
      const size=(.024+.012*noise(i))*(i%3===0?1:1-.984*release(t));
      granules.put(i,x+.346*r*cos(a),cy+.307*r*sin(a),z+.19*Math.sqrt(1-r*r),size);
    });
    for(let i=0;i<42;i++){
      const a=TAU*i*.381966;
      const f=ramp(t,.032+.094*noise(i),.32+.18*noise(i+11));
      const reach=.29+f*(.24+.28*noise(i+15));
      const dx=reach*cos(a)+.36*f,dy=reach*sin(a)*.55-.053*f;
      const s=.042*ramp(f,0,.22)*(1-ramp(t,.29+.07*noise(i),.5+.18*noise(i+26)));
      const xx=x+dx,yy=y+dy;
      signals.put(i,xx,yy+w*displacement(xx,yy,face(xx)),z+.142+.04*cos(2*a),s,s*.87,s);
    }
    granules.end();signals.end();
  });
}

export const mechanism:Mechanism={
  kind:'change',
  title:['Akut ürtikerde geçici kabarıklık','A transient wheal in acute urticaria'],
  note:[
    'Tek bir kabarıklığın büyütülmüş kesiti. Beş görünüm klinik evre değildir. Zaman, boyutlar ve hareketli tanecikler temsilidir.',
    'Magnified section of one wheal. The five views are not clinical stages. Timing, sizes and moving particles are illustrative.',
  ],
  sources:[
    ['DermNet','https://dermnetnz.org/topics/acute-urticaria'],
    ['International Urticaria Guideline','https://pmc.ncbi.nlm.nih.gov/articles/PMC13466004/'],
    ['Clinical Medicine','https://pmc.ncbi.nlm.nih.gov/articles/PMC4954105/'],
  ],
  eye:[.125,.39,1],center:[0,.02,-1.07],size:[6.65,4.51],
  steps:[
    {at:0,point:[-.789,-.013,.181],title:['Dermiste mast hücresi','Dermal mast cell'],
      text:['Sağlam epidermisin altında, küçük bir damarın yakınında mor granüller taşıyan bir mast hücresi görülüyor.',
        'A mast cell containing purple granules lies near a small vessel beneath the intact epidermis.']},
    {at:.25,point:[-.238,.074,.152],title:['Histamin salınımı','Histamine release'],
      text:['Uyarılan mast hücresinden histamin ve başka aracılar salınır. Yakındaki küçük damarlar genişlemeye başlar.',
        'The activated mast cell releases histamine and other mediators. Nearby small vessels begin to dilate.']},
    {at:.5,point:[.02,-.137,.041],title:['Venülden sıvı geçişi','Fluid leaves the venule'],
      text:['Kılcal damarların ardından gelen venülün geçirgenliği artar. Plazma sıvısı dokudaki liflerin arasına geçerken alyuvarlar damarda kalır.',
        'The postcapillary venule becomes more permeable. Plasma fluid enters the spaces between tissue fibres while red cells remain in the vessel.']},
    {at:.75,point:[.654,.977,.038],title:['Kabarıklık ve kaşıntı','Wheal and itch'],
      text:['Yüzeyel ödem deriyi kabartır. Genişleyen damarlar çevrede kızarıklık oluşturur. Histamin duyu siniri uçlarını uyararak kaşıntıya yol açar.',
        'Superficial oedema raises the skin. Dilated vessels produce the surrounding redness. Histamine stimulates sensory nerve endings, causing itch.']},
    {at:1,point:[-.001,.792,-.582],title:['İz bırakmadan gerileme','Resolution without a mark'],
      text:['Geçirgenlik normale dönerken fazla sıvı uzaklaştırılır. Aynı kabarıklık genellikle 24 saat içinde iz bırakmadan söner.',
        'As permeability returns to normal, excess fluid clears. The same wheal usually fades within 24 hours without leaving a mark.']},
  ],
  build(root){
    const poses:Pose[]=[];
    tissue(root,poses);microcirculation(root,poses);sensory(root,poses);mastCell(root,poses);
    const pose=(t:number)=>{for(const update of poses)update(t)};
    pose(0);return pose;
  },
};
