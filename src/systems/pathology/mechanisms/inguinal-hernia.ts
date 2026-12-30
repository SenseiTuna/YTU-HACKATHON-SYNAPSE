import type {Mesh} from 'three';
import type {Mechanism} from './types.ts';
import {ease,gauss,mix,seed,shade,step,tau,tissue,type P} from './shared/g04.ts';

const {PI,cos,sin,sqrt,min,max,abs}=Math;
const lateral=-1.614, bend=.916, quarter=PI*bend/2, tilt=.245;
const C=cos(tilt), S=sin(tilt);
// Right groin, viewed from anterior. Local s increases inferomedially
// along the ligament, h points to the roof, d is anterior depth.
const world=(s:number,h:number,d:number):P=>[C*s+S*h,C*h-S*s,d];
const ligament=(s:number)=>-1.219+.047*cos(1.39*s);
const roof=(s:number)=>1.134+.439*gauss(s-.169,1.33)-.49*ease(1.81,3.62,s)-.373*ease(1.84,3.6,-s)+.042*sin(2.07*s);

// Distance along the hernia. Initially the axis is normal to the
// transversalis fascia. After turning it runs in front of the vessels.
function frame(w:number){
  const a=min(PI/2,max(0,w/bend)),c=cos(a),s=sin(a);
  return {x:lateral+bend*(1-c)+max(0,w-quarter),z:bend*s+min(0,w),c,s};
}
type Frame=ReturnType<typeof frame>;
function across(b:Frame,h:number,n:number):P{
  return world(b.x-b.c*n,h,b.z+b.s*n);
}

export const mechanism:Mechanism={
  title:['Sağ indirekt kasık fıtığı','Right indirect inguinal hernia'],
  kind:'change',eye:[-.182,.23,1],center:[0,.153,.2],size:[8.41,6.44],
  note:[
    'Sağ kasığa önden bakış. Kanalın ön duvarı ve kese açıldı. Boyutlar ve süre öğretim için değiştirildi. Fıtık geri dönmüyorsa ya da ani ağrı varsa acil değerlendirme gerekir.',
    'Anterior view of the right groin with the front of the canal and the sac opened. Dimensions and timing are illustrative. A bulge that no longer reduces or sudden pain requires emergency assessment.',
  ],
  sources:[
    ['NCBI Bookshelf · Anatomy of the inguinal canal','https://www.ncbi.nlm.nih.gov/sites/books/NBK470204/'],
    ['The inguinal and femoral canals · Sonographic anatomy','https://pmc.ncbi.nlm.nih.gov/articles/PMC3932585/'],
    ['NIDDK · Inguinal hernia','https://www.niddk.nih.gov/health-information/digestive-diseases/inguinal-hernia'],
    ['Radiological evaluation of bowel ischemia','https://pmc.ncbi.nlm.nih.gov/articles/PMC4633709/'],
  ],
  steps:[
    step(0,[-1.51002,.65165,.0787],'Derin kasık halkası','Deep inguinal ring',
      'Sağ derin halka, transversalis fasyasında alt epigastrik damarların lateralindedir. Kasık kanalı, kasık bağının üzerinde içe ve aşağıya uzanır.',
      'The right deep ring lies in the transversalis fascia lateral to the inferior epigastric vessels. The canal runs downward and medially above the inguinal ligament.'),
    step(.25,[-.14217,.74075,1.14966],'Periton kesesi','Peritoneal sac',
      'Periton derin halkadan dışa doğru cepleşir. Kese spermatik kordun seyrini izler. Boynu alt epigastrik damarların lateralinde kalır.',
      'The peritoneum bulges through the deep ring. The sac follows the spermatic cord, with its neck remaining lateral to the inferior epigastric vessels.'),
    step(.5,[.60726,.24533,1.15164],'İnce bağırsak ansı','Small bowel loop',
      'İnce bağırsak ansı keseye girer. Kese ve içeriği kanal boyunca damarların önünden yüzeyel halkaya doğru ilerler.',
      'A loop of small bowel enters the sac. The sac and its contents pass in front of the vessels along the canal toward the superficial ring.'),
    step(.75,[-1.37542,.93082,.07344],'Boyunda sıkışma','Incarceration at the neck',
      'Dar boyunda sıkışan ans karına geri dönemez. Bu örnekte venöz dönüş zorlaşır ve bağırsak duvarı ödemle kalınlaşır.',
      'The trapped loop cannot return to the abdomen. In this example, impaired venous drainage leads to swelling of the bowel wall.'),
    step(1,[1.87273,-.13893,1.20434],'Boğulma riski','Risk of strangulation',
      'Bası sürerse arteriyel kan gelişi de azalabilir. Bu örnekte kese içindeki ansın kanlanması bozulur. Her fıtık bu aşamaya ilerlemez.',
      'Persistent compression can also reduce arterial inflow. Here the loop in the sac becomes poorly perfused. Not all hernias progress to this point.'),
  ],
  build(root){
    const label='Right inguinal canal · fascia, cord, peritoneal sac and ileal loop';
    const {grid,put,tube,oval,run}=tissue(root,label,520);
    function point(i:number,s:number,h:number,d:number,color:number,light=1){
      put(i,C*s+S*h,C*h-S*s,d,color,light);
    }
    const fixed:(()=>void)[]=[];
    const W=3.674;
    // The arched muscular roof and two leaves of the divided external
    // oblique aponeurosis. Each cut face meets its own superficial layer.
    function lamina(layer:number){
      const height=[.21,.245,.138][layer],z=[.072,.282,.527][layer];
      const colors=[0xb04d40,0xc25c4a,0xe8c5a1];
      function face(u:number,v:number,k:number,i:number){
        const s=W*(2*u-1),bot=roof(s)+[0,.302,.573][layer];
        const h=mix(bot,2.399+.102*cos(1.67*s)+.025*sin(7*s),v);
        const angle=[-.253,-1.12,.754][layer];
        const stripe=(s*sin(angle)+h*cos(angle))*(layer===2?32:26)+1.6*sin(2.35*s+1.7*h);
        const r=.017*sin(stripe)+.006*sin(3.4*stripe+3*s);
        const grain=(.963+.105*cos(stripe)+.051*sin(stripe*2.11)+.028*cos(72*s+24*v));
        const tendon=layer===2?1:ease(.618,3.24,s);
        const pigment=k===1?shade(colors[layer],0xdfb28c,tendon):k===0?0x91463e:
          layer===2?0xc69b79:shade(0xab5044,0xdba580,tendon);
        point(i,s,h+.37*r,z+height*k+.061*cos(1.45*s+.5*v)+r,pigment,grain*(.831+.169*k));
      }
      for(const k of [0,1])grid(136,17,(u,v,i)=>face(u,v,k,i),true);
      for(const v of [0,1])grid(136,6,(u,k,i)=>face(u,v,k,i),true);
      for(const u of [0,1])grid(17,6,(v,k,i)=>face(u,v,k,i),true);
    }
    for(let k=0;k<3;k++)lamina(k);
    // Lower wound edge, including the rolled inguinal ligament. The
    // external iliac vessels cross beneath it, outside the hernia route.
    // The deep, shadowed cut surface belongs to the abdominal side of
    // the specimen. It lies behind both transected bowel limbs. The
    // opening in the transversalis fascia itself remains patent.
    function deepBed(u:number,v:number,k:number,i:number){
      // Reflect the deep surface onto the lateral edge of the cut.
      // Keep its free border well behind both abdominal bowel ends.
      const a=Math.min(v/.44,1)*PI/2,q=max(0,(v-.44)/.56);
      const arc=sin(a),face=cos(a),lip=ease(.69,1,q);
      const inner=-3.39+.077*cos(6*u)+.153*sin(4*u);
      // Leave enough tissue medial to the ring for the oblique view
      // through the unoccupied sac while the neck is still opening.
      const outer=1.22-.293*cos(6.14*u)+.074*sin(13*u);
      const s=mix(inner+.668*(1-face),outer,q)-.091*k*face;
      const h=mix(-1.226+.106*cos(8*v),1.631+.063*sin(14*v),u)
        +.172*lip*cos(4.7*u)+.034*sin(6*u+7*v);
      const grain=.038*sin(8*s+3*h)+.019*cos(14*h-6*s)+.018*sin(15*s-4*h);
      const fold=.043*sin(18*h+5*s)+.019*cos(8*s+h);
      const d=-.328+arc*(-1.875-.091*k+grain+fold+.117*lip);
      point(i,s,h,d,k===0?0x965342:k===1?0x9f604b:0xc68967,
        .827+.062*sin(38*u+7*v)+grain*1.67+fold*.891);
    }
    for(const k of [0,1])grid(31,39,(u,v,i)=>deepBed(u,v,k,i),true);
    for(const v of [0,1])grid(31,3,(u,k,i)=>deepBed(u,v,k,i),true);
    for(const u of [0,1])grid(39,3,(v,k,i)=>deepBed(u,v,k,i),true);
    function bed(u:number,v:number,k:number,i:number){
      const s=W*(2*u-1),h=mix(-2.114+.071*cos(2*s),ligament(s)+.188,v);
      const d=-.582+.095*sin(PI*u)+.044*cos(4*s+v)+.179*ease(.61,1,v);
      point(i,s,h,d-.309*k,k===0?0xc48454:0x965944,
        .932+.108*cos(26*s+14*v)*sin(17*v)+.059*cos(12*s));
    }
    for(const k of [0,1])grid(96,19,(u,v,i)=>bed(u,v,k,i),true);
    for(const v of [0,1])grid(96,5,(u,k,i)=>bed(u,v,k,i),true);
    for(const u of [0,1])grid(19,5,(v,k,i)=>bed(u,v,k,i),true);
    for(let j=0;j<179;j++){
      const x=seed(j+19)*6.951-3.472,y=-1.95+.624*seed(33+j*1.267);
      const r=.097+.142*seed(j+7),p=world(x,y,-.449+.043*sin(11*x)+.025*cos(j));
      if(abs(x+.757-.486*(y+1.136))<.62)continue;
      fixed.push(()=>oval(...p,r,r*.74,r*.793,j%3?0xe2aa64:0xd99756,.36*sin(j)-tilt));
    }
    for(const vein of [false,true]){
      const offset=vein?.371:0;
      const iliac=(u:number):P=>{
        const s=-1.225+u*1.976+offset;
        return world(s,-2.107+4.09*u,-.243-.55*u);
      };
      const radius=vein?.199:.161;
      tube(iliac,radius,vein?0x425c80:0xb34239,42,20,true);
      // Cut rims perpendicular to the two vessel axes. Leave their
      // centers recessed so the lumina are legible in an oblique view.
      for(const end of [0,1])grid(20,8,(v,k,i)=>{
        const a=tau*v,r=radius*(1-.247*ease(0,.28,k))*(1-ease(.68,1,k));
        const x=-.9*cos(a)+.058*sin(a),y=.435*cos(a)+.119*sin(a);
        const d=-.993*sin(a),p=iliac(end+(end?-1:1)*.085*ease(.28,1,k));
        put(i,p[0]+(C*x+S*y)*r,p[1]+(C*y-S*x)*r,p[2]+d*r,
          k<.29?(vein?0x7d819c:0xe77d69):(vein?0x273649:0x752d2b),1-.47*k);
      },true);
      // Trace the inferior epigastric pair out of the iliac vessels and
      // into an exposed groove on the posterior wall. Artery is lateral.
      const epigastric=(u:number):P=>{
        const s=-.754+1.48*u+.121*sin(3.16*u)+offset*(1-.45*u);
        const h=-1.136+3.374*u;
        const d=-.38+.398*ease(0,.086,u)-.192*ease(.803,.976,u);
        return world(s,h,d);
      };
      const col=vein?0x506c97:0xc34437;
      tube(epigastric,u=>(vein?.09:.077)*(1-.21*u),col,55,14,true);
      for(let k=0;k<2;k++){
        const u=.529+.143*k,p=epigastric(u);
        tube(v=>[p[0]+v*(.361+.116*k),p[1]+v*.209+.036*sin(5*v),
          p[2]-.048*v],v=>.036*(1-.89*v),col,17,7,true);
      }
    }
    for(let j=-5;j<=5;j++)tube(v=>{
      const s=mix(-W,W,v),a=j*.277+.14*sin(8*v);
      return world(s,ligament(s)+.139*sin(a),.247+.124*cos(a));
    },.035,j%3===0?0xe7c499:0xf1d2a9,67,8,true);
    tube(v=>{
      const s=mix(-W,W,v);
      return world(s,ligament(s),.23);
    },.153,0xd8ad87,66,15,true);


    // Small remnants of preperitoneal fat left alongside the exposed
    // vessels and the lateral edge of the fascial dissection.
    for(let j=0;j<105;j++){
      const side=j%3,u=seed(19+j*2.691),v=seed(j*1.3+33);
      const s=side===0?-3.482+.61*v:side===1?1.309+1.212*u:-2.729+2.681*u;
      const h=side===0?-.899+1.627*u:side===1?roof(s)-.415*v:-1.16+.188*v;
      const p=world(s,h,-.034+.061*seed(j*7));
      const r=.036+.117*seed(13+j*1.59);
      fixed.push(()=>oval(...p,r*1.24,r*.812,r*.583,j%3?0xe3b275:0xd59857,-.456+v*.71));
    }
    // Medial end of the dissection. The crura of the external oblique
    // delimit a triangular superficial ring just above the pubic tubercle.
    function crus(u:number,v:number,k:number,i:number){
      const s=mix(2.745,W,u),edge=mix(-1.092,-.382,u);
      const h=mix(edge,roof(s)+.587,v);
      point(i,s,h,.436+.178*k+.061*cos(3*u)+.031*sin(2*PI*v)+.014*sin(53*v+18*u),
        k===1?0xe8c8a2:0xbd9171,.931+.086*cos(44*v+11*u)+.036*cos(9*v-3*u));
    }
    for(const k of [0,1])grid(26,33,(u,v,i)=>crus(u,v,k,i),true);
    for(const u of [0,1])grid(33,4,(v,k,i)=>crus(u,v,k,i),true);
    for(const v of [0,1])grid(26,4,(u,k,i)=>crus(u,v,k,i),true);
    for(let j=0;j<6;j++)tube(v=>world(mix(2.745,W,v),mix(-1.092,-.382,v)+j*.023,.609+.063*cos(3*v)),
      .024,j%2?0xf4d8ad:0xdfb48c,27,7,true);

    let lift=0,load=0,pinch=0,stasis=0,loss=0,bulge=0;
    let length=0,apex=0,first=Infinity;
    const move:(()=>void)[]=[];
    const mouthH=()=>.357+.543*lift-.221*pinch;
    const mouthN=()=>.243+.245*lift-.103*pinch;
    const H0=-.099;
    // An annulus, not a closed sheet behind the bowel. Match all cut
    // layers to the very same aperture. The outer edges remain stationary.
    const sides=96;
    const edges=Array.from({length:sides+1},(_,j)=>{
      const u=j/sides*4,a=u%1;
      const x=u<1?W:u<2?W*(1-2*a):u<3?-W:W*(2*(u-3)-1);
      const h=u<1?mix(-1.414,2.09,a):u<2?2.09:u<3?mix(2.09,-1.414,a):-1.414;
      const angle=Math.atan2((h-H0)*.582,x-lateral);
      return {x,h,c:cos(angle),s:sin(angle)};
    });
    function fascia(u:number,v:number,k:number,i:number){
      if(i<first)first=i;
      const p=edges[Math.round(u*sides)];
      const s=mix(lateral+p.c*mouthN(),p.x,v),h=mix(H0+p.s*mouthH(),p.h,v);
      const fibers=sin(31*h+8*s+1.46*cos(9*s-2*h));
      const d=-.045-.329*k+.064*gauss(v,.115)+.009*fibers-.021*cos(s*2);
      const color=k===0?0xcf9b7b:k===1?0xd29c81:k<.36?0xecbd93:k<.8?0xd89247:0xf3bb99;
      const light=.936+.062*fibers+.043*cos(11*h+7*s)+.058*sin(19*s+11*h);
      point(i,s,h,d,color,light);
    }
    for(const k of [0,1])grid(sides,22,(u,v,i)=>fascia(u,v,k,i));
    for(const v of [0,1])grid(sides,7,(u,k,i)=>fascia(u,v,k,i));
    tube(u=>world(lateral+mouthN()*cos(tau*u),H0+mouthH()*sin(tau*u),.029),
      u=>.052+.015*cos(tau*u*3),0xf3ce9e,78,9);

    // The cord exits at the caudal edge of the same deep ring. Its
    // components are displaced below and behind the advancing sac.
    function cord(u:number,j:number):P{
      const w=mix(-.91,5.78,u),b=frame(w);
      const floor=ease(.052,1.42,w),end=ease(4.68,5.73,w);
      const h=mix(H0-mouthH()+.139,-.899-.062*gauss(w-2.36,1.27),floor)+.089*end;
      return world(b.x-.039*(1-floor),h+.03*j+.013*sin(16*u+j),
        mix(b.z,.294+.045*cos(6*u),ease(.01,.934,w))+.473*end+.032*cos(j*.79));
    }
    tube(u=>cord(u,0),.113,0xdfaf7c,83,13);
    for(let j=-2;j<=2;j++)tube(u=>{
      const [x,y,z]=cord(u,j);return [x,y,z+.081];
    },.021,[0x716285,0xb65642,0xf1cb97,0x66587e,0xdc956c][j+2],83,7);

    // A peritoneal recess with an anterior viewing window. The two lips
    // and rounded fundus are continuous with the posterior lining.
    const free=(w:number)=>ease(.175,1.486,w);
    function envelope(w:number){
      const f=free(w),compressed=pinch*gauss(w,.522);
      return {b:frame(w),h:.136+.55*lift-.221*compressed+(.112+.108*bulge)*f,
        n:.119+.282*lift-.104*compressed+(.05+.085*bulge)*f};
    }
    const trunk=69,cap=20,around=38;
    const sac=Array.from({length:trunk+cap+1},()=>({...envelope(0),r:1,w:0}));
    move.push(()=>{
      for(let j=0;j<sac.length;j++){
        const a=max(0,j-trunk)/cap*PI/2;
        const w=j<=trunk?mix(-.437,length,j/trunk):length+(.034+.716*lift)*sin(a);
        const e=envelope(w);
        sac[j]={...e,r:cos(a),w};
      }
    });
    function pouch(v:number,u:number,k:number,i:number){
      const j=Math.round(u*(trunk+cap)),{b,h,n,r,w}=sac[j];
      const aperture=mix(PI/2,.67+.119*cos(6*u),ease(-.428,.103,w)*ease(.012,.209,lift));
      const a=mix(-aperture,PI+aperture,v);
      const grain=sin(13*a+3.6*w+1.2*sin(7*w));
      const t=1+.017*grain+.009*sin(21*a+11*w);
      const H=r*(h+.043*k)*t*cos(a),N=-r*(n+.039*k)*t*sin(a);
      const p=across(b,H,N);
      put(i,...p,k===0?0xc99284:k<1?0xffd3ad:0xe8b6a0,
        .952+.071*grain+.053*cos(17*a-3*w)+.055*cos(a+.2));
    }
    for(const k of [0,1])grid(around,trunk+cap,(v,u,i)=>pouch(v,u,k,i));
    for(const v of [0,1])grid(4,trunk+cap,(k,u,i)=>pouch(v,u,k,i));
    // Turn the serosa back onto the inner face of the parietal lining.
    grid(around,8,(v,k,i)=>{
      const {h,n}=sac[0],a=mix(-PI/2,1.5*PI,v);
      const t=1+.017*sin(13*a-3.6*.437-1.2*sin(7*.437))+.009*sin(21*a-11*.437);
      point(i,lateral+mix(n*t,mouthN()+.118,k)*sin(a),
        mix(h*t,mouthH()+.102,k)*cos(a)+k*H0,-.437+.067*k,0xe6ae89);
    });


    // Both limbs are parts of a single continuous bowel surface. w is
    // the distance along the canal, not time elapsed since the last render.
    const limb=68,turn=32,rows=limb*2+turn,facets=36;
    const radius=(w:number)=>.244-.116*pinch*gauss(w,.54)+.06*bulge*free(w);
    const span=(w:number)=>.329-.113*pinch*gauss(w,.61)+.061*bulge*free(w);
    const table=Array.from({length:rows+1},()=>({
      w:0,width:0,r:0,c:0,s:0,tone:0,wave:0,b:frame(0),
    }));
    const tones=Array.from({length:65},(_,j)=>shade(0xe68a70,0x81364e,j/64));
    const veins=Array.from({length:65},(_,j)=>shade(0x994c4a,0x522543,j/64));
    const waves=Array.from({length:facets+1},(_,i)=>({x:cos(tau*i/facets),z:sin(tau*i/facets)}));
    move.push(()=>{
      for(let j=0;j<=rows;j++){
        const f=min(j,rows-j,limb)/limb;
        const w=mix(-1.96,apex,f);
        const angle=PI*min(1,max(0,(j-limb)/turn));
        const row=table[j];
        row.w=w;row.width=span(w);row.r=radius(w);
        row.c=cos(angle);row.s=sin(angle);row.b=frame(w);
        row.tone=free(w+.31)*(.453*stasis+.547*loss);
        row.wave=.009*cos(21*w+4*angle)+.007*sin(11*w+6*angle);
      }
    });
    function gut(j:number,c:number,s:number,offset:number):P{
      const row=table[j],r=row.r+offset;
      const d=row.width+r*c;
      const b=j<=limb||j>=limb+turn?row.b:frame(row.w+d*row.s);
      return across(b,d*row.c,r*s);
    }
    grid(facets,rows,(u,v,i)=>{
      const j=Math.round(v*rows),row=table[j],{x,z}=waves[Math.round(u*facets)];
      const wave=row.wave+.005*cos(17*x+6*z+row.w*5);
      const light=.969+.061*sin(5*x+11*v)+.034*cos(34*v+8*z)+1.77*wave;
      put(i,...gut(j,x,z,wave),tones[Math.round(64*row.tone)],light);
    });
    // Both ends remain in the abdominal cavity. Their cut rims have an
    // exposed mucosa in the recess between the fascia and the deep fold.
    for(const j of [0,rows]){
      grid(facets,6,(v,k,i)=>{
        const {x,z}=waves[Math.round(v*facets)];
        const t=table[j],r=t.wave+.005*cos(17*x+6*z+5*t.w);
        put(i,...gut(j,x,z,mix(r,-.073,k)),k<.4?0xd4745c:0xe7af87);
      });
    }
    const rowAt=(v:number)=>table[Math.round(v*limb)];
    const mes=(v:number,f:number,height:number):P=>{
      const r=rowAt(v);
      return across(r.b,(r.width-r.r*.776)*f,r.r*height);
    };
    grid(12,limb,(u,v,i)=>put(i,...mes(v,u*2-1,.369+.094*cos(u*6)),
      0xe3a467,.938+.097*cos(12*u+46*v)));
    const vessels=(v:number,venous:boolean):P=>{
      const idx=v*limb,j=min(limb-1,Math.floor(idx)),q=idx-j;
      const a=table[j],b=table[j+1],w=mix(a.w,b.w,q);
      const s=venous?1:-1;
      return across(frame(w),s*(.041+.014*sin(11*w))+.012*cos(8*w),radius(w)*.567);
    };
    for(const venous of [false,true]){
      tube(u=>vessels(u,venous),u=>{
        const r=rowAt(u);
        const supply=venous?.024+.024*r.tone:.023-.01*r.tone;
        return supply*(1-.362*pinch*gauss(r.w,.461))*(1-.929*ease(.984,1,u));
      },venous?0x60416b:0xbb3c37,limb,8);
    }
    // Branching vasa recta adhere to the serosa rather than crossing
    // the peritoneal window or remaining behind after a backward seek.
    for(const lower of [false,true])for(let branch=0;branch<13;branch++){
      const initial=limb-3-branch*4;
      const winding=(u:number,twig:number):P=>{
        const q=initial+2*u+twig*1.76*u+.394*sin(u*7+branch);
        const j=Math.floor(q),a=lower?rows-j:j,b=lower?a-1:a+1;
        const angle=lower?.38+u*1.658:PI-.38-u*1.658;
        const c=cos(angle),s=sin(angle);
        const trace=(i:number)=>gut(i,c,s,table[i].wave+.005*cos(17*c+6*s+table[i].w*5)+.002);
        const p=trace(a),r=trace(b);
        return [mix(p[0],r[0],q-j),mix(p[1],r[1],q-j),mix(p[2],r[2],q-j)];
      };
      const tint=()=>veins[Math.round(64*table[initial].tone)];
      tube(v=>winding(v,0),v=>(.015+.007*table[initial].tone)*(1-.78*v),tint,14,5);
      if(branch%2===0)tube(v=>winding(.36+v*.451,-v),v=>.008*(1-.86*v),tint,8,5);
    }

    const seek=run(t=>{
      lift=ease(.026,.246,t);
      load=ease(.247,.528,t);
      pinch=ease(.528,.757,t);
      stasis=ease(.59,.831,t);
      loss=ease(.792,.997,t);
      bulge=ease(.616,.964,t);
      length=-.043+1.616*lift+1.526*load+.846*ease(.501,.711,t);
      apex=-1.311+.28*lift+3.865*load+.793*ease(.506,.693,t);
      for(const action of move)action();
      for(const add of fixed)add();
      for(const venous of [false,true]){
        const delay=venous?ease(.583,.932,t):loss;
        const travel=venous?min(t,.715):min(t,.901);
        for(let j=0;j<7;j++){
          const q=(j/7+travel*.674)%1,u=venous?1-q:q;
          const [x,y,z]=vessels(u,venous);
          const r=.027*(1-.64*delay)*ease(0,.038,q)*(1-ease(.94,1,q));
          oval(x,y,z+.021,r,r*.76,r*.65,venous?0xa4869a:0xe28a69,-tilt);
        }
      }
    });
    liveNormals(root.getObjectByName(label) as Mesh,first);
    return seek;
  },
};

// Match Three's area-weighted normals on this indexed, deforming skin.
// Using the flat arrays avoids repeated BufferAttribute method calls on
// every triangle. The instance mesh and the shared prototype are untouched.
function liveNormals(mesh:Mesh,first:number){
  const g=mesh.geometry,idx=g.getIndex()?.array;
  if(!idx)return;
  const pos=g.getAttribute('position').array,normal=g.getAttribute('normal'),n=normal.array;
  const start=idx.findIndex(i=>i>=first);
  if(start<0)return;
  g.computeVertexNormals=()=>{
    n.fill(0,first*3);
    for(let j=start;j<idx.length;j+=3){
      const a=3*idx[j],b=3*idx[j+1],c=3*idx[j+2];
      const x=pos[c]-pos[b],y=pos[c+1]-pos[b+1],z=pos[c+2]-pos[b+2];
      const u=pos[a]-pos[b],v=pos[a+1]-pos[b+1],w=pos[a+2]-pos[b+2];
      const X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u;
      n[a]+=X;n[a+1]+=Y;n[a+2]+=Z;
      n[b]+=X;n[b+1]+=Y;n[b+2]+=Z;
      n[c]+=X;n[c+1]+=Y;n[c+2]+=Z;
    }
    for(let j=first*3;j<n.length;j+=3){
      const x=n[j],y=n[j+1],z=n[j+2],q=1/(sqrt(x*x+y*y+z*z)||1);
      n[j]=x*q;n[j+1]=y*q;n[j+2]=z*q;
    }
    normal.needsUpdate=true;
  };
  g.computeVertexNormals();
}
