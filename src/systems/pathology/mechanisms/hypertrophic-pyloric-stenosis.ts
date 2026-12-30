import type {Mechanism} from './types.ts';
import {ease,gauss,mix,seed,shade,step,tau,tissue,type P} from './shared/g04.ts';

const {sin,cos,PI,max,min,floor,round}=Math;
const N=164, radial=54, lip=.151;
const angle=(u:number)=>mix(-lip,PI+lip,u);
const s0=-4.24,s1=4.24;
const station=(j:number)=>mix(s0,s1,j/N);
const at=(s:number)=>(s-s0)/(s1-s0)*N;
const cap=(n:number)=>min(N-1,max(0,floor(n)));

// A material coordinate runs from the proximal duodenum (patient's
// right) to the antrum (left). Gastric content moves towards smaller s.
// The canal stretches at the expense of the displayed antral segment.
// All layers, vessels and contents use the same material cross sections.
function section(j:number){
  const s=station(j),an=ease(-.012,1.675,s),bulb=ease(-.978,-1.854,s);
  const body=ease(-.42,3.91,s);
  const pyl=ease(-1.482,-.866,s)*(1-ease(-.064,.56,s));
  const stretch=ease(-1.251,.258,s)*(1-ease(.258,4.24,s));
  const cy=.208-.928*gauss(s+4.525,1.093)-.616*gauss(s-1.937,1.575)+.333*ease(2.17,4.24,s);
  const cz=.053+.126*sin(.86*s)-.381*gauss(s+4.51,1.176);
  const bulbR=.62+.241*gauss(s+2.089,.788)+.034*sin(5*s);
  const r0=mix(.344,bulbR,bulb)+an*(.824+.472*body+.188*sin(1.041*s-1.31));
  // Broad longitudinal rugae in the antrum, low ridges in the bulb,
  // transverse folds only towards the descending duodenum.
  const distal=ease(-2.274,-3.856,s);
  // Cross-sectional blush of vessels embedded in submucosa. Interpolate
  // on the layer itself so no thin vessel mesh straddles the cut face.
  const plexus=[.437,2.638].map(a=>Array.from({length:9},(_,i)=>{
    const v=i/8;
    const q=.5+.154*sin(6*s+a)+.13*sin(11*s+.4*a);
    const tint=gauss(v-q,.124)*(.191+.112*sin(9*s+a)+.074*cos(13*s-3*a));
    return shade(0xf4cc94,cos(5*s+a)>.378?0x855666:0xae5949,tint);
  }));
  const fold=Array.from({length:radial+1},(_,k)=>{
    const a=angle(k/radial);
    const ruga=cos(13*a+1.16*sin(2.79*s+2*a)+.487*sin(7.71*s-3*a));
    const segment=.5+.5*cos(4.48*s+5*a);
    const valvula=cos(16.83*s+.861*sin(3.21*a+1.22*s));
    const pepper=sin(48*a+6*sin(7*s)+11*s)*cos(19*s-17*a);
    const height=mix(.052*ruga+.025*ruga*ruga,.117*ruga+.052*ruga*ruga,an)
      *(.709+.291*segment)*(1-distal)+distal*(.063*valvula+.034*valvula*valvula);
    const drift=.083*sin(7*a+1.49*s)+.026*sin(13*s-4*a)+.054*pepper;
    return {y:cos(a),z:-sin(a),height,grain:.937+.108*ruga*(1-distal)+.097*distal*valvula+drift+.046*sin(31*s-5*a+sin(9*a+17*s)),
      skin:.013*sin(4*a-4*s)+.006*sin(19*a+7*s),sheen:.972+.58*drift+.047*cos(11*s+2*a)};
  });
  return {s,an,bulb,pyl,cy,cz,r0,stretch,fold,plexus,x:s,y:cy,z:cz,r:r0,muc:0,sub:0,mus:0,long:0,skin:0,
    wave:0,level:0,fluid:0,top:0,bottom:0,depth:0,drift:0,
    mucColor:shade(0xe69178,0xeab081,bulb),coat:shade(0xc36c5c,0xd98b69,bulb)};
}
type Section=ReturnType<typeof section>;

export const mechanism:Mechanism={
  kind:'change',title:['İnfantil hipertrofik pilor stenozu','Infantile hypertrophic pyloric stenosis'],
  eye:[-.076,.134,1],center:[0,-.15,0],size:[8.88,5.15],
  note:[
    'Bebekte mide çıkışına önden bakış. Sağlıklı geçiş ile darlık aynı kesitte karşılaştırılır. Zaman, katman kalınlıkları ve akış öğretim amaçlıdır. Evreler tanı ölçütü değildir.',
    'Anterior view of the infant gastric outlet. The same section compares normal emptying with stenosis. Timing, layer thickness and flow are illustrative. The steps are not diagnostic criteria.',
  ],
  sources:[
    ['Royal Children’s Hospital Melbourne · Pyloric stenosis','https://www.rch.org.au/clinicalguide/guideline_index/Pyloric_stenosis/'],
    ['Insights into Imaging · Hypertrophic pyloric stenosis','https://pmc.ncbi.nlm.nih.gov/articles/PMC3369120/'],
    ['MSD Manual Professional · Hypertrophic pyloric stenosis','https://www.msdmanuals.com/professional/pediatrics/gastrointestinal-disorders-in-neonates-and-infants/hypertrophic-pyloric-stenosis'],
  ],
  steps:[
    step(0,[-.52065,.03315,.04859],'Açık pilor','Open pylorus',
      'Sağlıklı bebekte pilor gevşediğinde süt antrumdan kısa pilor kanalını geçerek duodenuma ulaşır. Kesitte akış sağdan sola doğrudur.',
      'When the pylorus relaxes in a healthy infant, milk passes from the antrum through the short channel into the duodenum. Flow is from right to left in this view.'),
    step(.25,[-.3234,.86242,.11583],'Dairesel kas kalınlaşır','Circular muscle thickens',
      'Pilorun dairesel düz kas tabakası belirginleşir. Kas, mukozanın dışında ve ince uzunlamasına kas tabakasının içinde kalır.',
      'The circular smooth muscle of the pylorus thickens. It lies outside the mucosa and beneath the thin longitudinal muscle layer.'),
    step(.5,[.00444,.22518,.01264],'Uzun ve dar kanal','Long, narrow channel',
      'Kalınlaşmış pilor uzar. Karşılıklı mukoza kıvrımları birbirine yaklaşır ve duodenuma geçen süt miktarı azalır.',
      'The thickened pylorus elongates. Opposing mucosal folds draw closer together and less milk reaches the duodenum.'),
    step(.75,[2.69061,.76892,.36693],'Antrumun kasılma dalgası','Antral contraction wave',
      'Kasılma pilora doğru ilerleyerek içeriği öne iter. Dar kanal yeterince açılmadığı için güçlü dalgaya rağmen mide zor boşalır.',
      'A contraction travels toward the pylorus and presses the contents forward. The narrow channel opens poorly, so little escapes despite the strong wave.'),
    step(1,[2.69298,-.65236,.52553],'Midede birikme','Gastric retention',
      'Süt daralmanın mide tarafında birikir ve antrum genişler. Beslenme sonrası giderek şiddetlenen safrasız kusma görülebilir.',
      'Milk collects on the gastric side of the obstruction and the antrum distends. Increasingly forceful, nonbilious vomiting may follow feeds.'),
  ],
  build(root){
    const {grid,tube,put,oval,run}=tissue(root,'Infant gastric outlet · mucosa, muscle and retained feed',640);
    const rows=Array.from({length:N+1},(_,i)=>section(i));
    let time=0,growth=0,elong=0,held=0,closed=0,crest=0;
    const row=(u:number)=>rows[round(u*N)];
    function update(p:Section){
      const {s,pyl,an}=p;
      // The travelling contractions are separate from persistent muscle
      // growth. They fade at the pyloric shoulder instead of traversing it.
      const wave=(.403*gauss(s-(4.04-16*time),.575)*ease(.237,.157,time)
        +.421*gauss(s-(4.18-14*(time-.277)),.539)*ease(.223,.307,time)*ease(.627,.531,time)
        +1.26*gauss(s-crest,.684)*ease(.539,.655,time)*ease(.926,.824,time))
        *ease(.241,1.36,s);
      p.wave=wave;
      p.x=s+1.018*elong*p.stretch;
      p.y=p.cy-.103*held*an+.103*wave;
      p.z=p.cz+.045*held*an;
      p.r=p.r0-(.292*closed+.012*growth)*pyl+
        .402*held*an-.981*wave+.027*an*sin(6*s+11*time);
      const shoulder=gauss(s-.226,.298)*growth;
      p.muc=.104+.041*an+.061*growth*pyl+.058*shoulder+.013*cos(11*s)+.043*wave;
      p.sub=.069+.019*cos(8.62*s)+.018*an+.019*wave;
      p.mus=.092+.131*pyl+.522*growth*pyl+.113*growth*gauss(s+.475,.625)+.153*wave+.031*an;
      p.long=.055+.016*an+.011*pyl+.014*wave;
      p.skin=.029+.005*cos(7*s);
      // The milk column drains distally before passage nearly stops.
      // The retreating distal edge is distinct from the retained volume.
      const gastric=ease(.022,1.497,s);
      const lift=.195*gauss(s-crest+.634,.46)*wave;
      const level=mix(-.237-.104*closed+.072*sin(5*s+30*time),(.741*held-.514-p.y+lift+.055*sin(5*s+19*time))/p.r,gastric);
      p.fluid=1-ease(.201,.52,time)*(1-ease(.129,.854,s));
      p.level=mix(-1,min(.716,max(-.57,level)),p.fluid);
    }
    function ripple(p:Section,j:number){
      return min(.767*p.muc,p.fold[j].height*min(1,p.r*1.36)*(1-.43*held*p.an+.301*p.wave));
    }
    function outside(p:Section){return p.r+p.muc+p.sub+p.mus+p.long+p.skin;}
    function layer(p:Section,i:number,k:number){
      const a=p.r+ripple(p,i),b=p.r+p.muc+.066*ripple(p,i),c=b+p.sub;
      const e=outside(p)+p.fold[i].skin;
      const d=c+p.mus;
      if(k<=1)return mix(a,b,k);
      if(k<=2)return mix(b,c,k-1);
      if(k<=3)return mix(c,d,k-2);
      if(k<=4)return mix(d,e-p.skin,k-3);
      return mix(e-p.skin,e,k-4);
    }
    // The two cut lips use exactly the same endpoints as the folded
    // mucosa, serosa and both transverse margins of the specimen.
    function paint(p:Section,j:number,k:number,i:number,color:number,f:number){
      const ray=p.fold[j],r=layer(p,j,k);
      put(i,p.x,p.y+ray.y*r,p.z+ray.z*r,color,f);
    }
    for(const outer of [false,true])grid(radial,N,(v,u,i)=>{
      const p=row(u),j=round(v*radial);
      paint(p,j,outer?5:0,i,outer?p.coat:p.mucColor,outer?p.fold[j].sheen:p.fold[j].grain);
    });
    const palette=[0xf0a176,0xf4cc94,0xbc5448,0xdc8066,0xf1b699];
    const counts=[5,8,12,3,2];
    for(let k=0;k<5;k++){
      const tone=palette[k];
      for(const side of [0,radial])grid(counts[k],N,(v,u,i)=>{
        const p=row(u),s=p.s,a=side===0?.7:2.26;
        const fiber=sin(33*s+1.61*cos(4*v+a)+a)+.52*cos(52*s+12*v);
        const fleck=.052*sin(25*v+13*s+sin(6*s+a));
        const light=k===2?.938+.167*fiber+fleck+.073*sin(PI*v):k===0?.953+.105*cos(41*s+a)+fleck:
          k===3?.926+.105*sin(11*v+1.74*cos(3*s)):.992+fleck;
        const pigment=k===1?p.plexus[side?1:0][round(8*v)]:tone;
        paint(p,side,k+v,i,pigment,light);
      });
      for(const j of [0,N])grid(radial,counts[k],(v,u,i)=>{
        paint(rows[j],round(v*radial),k+u,i,tone,.945+.075*sin(116*v+3*u));
      });
    }

    // Cut circular bundles seen end-on. Their long axes follow the local
    // wall slope and the centres move with the muscle, never with the food.
    const bundles=Array.from({length:60},(_,j)=>{
      const ix=round(at(-1.489+j*.036));
      return {ix,dy:seed(2*j+9),shade:seed(3*j+1)};
    });
    function detail(){
      for(const h of [-1,1]){
        const end=h===1?0:radial;
        for(let n=0;n<bundles.length;n++){
          const o=bundles[n],j=o.ix;
          if(j===bundles[n-1]?.ix)continue;
          const p=rows[j],q=rows[j-1],b=rows[j+1];
          for(let r=0;r<5;r++){
            const v=2+.184+.158*r+.039*cos(n+2*r);
            const mid=layer(p,end,v),dr=layer(b,end,v)-layer(q,end,v);
            const rot=Math.atan2(b.y-q.y+h*dr,b.x-q.x);
            const depth=min(.049,.085*p.mus)*cos(rot);
            oval(p.x,p.y+h*mid*cos(lip),p.z+sin(lip)*mid-.003,
              (.011+.009*o.dy)*(1+.35*elong),depth,.007,
              o.shade+.15*sin(r+n)> .55?0xcf6752:0xb34e45,rot);
          }
        }
      }
    }

    // Vessel paths are interpolated directly on the deforming tissue,
    // including the serosal relief at each station.
    function trace(s:number,t:number,k:number,offset:number):P{
      const f=at(s),j=cap(f),a=rows[j],b=rows[j+1],u=f-j;
      const v=t*radial,h=min(radial-1,floor(v)),g=v-h;
      const r00=layer(a,h,k)+offset,r01=layer(a,h+1,k)+offset;
      const r10=layer(b,h,k)+offset,r11=layer(b,h+1,k)+offset;
      const r0=mix(r00,r10,u)*(1-g),r1=mix(r01,r11,u)*g;
      return [mix(a.x,b.x,u),mix(a.y,b.y,u)+a.fold[h].y*r0+a.fold[h+1].y*r1,
        mix(a.z,b.z,u)+a.fold[h].z*r0+a.fold[h+1].z*r1];
    }
    for(const lower of [false,true]){
      const side=(v:number)=>lower?1-v:v;
      const start=(s:number)=>.038+.011*sin(2.65*s)+.006*sin(7.64*s);
      for(const vein of [false,true]){
        const col=vein?0x75485a:0xa93931;
        const base=(s:number)=>start(s)+(vein?.031:0);
        tube(v=>{const s=mix(s0,s1,v);return trace(s,side(base(s)),5,.013);},
          v=>(vein?.026:.021)*(.746+.31*cos(3*v)),col,N,7);
        for(let k=0;k<10;k++){
          const s0=-3.98+.821*k+(vein?.093:0);
          const span=.196+.135*seed(73+k);
          const branch=(v:number,j:number)=>{
            const s=s0+(.429+.25*cos(k))*v+.056*sin(v*8)+j*.361*v;
            return trace(s,side(base(s)+span*v+.013*sin(8*v)),5,.007);
          };
          tube(v=>branch(v,0),v=>.016*(1-.862*v),col,18,6);
          tube(v=>branch(.457+v*.339,-v),v=>.01*(1-.836*v),col,9,5);
        }
      }
    }
    // Free surface of the feed. Its back edge is interpolated on the
    // actual folded inner wall. The front edge follows the plane of the
    // cut, with the lower lip shared by the mucosa and liquid.
    function food(p:Section){
      // Walk the folded posterior wall to the actual fluid level. A
      // single idealised circle would let milk spill through rugae.
      const bottom=layer(p,radial,0);
      p.bottom=p.y+bottom*p.fold[radial].y;
      p.top=mix(p.bottom,p.y+p.r*p.level,p.fluid);
      p.drift=radial;
      p.depth=bottom*p.fold[radial].z;
      if(p.fluid<1e-7||p.top<=p.bottom){p.top=p.bottom;p.fluid=0;return;}
      let y=p.bottom;
      for(let k=radial-1;k>=0;k--){
        const r=layer(p,k,0),y1=p.y+p.fold[k].y*r;
        if(y1>=p.top){
          const f=(p.top-y)/(y1-y);
          p.drift=k+1-f;
          p.depth=mix(p.depth,p.fold[k].z*r,f);
          break;
        }
        y=y1;p.depth=p.fold[k].z*r;
      }
    }
    const waterline=(p:Section)=>p.z+sin(lip)*layer(p,radial,0);
    grid(10,N,(v,u,i)=>{
      const p=row(u),s=p.s;
      const z=mix(waterline(p),p.z+p.depth,v);
      const y=p.top+.014*p.fluid*sin(PI*v)*sin(9*s-17*v+27*time);
      put(i,p.x,y,z,0xffe6b4,.973+.045*cos(14*s+5*v+19*time));
    });
    grid(12,N,(v,u,i)=>{
      const p=row(u),s=p.s;
      const z=waterline(p);
      const fleck=.044*sin(12*s+16*v+24*time)+.032*cos(23*s-11*v+22*time);
      put(i,p.x,mix(p.bottom,p.top,v),z,v>.923?0xffeac0:0xefd19f,.799+.169*v+fleck);
    });
    // At each transverse cut the milk ends on the mucosal contour.
    for(const j of [0,N])grid(10,36,(v,u,i)=>{
      const p=rows[j],f=mix(p.drift,radial,u),h=min(radial-1,floor(f));
      const a=layer(p,h,0),b=layer(p,h+1,0);
      const y=p.y+mix(a*p.fold[h].y,b*p.fold[h+1].y,f-h);
      const d=p.z+mix(a*p.fold[h].z,b*p.fold[h+1].z,f-h);
      const crest=.014*p.fluid*sin(PI*v)*sin(9*p.s-17*v+27*time);
      put(i,p.x,mix(mix(p.top,p.bottom,u),y,v)+crest*(1-u),mix(waterline(p),d,v),
        0xe6ba84,.97-.085*v+.035*cos(27*u+9*v));
    });
    // The two sets of particles are traces within the column of milk.
    // Early transit traverses the outlet. Later material stalls and
    // recirculates upstream, with no track across the stenosis.
    function fleck(s:number,f:number,r:number,q:number,n:number){
      const u=at(s),j=cap(u),a=rows[j],b=rows[j+1],v=u-j;
      const floor=mix(a.bottom,b.bottom,v),ceiling=mix(a.top,b.top,v);
      const y=mix(floor,ceiling,f);
      const dx=b.x-a.x;
      const topSlope=(b.top-a.top)/dx,lowSlope=(b.bottom-a.bottom)/dx;
      const scale=min(r*q,.32*(ceiling-y)/(1+Math.abs(topSlope)),.32*(y-floor)/(1+Math.abs(lowSlope)),
        .105*min(a.r,b.r),.46*dx);
      if(scale<.0001)return;
      const x=mix(a.x,b.x,v),z=mix(waterline(a),waterline(b),v);
      oval(x,y,z,scale*1.86,scale,scale*.66,n%4?0xf9dfad:0xe1bb86,
        Math.atan(mix(lowSlope,topSlope,f)));
    }
    return run(t=>{
      time=t;crest=2.015-12.93*(time-.75);
      growth=ease(.041,.486,t);elong=ease(.129,.547,t);
      closed=ease(.088,.558,t);held=ease(.46,.996,t);
      for(const p of rows){update(p);food(p);}
      detail();
      for(let j=0;j<67;j++){
        const u=(seed(j+19)+2.37*min(.45,t))%1;
        const s=mix(4.19,-4.19,u);
        const q=ease(0,.04,u)*ease(1,.96,u)*ease(.442,.219,t);
        fleck(s,.16+.682*seed(j+27),.027+.018*seed(9+j),q,j);
      }
      for(let j=0;j<89;j++){
        const u=seed(j+81);
        const stroke=gauss(t-.75,.151)*gauss(u-.426,.334);
        const s=.881+3.181*u+.094*sin(17*t+u*4+j)-.43*stroke;
        const f=.144+.657*seed(j+22)+.067*cos(15*t+2*j)+.042*stroke;
        fleck(s,f,.021+.038*seed(j+71),ease(.265,.575,t),j);
      }
    });
  },
};
