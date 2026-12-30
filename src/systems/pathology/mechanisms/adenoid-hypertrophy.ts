import * as T from 'three';
import type {Mechanism} from './types.ts';
import {
  type P,type XY,type Host,type Tick,stage,mat,patch,path,solid,cord,cells,tint,group,bundle,
  play,rise,rand,mix,sin,cos,PI,tau,bell,seq,blend,
} from './shared/g02.ts';

// Paediatric parasagittal section, anterior to the left. The septum is
// removed. The far lateral wall, its conchae and one tubal orifice remain.
const keys=[0,.25,.5,.75,1];
const size=[.388,.873,1.35,1.524,1.635];
const cheek=[.62,.73,.79,.84,1.04];
const mouth=(t:number)=>rise(t,.5,.75);
const lateral=(t:number)=>rise(t,.75,1);
const bed=(u:number):XY=>[.41+2.35*sin(PI*u*.5),.21+1.94*cos(PI*u*.5)];
const lining=()=>mat(0xda8274,.49);

// The same arc defines the muscular bed and the fixed deep attachment
// of the adenoid. Expansion is directed into the postnasal space.
function cranialBase(root:Host){
  const roof=seq<XY>(13,i=>bed(i/12));
  const cut=mat(0xe9a283,.57),cortex=mat(0xf2d399,.64),marrow=mat(0xd3966d,.59);
  solid(root,'Nasopharyngeal roof and posterior wall',cut,[
    [-3.85,.151],[-4.146,.281],[-4.228,.537],[-4.114,.778],[-3.728,1.046],
    [-3.43,1.497],[-3.12,2.155],[-3.059,2.599],[-3.15,2.963],
    [-2.947,3.138],[-1.435,3.237],[.568,3.158],[2.568,2.923],[3.47,2.316],
    [3.62,1.074],[3.528,-.841],[3.244,-3.102],[2.442,-3.047],
    [2.5,-2.066],[2.625,-1.368],[2.784,-.427],...roof.reverse(),
    [-.392,2.397],[-1.282,2.402],[-2.218,2.208],[-2.683,1.79],
    [-3.165,1.197],[-3.572,.808],[-3.749,.556],[-3.742,.283],
  ],.116,1.591,.046);
  solid(root,'Skull base',cortex,[
    [-2.836,2.915],[-2.538,2.519],[-1.538,2.618],[-.357,2.572],[.41,2.332],
    [1.362,2.166],[2.19,1.787],[2.77,1.116],[3.305,1.627],[2.963,2.394],
    [2.348,2.779],[.655,2.99],[-1.29,3.038],
  ],.153,.81,.019);
  solid(root,'Sphenoid body',marrow,[
    [-.343,2.831],[.355,2.504],[1.254,2.343],[2.082,2.039],[2.764,1.456],
    [3.056,1.773],[2.804,2.253],[2.234,2.613],[.831,2.783],
  ],.169,.44,.012);
  solid(root,'Nasal bone and upper lateral cartilage',cortex,[
    [-2.853,2.774],[-2.879,2.177],[-3.428,1.323],[-3.884,.855],
    [-3.583,1.324],[-3.239,1.938],[-3.045,2.604],
  ],.159,.588,.021);
  cord(root,'Alar cartilage',mat(0xf1c898),[[-3.671,1.011,.128],[-3.958,.758,.147],
    [-4.056,.53,.155],[-3.989,.385,.151],[-3.878,.349,.143]],.065);
  const arch:P[]=[[-3.716,.44,.105],[-3.521,.788,.11],[-3.111,1.136,.114],
    [-2.491,1.926,.114],[-1.923,2.218,.11],[-1.045,2.342,.109],[-.363,2.303,.109],
    ...seq<P>(14,i=>[...bed(i/13),.109]),[2.753,-.446,.115],[2.594,-1.313,.12],
    [2.456,-2.105,.11],[2.405,-3.023,.105]];
  cord(root,'Continuous pharyngeal mucosa',lining(),arch,.065,false,138);
  const fascicles:[P[],number][]=seq(6,i=>{
    const d=.057*i;
    return [[[2.816+d,.885,.116],[2.93+d,.258,.114],[2.855+d,-.668,.11],
      [2.67+d,-1.728,.119],[2.554+d,-2.96,.111]],.023];
  });
  bundle(root,'Pharyngeal musculature',mat(0xb96057),fascicles);
  // A recessed, continuous lateral mucosal surface behind both passages.
  solid(root,'Lateral nasal and pharyngeal wall',mat(0x803e40,.64),[
    [-3.962,.34],[-3.625,1.047],[-2.589,2.414],[-.89,2.775],[1.455,2.388],
    [3.103,1.25],[3.028,-1.28],[2.559,-3.031],[1.54,-2.971],[1.031,-1.732],
    [.112,-.219],[-2.806,-.32],[-3.422,-.035],
  ],-1.049,.39,.036);
}

function turbinates(host:Host){
  // Broad attachments and pendent rolled free margins. The posterior tail
  // of the inferior concha sits anterior to the pharyngeal tubal ostium.
  for(const [name,x0,x1,y0,r,sweep] of [
    ['Inferior nasal concha',-2.884,.359,.603,.309,.043],
    ['Middle nasal concha',-2.286,.314,1.292,.304,.132],
    ['Superior nasal concha',-1.192,.244,1.862,.165,.096],
  ] as const){
    const lobe=(u:number,v:number):P=>{
      const a=v*tau,w=Math.pow(Math.max(0,sin(PI*u)),.372);
      const x=mix(x0,x1,u);
      const y=y0+sweep*sin(4*u-.46)+r*w*(cos(a)-.137*sin(a)+.081*sin(2*a));
      const z=-.874+w*(.122+.443*sin(a)-.104*cos(a));
      return [x,y,z];
    };
    patch(host,name,mat(0xd17d6a,.48),46,24,lobe);
    const paths:[P[],number][]=[];
    for(let i=0;i<3;i++){
      const line=seq<P>(13,j=>{
        const u=i===0?.067+.865*j/12:.235+i*.109+.312*j/12;
        const v=.28+.029*sin(9*u)+.019*sin(20*u)+(i===0?0:i===1?-.101:.099)*sin(PI*j/12);
        const p=lobe(u,v);p[2]+=.006;return p;
      });
      paths.push([line,i===0?.013:.009]);
    }
    bundle(host,'Conchal vessels',mat(0xa84f4b),paths,5);
  }
}

function palate(root:Host,ticks:Tick[]){
  const skin=mat(0xe39a7b,.57),bone=mat(0xeac38e,.6),enamel=mat(0xffebc5);
  const lip=mat(0xb85b54,.48);
  solid(root,'Nasal floor and maxillary alveolus',skin,[
    [-3.33,-.048],[-2.73,-.084],[-1.551,-.055],[-.482,-.077],[.412,-.073],
    [.502,-.242],[.372,-.398],[-.681,-.427],[-1.71,-.477],[-2.408,-.608],
    [-2.825,-.781],[-3.132,-.739],[-3.402,-.651],[-3.339,-.372],
  ],.108,1.416,.034);
  solid(root,'Hard palate',bone,[
    [-3.086,-.222],[-2.366,-.159],[-1.45,-.148],[.37,-.149],[.543,-.233],
    [.25,-.289],[-1.63,-.335],[-2.597,-.466],[-2.74,-.682],[-3.116,-.667],
  ],.156,.863,.02);
  solid(root,'Soft palate and uvula',mat(0xdc8b7c,.47),[
    [.265,-.084],[.673,-.145],[1.14,-.284],[1.512,-.55],[1.713,-.963],
    [1.698,-1.219],[1.562,-1.284],[1.454,-1.16],[1.379,-.932],
    [1.158,-.717],[.823,-.562],[.357,-.427],[.128,-.368],
  ],.142,1.339,.042);
  const bands:[P[],number][]=seq(4,i=>{
    const h=i*.042;
    return [[[.504,-.252-h,.152],[.831,-.323-h,.144],[1.205,-.479-h,.145],
      [1.496,-.756-h,.147],[1.59,-1.035-h,.144]],.019];
  });
  bundle(root,'Velar muscle fibres',mat(0xac5652),bands,6);
  solid(root,'Buccal mucosa',mat(0x783438,.61),[
    [-3.226,-.484],[-2.259,-.306],[-.479,-.242],[.358,-.372],[1.574,-1.28],
    [1.774,-2.471],[.68,-2.677],[-1.685,-2.129],[-2.755,-1.892],[-3.219,-1.556],
  ],-1.115,.231,.021);
  const jaw=group(root,'Lower jaw and oral floor');
  const tongue=group(root,'Mobile tongue');
  solid(jaw,'Mandibular section',skin,[
    [-3.29,-.897],[-2.96,-.944],[-2.531,-1.282],[-2.333,-1.796],[-1.788,-2.393],
    [-.631,-2.719],[.965,-2.959],[.466,-3.029],[-1.277,-2.967],[-2.483,-2.756],
    [-3.252,-2.327],[-3.39,-1.914],[-3.264,-1.498],[-3.454,-1.205],
  ],.119,1.33,.059);
  solid(jaw,'Mandible',bone,[
    [-3.039,-1.275],[-2.685,-1.335],[-2.559,-1.866],[-2.069,-2.324],
    [-1.683,-2.59],[-2.239,-2.533],[-2.955,-2.16],[-3.091,-1.839],
  ],.161,.86,.025);
  for(const sign of [-1,1]){
    const parent=sign>0?root:jaw;
    const dy=sign>0?-.859:-.962,dx=sign>0?-2.979:-2.844;
    solid(parent,'Incisor',enamel,[[-.104,.002],[.114,.016],[.149,.209],[.037,.543],
      [-.024,.57],[-.126,.283]].map(([x,y])=>[dx+x,dy+y*sign]),.212,.568,.024);
    solid(parent,'Vermilion',lip,[[-.329,.151],[-.228,.304],[-.021,.316],[.156,.118],
      [.101,.01],[-.152,-.013]].map(([x,y])=>[x-3.207,-.846+sign*(y+.027)]),.168,.674,.023);
  }
  const top=mat(0xe18c77,.43);
  solid(tongue,'Tongue and tongue base',mat(0xae5755,.57),[
    [-2.656,-1.126],[-2.546,-.874],[-1.745,-.698],[-.855,-.583],[-.035,-.6],
    [.604,-.864],[1.052,-1.279],[1.462,-1.789],[1.61,-2.323],[1.48,-2.914],
    [.625,-2.978],[-.959,-2.624],[-2.047,-2.163],[-2.536,-1.601],
  ],.149,1.391,.055);
  const fan:[P[],number][]=seq(31,(i,u)=>{
    const a=2.367-2.672*u+.038*(rand(100+i)-.5);
    const x=-.318+1.722*cos(a),y=-2.093+1.303*sin(a);
    return [[[-2.324+.32*u,-1.797-.276*u,.148],[-1.836+.459*u,-1.412-.742*u+.053*rand(i),.152],
      [mix(-1.234,x,.38),mix(-1.22,y,.48)-.532*u,.154],[x,y,.149]],.01+.012*rand(i)];
  });
  bundle(tongue,'Lingual muscle fibres',mat(0xd77e6b,.56),fan,5);
  const layers:[P[],number][]=seq(4,i=>{
    const d=i*.032;
    return [[[-2.488,-1.061-d,.152],[-1.736,-.802-d,.156],[-.698,-.685-d,.15],
      [.029,-.762-d,.153],[.818-d,-1.194,.153],[1.318-d,-1.818,.149],
      [1.46-d,-2.258,.15],[1.379-d,-2.639,.152]],.012];
  });
  bundle(tongue,'Longitudinal tongue muscle',mat(0xc97162,.55),layers,5);
  cord(tongue,'Lingual mucosa',top,[[-2.649,-1.079,.152],[-2.402,-.819,.152],
    [-1.657,-.687,.15],[-.878,-.57,.151],[-.039,-.596,.152],[.572,-.825,.151],
    [1.04,-1.236,.153],[1.452,-1.773,.15],[1.599,-2.274,.153],[1.49,-2.854,.151]],.056);
  // Rotation about a posterior hinge opens the oral route. The tongue
  // depresses with the mandible while its root remains in the pharynx.
  ticks.push(t=>{
    const f=mouth(t);
    jaw.rotation.z=.122*f;
    jaw.position.set(1.55-1.55*cos(.122*f),-1.55*sin(.122*f),0);
    tongue.rotation.z=.055*f;
    tongue.position.set(.032*f,-.291*f,0);
  });
}

function tubalOpening(root:Host,ticks:Tick[]){
  // The torus forms the superior and posterior lips of the ostium on
  // the far lateral wall. The lower ridge descends into the pharynx.
  function ring(u:number,v:number,t:number):P{
    const a=tau*u,e=lateral(t),ca=cos(a),sa=sin(a);
    const width=.147-.062*e,height=.178-.04*e;
    const x=.976-.036*e+ca*(width+.196*v)+.063*sa-.035*sa*sa;
    const y=.245+sa*(height+.195*v)+.033*ca;
    const ridge=.267+.089*ca+.067*sa+.044*e;
    return [x,y,-1.044+ridge*sin(PI*v)+.047*(1-v)];
  }
  const torus=mat(0xe8a582,.43),blush=tint(torus,0xd47662);
  const rim=patch(root,'Torus tubarius',torus,52,14,ring,keys);
  const dark=patch(root,'Pharyngeal opening of the auditory tube',mat(0x512934,.72),52,5,(u,v,t)=>{
    const p=ring(u,0,t);
    return blend([.956-.036*lateral(t),.247,-1.039],p,v);
  },keys);
  const ridge=patch(root,'Salpingopharyngeal fold',mat(0xb97360),22,12,(u,v)=>{
    const w=(1-u)*sin(PI*v);
    return [1.179+.647*u+.226*(v-.5),.265-1.121*u,-1.053+.243*w];
  });
  ticks.push(rim.seek,dark.seek,ridge.seek,t=>blush(lateral(t)));
}

function adenoid(root:Host,ticks:Tick[]){
  // Longitudinal sagittal folds run from the roof down the posterior
  // wall. A lateral shoulder approaches the torus in the final view.
  function surface(u:number,v:number,t:number):P{
    const j=keys.indexOf(t),[x,y]=bed(u);
    const a=PI*u,b=PI*v,side=2*v-1;
    const base=Math.pow(Math.max(0,sin(a)),.876);
    // The cut side returns to the bed at z=.10. Growth on the far side
    // extends along the lateral wall towards the torus.
    const z=-.146+side*(side<0?cheek[j]:.246+.153*base*sin(b));
    const w=Math.pow(Math.max(0,sin(b)),.57);
    const grooves=cos(5.88*tau*v+.457*sin(5*u)+.166*sin(10*u+v));
    const ripple=.046*sin(19*u+2*v)+.031*sin(33*u-6*v)+.024*sin(14*u-23*v);
    const folds=1+.082*grooves+ripple;
    // Contour the far shoulder around the raised torus, leaving the
    // ostium patent even in the largest pose.
    const lateralGrowth=.14*bell(v-.18,.103)*bell(u-.53,.21);
    const relief=.137*bell(v-.281,.111)*bell(u-.642,.15);
    const d=base*w*(size[j]*folds+lateral(t)*(lateralGrowth-relief));
    return [x+.024-d,y+.022-.674*d,z];
  }
  const mucosa=mat(0xbe5c57,.46),colour=tint(mucosa,0xb94649);
  const pad=patch(root,'Pharyngeal tonsil',mucosa,52,66,surface,keys);
  const a=pad.o.geometry.attributes.color;
  for(let i=0;i<a.count;i++){
    const u=(i%53)/52,v=Math.floor(i/53)/66;
    const f=.866+.178*cos(tau*5.88*v+.457*sin(5*u))+.151*rand(i+2);
    a.setXYZ(i,f,f,f);
  }
  // The vessels follow the moving folds and stop within the common bed.
  for(let i=0;i<4;i++){
    const capillary=patch(root,'Adenoid mucosal vessel',mat(i%2===0?0x993744:0x90424a,.5),33,5,(s,v,t)=>{
      const u=.111+.771*s;
      const f=.316+.134*i+.015*sin(12*u+i)+.011*cos(26*u-3*i);
      const p=surface(u,f,t),r=.008+.004*t;
      p[0]+=r*sin(tau*v);p[1]-=.003;p[2]+=r*cos(tau*v);
      return p;
    },keys);
    ticks.push(capillary.seek);
  }
  ticks.push(pad.seek,t=>colour(.83*t));
}

function ventilation(root:Host,ticks:Tick[]){
  // The nasopharyngeal stream turns behind the elevated nasal floor.
  // Its route is narrowed between the adenoid margin and the velum.
  const clear:P[]=[
    [-3.68,-.023,.012],[-3.563,.329,.02],[-3.128,.541,.021],[-2.653,.647,.013],
    [-1.9,.796,.004],[-.97,.852,.012],[-.126,.884,.018],[.436,.891,.014],
    [1.152,.771,.021],[1.703,.395,.024],[1.947,.004,.025],[2.121,-.598,.02],
    [2.133,-1.273,.014],[2.082,-2.014,.02],[2.036,-2.984,.021],
  ];
  const narrowed:P[]=[
    ...clear.slice(0,2),[-3.128,.321,.021],[-2.653,.196,.013],
    [-1.9,.149,.014],[-.97,.131,.021],[-.126,.126,.019],
    [.436,.065,.026],[.933,-.107,.023],[1.474,-.193,.022],[1.769,-.411,.026],
    [2.034,-.776,.018],...clear.slice(12),
  ];
  const oral:P[]=[
    [-3.684,-1.135,.015],[-3.13,-1.135,.017],[-2.759,-1.112,.018],[-2.198,-.926,.021],
    [-1.449,-.742,.019],[-.628,-.67,.014],[.104,-.718,.02],[.731,-.92,.018],
    [1.095,-1.174,.02],[1.38,-1.517,.019],[1.804,-1.834,.016],[1.926,-2.185,.022],
    [1.951,-2.966,.026],
  ];
  const samples=192;
  const route=(points:P[])=>{
    const c=path(points);
    return seq<P>(samples+1,i=>c.getPointAt(i/samples).toArray());
  };
  const nasalPath=route(clear),reducedPath=route(narrowed),oralPath=route(oral);
  const droplet=new T.SphereGeometry(1,9,7),p=droplet.attributes.position;
  for(let i=0;i<p.count;i++){
    const f=.828+.29*p.getY(i);
    p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f);
  }
  droplet.computeVertexNormals();
  const nose=cells(root,'Nasal inspiration',mat(0x8bd6d7,.39),46,droplet);
  const lips=cells(root,'Oral inspiration',mat(0xb5e3ec,.36),25,droplet);
  ticks.push(t=>{
    const loss=.169*rise(t,0,.25)+.58*rise(t,.25,.5)+.251*rise(t,.5,1);
    const constrict=.29*rise(t,0,.25)+.693*rise(t,.25,.5)+.017*rise(t,.5,.75);
    for(let i=0;i<71;i++){
      const nasal=i<46,j=nasal?i:i-46;
      const f=nasal?(j/46+2.61*t-1.16*t*t+.007*rand(i))%1:(j/25+1.81*t)%1;
      const k=Math.floor(f*samples),v=f*samples-k;
      const pos=(index:number):P=>nasal?blend(nasalPath[index],reducedPath[index],constrict):oralPath[index];
      const a=pos(k),b=pos(k+1),q=blend(a,b,v);
      const iLane=(j%2===0?1:-1);
      const spread=nasal?.245*(1-.846*loss):.062;
      const width=rise(f,.039,.167)*(1-rise(f,.512,.805));
      q[1]+=iLane*spread*width;
      if(nasal)q[0]+=iLane*.074*rise(f,.65,.86)*(1-loss);
      q[2]+=.023*sin(8*f+j);
      const visible=nasal?(j%2===0?1-.471*loss:1-rise(loss,.295,.788)):rise(t,.661,.795);
      const r=(nasal?.057:.048)*visible*rise(f,0,.038)*(1-rise(f,.951,1));
      const shape=nasal?nose:lips;
      shape.place(j,q,[r,(nasal?2.31:2.18)*r,r],[b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
    }
  });
}

// Faint connective tissue variation in the plane of the section. Reuse one
// small, tileable texture for the exposed cut faces, fixed to the moving jaw.
function cutSurfaces(root:Host){
  const n=128,pixels=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const u=tau*(i%n)/n,v=tau*Math.floor(i/n)/n;
    const f=sin(9*u+4*v+sin(7*v))*cos(7*v-2*u+sin(3*u));
    const h=.44+.17*f+.124*sin(3*u-4*v)+.076*sin(24*v+6*u+2*cos(9*u))+.19*rand(i);
    pixels.set([225+29*h,198+55*h,192+61*h,255],4*i);
  }
  const texture=new T.DataTexture(pixels,n,n);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.generateMipmaps=true;
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.repeat.set(.51,.51);
  texture.needsUpdate=true;
  root.traverse(o=>{
    if(o instanceof T.Mesh&&o.geometry instanceof T.ExtrudeGeometry&&o.name!=='Incisor'){
      o.material.map=texture;
    }
  });
}

export const mechanism:Mechanism={
  title:['Çocukta geniz eti büyümesi','Adenoid hypertrophy in a child'],kind:'change',
  note:[
    'Çocuğun yan kesitinde burun solda. Bir koana ve karşı yan duvardaki Östaki tüpü ağzı gösterilir. Boyutlar temsilî, büyüme hızlandırılmıştır. İzler akım yönünü gösterir. Kulak etkisi her çocukta görülmez.',
    'Sagittal section of a child with the nose on the left. One choana and the tubal opening on the far wall are shown. Size is illustrative and growth accelerated. Traces indicate airflow direction. Ear involvement varies.',
  ],
  sources:[
    ['HNO · S2k guideline','https://link.springer.com/article/10.1007/s00106-023-01299-6'],
    ['BMJ Paediatrics Open','https://pmc.ncbi.nlm.nih.gov/articles/PMC10106074/'],
    ['StatPearls · Nasopharynx','https://pubmed.ncbi.nlm.nih.gov/32491567/'],
    ['MSD Manual Professional','https://www.msdmanuals.com/professional/ear-nose-and-throat-disorders/oral-and-pharyngeal-disorders/adenoid-hypertrophy'],
  ],
  steps:[
    stage(0,[1.942739,1.437085,.085757],'Açık burun yolu','Open nasal airway',
      'Geniz eti, nazofarenksin tavanı ile arka duvarının birleştiği yerdeki faringeal tonsildir. Hava burundan yutağa geçer.',
      'The adenoid is the pharyngeal tonsil at the junction of the roof and back wall of the nasopharynx. Air passes from the nose into the throat.'),
    stage(.25,[1.438076,1.151845,.023239],'Lenfoid doku büyür','Lymphoid tissue enlarges',
      'Geniz etinin kıvrımlı dokusu büyüyerek yumuşak damağın üzerindeki boşluğa doğru kabarır.',
      'The folds of lymphoid tissue enlarge and project into the space above the soft palate.'),
    stage(.5,[.776854,.809243,-.100894],'Koanal geçiş daralır','The choanal passage narrows',
      'Büyüyen doku burnun arka açıklıklarını, yani koanaları, kısmen örter. Burundan geçen hava azalır.',
      'Enlarged tissue partly covers the posterior nasal openings, called the choanae. Less air passes through the nose.'),
    stage(.75,[-3.290001,-1.488762,.161862],'Ağızdan soluma','Mouth breathing',
      'Bu örnekte çocuk ağzını açar. Burundan az miktarda hava geçerken havanın bir bölümü ağızdan yutağa ulaşır.',
      'In this example, the child opens the mouth. A small nasal stream persists while some air reaches the throat through the mouth.'),
    stage(1,[.920756,.232620,-1.032089],'Östaki tüpüne komşuluk','Near the Eustachian tube',
      'Geniz eti yan duvardaki tüp ağzına yaklaşır. Çevredeki iltihap da tüpün işlevini etkileyebilir ve orta kulağın havalanması bozulabilir.',
      'The adenoid approaches the tubal opening on the lateral wall. Local inflammation may also impair tube function and reduce middle ear ventilation.'),
  ],
  eye:[-.113,-.086,1],center:[-.29,-.025,-.501],size:[8.54,7.19],
  build(root){
    const ticks:Tick[]=[];
    cranialBase(root);
    turbinates(root);
    palate(root,ticks);
    tubalOpening(root,ticks);
    adenoid(root,ticks);
    ventilation(root,ticks);
    cutSurfaces(root);
    const draw=play(...ticks);
    return t=>{
      const start=Math.min(3,Math.floor(4*t))*.25;
      draw(start+.25*rise(t,start,start+.25));
    };
  },
};
