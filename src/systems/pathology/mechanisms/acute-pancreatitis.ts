import type {Mesh} from 'three';
import type {Mechanism} from './types.ts';
import {ease,gauss,mix,seed,shade,step,tau,tissue,type P} from './shared/g04.ts';

const {PI,sin,cos,hypot,sqrt,min,max,abs}=Math;
type XY=[number,number];
const J=-2.02, floor=-.36, mouth=-.56, cut=.226;
const duodenalX=-3.39, bowelRadius=.516, wall=.154;
const bileRadius=.184, lip=.057, outlet=.163, ampulla=.195;
const tail=4.24, left=-2.65, right=4.53;
const ductY=(x:number)=>mouth+.2*ease(-2.94,-2.27,x)+.766*ease(-1.775,-.238,x)
  +.6*ease(.24,4.4,x)+.052*sin(3*x)*ease(-1.64,0,x);
const bileX=(y:number)=>J+.327*ease(-.1,1.54,y)+.093*ease(.95,2.68,y);
const channel=(x:number)=>mix(outlet,ampulla,ease(-2.94,-2.65,x))
  -.083*ease(-1.76,-.1,x)-.051*ease(.23,4.49,x);
const gate=(k:number,s:number,y:number)=>{
  const r=bowelRadius+wall*k,d=(outlet+lip*k)*s;
  const c=sqrt(1-d*d/(r*r));
  return duodenalX+r*c-.077*gauss(y-mouth,.31)*c**6;
};

// The stone travels along the biliary limb, turns into the shared
// ampullary segment and exits through the papilla into the duodenum.
function stone(t:number):XY{
  if(t<.32){
    const y=mix(2.34,-.15,ease(.09,.32,t));
    return [bileX(y),y];
  }
  if(t<.395){
    const a=PI*.5*ease(.32,.395,t);
    return [J-.21*(1-cos(a)),floor+.21*(1-sin(a))];
  }
  const x=mix(J-.21,-2.814,ease(.395,.485,t))-.553*ease(.782,.958,t);
  return [x,ductY(x)-.536*ease(.876,1,t)];
}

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

export const mechanism:Mechanism={
  title:['Safra taşına bağlı akut pankreatit','Acute gallstone pancreatitis'],
  kind:'change',eye:[.054,-.237,1],center:[.219,.159,-.142],size:[8.91,5.68],
  note:[
    'İnterstisyel ödematöz pankreatit örneği. Kanallar, taş ve gövdedeki asinuslar büyütüldü. Zaman sıkıştırıldı. Hasarın tek bir mekanizması yoktur.',
    'An example of interstitial edematous pancreatitis. Ducts, stone and acini in the pancreatic body are enlarged. Time is compressed. Injury can arise through different mechanisms.',
  ],
  sources:[
    ['MSD Manual · Acute pancreatitis','https://www.msdmanuals.com/professional/gastrointestinal-disorders/pancreatitis/acute-pancreatitis'],
    ['NCBI Bookshelf · Anatomy, Abdomen and Pelvis, Pancreas','https://www.ncbi.nlm.nih.gov/books/NBK532912/'],
    ['Gut · Revised Atlanta classification of acute pancreatitis','https://gut.bmj.com/content/62/1/102'],
  ],
  steps:[
    step(0,[-2.01734,-.39461,.25381],'Duodenuma akış','Drainage into the duodenum',
      'Duodenum pankreas başını çevreler. Bu kesitte ana pankreatik kanal koledokla birleşir. Pankreas salgısı ve safra büyük duodenal papilladan bağırsağa geçer.',
      'The duodenum curves around the pancreatic head. Here the main pancreatic duct joins the common bile duct. Pancreatic juice and bile enter the bowel at the major duodenal papilla.'),
    step(.25,[-1.97416,.44291,.383],'Koledokta ilerleyen taş','Stone in the common bile duct',
      'Bir safra taşı koledoktan aşağı ilerler. Taş henüz birleşimin üzerindedir ve pankreas salgısının çıkışı açıktır.',
      'A gallstone moves down the common bile duct. It is still above the junction and pancreatic juice can drain.'),
    step(.5,[-2.81315,-.54075,.3758],'Geçici ampulla tıkanması','Transient ampullary obstruction',
      'Taş papillaya yakın ortak çıkışta takılır. Pankreas salgısının geçişi aksar ve kanal içi basınç yükselebilir.',
      'The stone lodges at the shared outlet near the papilla. Pancreatic drainage is impaired and pressure in the duct can rise.'),
    step(.75,[2.24067,1.2991,.31806],'Asiner hasar ve iltihap','Acinar injury and inflammation',
      'Salgı üreten asiner hücreler hasar görür. Büyütülmüş asinusların çevresinde iltihap hücreleri toplanır.',
      'Secretory acinar cells are injured. Inflammatory cells collect around the enlarged acini.'),
    step(1,[1.56484,.07464,.12646],'İnterstisyel ödem','Interstitial edema',
      'Taş duodenuma geçer ve akım yeniden başlar. Hücreler arasına sıvı sızdığı için pankreas bir süre şiş kalabilir. Bu örnekte nekroz yoktur.',
      'The stone passes into the duodenum and flow resumes. Fluid leakage into the interstitium can keep the pancreas swollen. This example has no necrosis.'),
  ],
  build(root){
    const label='Pancreatic lobules, ducts and major duodenal papilla';
    const {grid,put,run,oval}=tissue(root,label,950);
    let firstDynamic=Infinity;
    let edema=0,pressure=0,injury=0;
    const dots:(()=>void)[]=[];
    // Open anterior half of the duodenal C. At the descending limb the
    // medial cut edge is split around the orifice of the major papilla.
    const bend=1.045,upper=.944,lower=-1.132;
    const corner=duodenalX+bend;
    const curved=(top:boolean,u:number):P=>{
      const split=top?.91:.494;
      const a=min(1,u/split)*PI/2,x=corner-bend*cos(a);
      const ext=max(0,(u-split)/(1-split));
      const y=(top?upper:lower)+(top?1:-1)*bend*sin(a);
      return [x+ext*(top?.172:2.795),y+(top?0:.45)*ease(.602,1,ext),a];
    };
    function tint(k:number){return k===1?0xb36355:k===0?0xdc9377:k<.32?0xf4c19f:k<.76?0xd68269:0xa85249;}
    for(const top of [true,false]){
      const sign=top?1:-1;
      function sample(v:number,u:number,k:number,i:number){
        const r=bowelRadius+wall*k;
        const arc=v<.25?Math.asin((outlet+lip*k)*sin(2*PI*v)/r)
          :mix(Math.asin((outlet+lip*k)/r),PI,(v-.25)/.75);
        const c=cos(arc),s=sin(arc);
        const edge=mouth+sign*(v<.25?(outlet+lip*k)*cos(2*PI*v):0);
        const y=mix(edge,top?upper:lower,u);
        const ridge=(1-k)*ease(.31,.72,abs(y-mouth))*.059*gauss(sin(14*y+1.16*c),.422);
        const x=duodenalX+(r-ridge)*c-.077*gauss(y-mouth,.31)*max(0,c)**6;
        put(i,x,y,cut-(r-ridge)*s,tint(k),.933+.088*cos(4*arc+5*y)+ridge*1.63);
      }
      for(const k of [0,1])grid(48,top?42:20,(v,u,i)=>sample(v,u,k,i),true);
      for(const v of [0,1])grid(7,top?42:20,(k,u,i)=>sample(v,u,k,i),true);
      function arc(v:number,u:number,k:number,i:number){
        const [x,y,a]=curved(top,u),c=cos(PI*v),s=sin(PI*v);
        const ridge=mix(.059*ease(.31,.72,abs((top?upper:lower)-mouth)),.064,ease(0,.124,u))*(1-k)*gauss(sin(14*(top?upper:lower)+sign*u*(top?26:61)+1.16*c),.447);
        const r=bowelRadius+wall*k-ridge;
        put(i,x+r*c*cos(a),y-sign*r*c*sin(a),cut-r*s,tint(k),
          .921+.075*cos(17*v+16*u)+ridge*1.55);
      }
      for(const k of [0,1])grid(36,top?87:109,(v,u,i)=>arc(v,u,k,i),true);
      for(const v of [0,1])grid(7,top?87:109,(k,u,i)=>arc(v,u,k,i),true);
      grid(36,7,(v,k,i)=>arc(v,1,k,i),true);
    }


    // Cache surface positions and the displacement per unit of either
    // interstitial edema or transient duct pressure. All detail is retained.
    const palette=new Map<number,number[]>();
    function tones(c:number){
      if(!palette.has(c)){
        const tissue=c&0xffffff,pale=c>0xffffff;
        palette.set(c,Array.from({length:25},(_,i)=>shade(tissue,pale?0xffcfaa:0xc65550,i/24*(pale?.84:.54))));
      }
      return palette.get(c)!;
    }
    type Sample={x:number;y:number;z:number;dx:number;dy:number;dz:number;color:number;light:number};
    function deform(n:number,m:number,shape:(u:number,v:number)=>Sample,duct=false){
      const samples:Sample[]=[];
      let index=0;
      for(let b=0;b<=m;b++)for(let a=0;a<=n;a++){
        const p=shape(a/n,b/m);
        samples.push(p);
        if(!duct)tones(p.color);
      }
      grid(n,m,(u,v,i)=>{
        if(!u&&!v){index=0;firstDynamic=min(i,firstDynamic);}
        const q=samples[index++],w=duct?pressure:edema;
        put(i,q.x+q.dx*w,q.y+q.dy*w,q.z+q.dz*w,duct?q.color:
          palette.get(q.color)![Math.round((q.color>0xffffff?edema:injury)*24)],q.light);
      });
    }

    // Three continuous hemi-ducts. At the junction each surface uses
    // the same parametric cut line as its neighbour, with no dividing wall.
    function branch(side:number,n:number){
      function strip(v:number,u:number,k:number):Sample{
        const c=cos(PI*v),s=sin(PI*v),b=bileRadius+lip*k;
        let x:number,y:number,r:number,gain=0;
        if(!side){
          const start=floor+(ampulla+lip*k)*abs(c);
          y=mix(start,2.679,u);
          x=bileX(y)+b*c;
          r=mix(ampulla+lip*k,b,ease(0,.145,u));
        }else{
          const start=J+side*b*max(0,c);
          const end=side>0?tail:gate(k,s,mouth+(outlet+lip*k)*c);
          x=mix(start,end,u);
          r=channel(x)+lip*k;
          if(side<0)r=mix(r,outlet+lip*k,ease(.736,1,u));
          if(side>0)gain=.042*ease(-1.77,-.43,x)*(1-.67*ease(.7,tail,x));
          y=(side<0?mix(ductY(x),mouth,ease(.736,1,u)):ductY(x))+r*c;
        }
        const inner=side>0?0x517d82:side===0?0x849443:0x85915d;
        const color=k===0?inner:k<.4?0xf1cd94:k<.83?0xc48d6c:0xa9654c;
        const light=.987+.112*cos(3*PI*v+1.35*sin(13*u))+.043*sin(62*u+6*v);
        return {x,y,z:cut-r*s,dx:0,dy:gain*c,dz:-gain*s,color,light};
      }
      for(const k of [0,1])deform(24,n,(v,u)=>strip(v,u,k),true);
      for(const v of [0,1])deform(7,n,(k,u)=>strip(v,u,k),true);
      if(!side)deform(24,7,(v,k)=>strip(v,1,k),true);
      if(side>0)deform(24,8,(v,k)=>{
        const p=strip(v,1,0);
        p.x+=.064*sin(k*PI/2);
        p.y=mix(p.y,ductY(tail),k);
        p.z=mix(p.z,cut,k);
        p.dy*=1-k;p.dz*=1-k;
        return p;
      },true);
    }
    branch(-1,22);branch(1,94);branch(0,44);

    // Lobulated gland, uncinate process below the head and a tapered tail.
    // A jittered cellular field gives neighbouring lobules shared septa.
    const centers:XY[]=[];
    for(let i=0;i<19;i++)for(let j=0;j<10;j++)
      centers.push([left-.25+.427*i+.283*seed(17*i+3*j),-1.71+.392*j+.29*seed(i*4.51+j)]);
    function section(u:number,v:number){
      const x=mix(left,right,u),d=ductY(x);
      const upper=1.114+.388*ease(-1.02,-.44,x)+.624*ease(.77,3.723,x)+.053*sin(5*x);
      const lower=-1.343+.967*ease(-1.08,.129,x)+.556*ease(1.47,3.744,x)
        +.072*cos(5*x)-.174*gauss(x+.74,.348)-.12*gauss(x-1.037,.521);
      const t=(upper+lower)/2;
      const taper=sqrt(max(0,1-max(0,(left+.532-x)/.532,(x-right+.83)/.83)**2));
      const y=t+(v-.5)*(upper-lower)*taper;
      let nearest=100,second=100,id=0;
      for(let k=0;k<centers.length;k++){
        const [a,b]=centers[k],sq=(x-a)**2+(y-b)**2;
        if(sq<nearest){second=nearest;nearest=sq;id=k;}
        else if(sq<second)second=sq;
      }
      const edge=ease(.002,.073,second-nearest),facet=seed(id+101);
      const relief=.082*edge+.043*cos(11*sqrt(nearest))+.013*sin(27*x+14*y)*cos(33*y-x);
      const h=(1-.46*edge)*.072+.039*sin(12*x+v)*cos(17*y);
      const lipY=(2*v-1)*taper*(.049*edge+.027*sin(14*x+v));
      return {x,y:y+lipY,d,taper,relief,h,edge,facet};
    }
    function tissuePoint(x:number,y:number,z:number,depth=1):P{
      const g=ease(-1.52,.79,x);
      return [(x+2.56)*.029*g,(y-ductY(x))*(.076+.241*g),(.158+z*.091)*depth];
    }
    function face(u:number,v:number,k:number):Sample{
      const p=section(u,v),{x,y,relief,facet,edge}=p;
      const thick=(.5+.5*p.taper)*(.918+.234*gauss(x+1.64,.75));
      // Keep the posterior bed tangent to the ducts. Expansion is
      // directed away from the lumen in both normal and edematous tissue.
      const biliary=y>=floor?abs(x-bileX(y)):9;
      const dist=min(abs(y-p.d),biliary);
      const free=ease(.239,.432,dist);
      const bed=cut-max(channel(x)+.057,biliary<.381?bileRadius:0)-lip+.009;
      const z=mix(mix(bed,-.102+relief,free),-thick-relief*.45,k);
      const [dx,dy,dz]=tissuePoint(x,y,z,1-2*k);
      const expansion=k?1:free;
      const pigment=[0xc37853,0xe89161,0xe99d6c,0xd68b61,0xd98459][Math.floor(facet*5)];
      // As the interstitium expands, pale seams widen between lobules.
      const edematous=edge<.216&&dist>.31&&k===0;
      return {x,y,z,dx:dx*expansion,dy:dy*expansion,dz:expansion*(dz+(p.h+(edematous?.031:0))*(1-2*k)),
        color:pigment+(edematous?0x1000000:0),
        light:.762+.221*edge+.061*sin(26*x-18*y)*cos(23*y)+.056*facet};
    }
    deform(119,48,(u,v)=>face(u,v,0));
    deform(90,32,(u,v)=>face(u,v,1));
    for(const s of [0,1]){
      deform(119,15,(u,k)=>{
        const a=face(u,s,0),b=face(u,s,1),h=sin(PI*k);
        return {...a,y:a.y+(2*s-1)*h*(.037+.044*sin(57*u)**2),z:mix(a.z,b.z,k),
          dz:mix(a.dz,b.dz,k),light:a.light*(.88+.089*sin(21*k+43*u)+.055*cos(16*k-78*u))};
      });
    }


    // A magnified field of exocrine units remains on the body, with each
    // apical lumen emptying through a short tributary into the main duct.
    const acini:XY[]=[[.57,1],[1.48,1],[2.382,1],[3.255,1],[1.04,-1],[1.943,-1],[2.837,-1]];
    acini.forEach(([x,side],n)=>{
      const start=x-.224,y=ductY(x)+side*(.559+.021*cos(n));
      const [dx,dy]=tissuePoint(x,y,0);
      const angle=-side*PI/2-.19*side;
      const count=n%2?9:10,radius=.331+.036*sin(7*n);
      const rim=.087;
      function stem(u:number):XY{
        return [mix(start,x,u)+.067*sin(PI*u),mix(ductY(start)+side*channel(start)*.57,y,u)];
      }
      deform(10,18,(v,u)=>{
        const [a,b]=stem(u);
        return {x:a+.056*cos(v*PI),y:b,z:cut-.054*sin(v*PI)-.026*u-.121*(1-ease(.024,.215,u)),
          dx:dx*u,dy:dy*u,dz:.171*u,color:v===0||v===1?0xe3ab76:0x6f989c,light:.905+.121*sin(v*PI)};
      });
      deform(24,5,(u,v)=>{
        const a=tau*u;
        return {x:x+rim*v*cos(a),y:y+rim*v*sin(a),z:.132+.067*v*v,
          dx,dy,dz:.171,color:0x6b9192,light:.9+.065*cos(7*a)};
      });
      // Broad basal poles with basal nuclei and apical zymogen granules.
      for(let k=0;k<count;k++){
        const a=angle+(tau-.427)*(k+.5)/count+.212+.048*cos(12.7*k+7*n);
        const half=(tau-.427)*.508/count;
        const r=radius*(1+.133*cos(k*7+n)),color=k%3===1?0xf5ab79:0xde9169;
        deform(7,7,(u,v)=>{
          const b=a+(2*u-1)*half;
          const arc=sin(PI*u)**.46;
          const dist=mix(.078,r+.036*arc,v);
          const z=.18+.07*arc+.019*sin(PI*v)-.173*ease(.71,1,v)-.048*(1-ease(0,.26,v));
          return {x:x+dist*cos(b),y:y+dist*sin(b),z,
            dx:.044*v*cos(b)+dx,dy:.044*v*sin(b)+dy,dz:.183+.019*arc,
            color,light:.79+.174*arc+.086*cos(4*v+3*k)};
        });
        dots.push(()=>{
          const X=x+dx*edema,Y=y+dy*edema,z=.234+.198*edema;
          const dist=.732*r+.031*edema;
          oval(X+dist*cos(a),Y+dist*sin(a),z+.012,.052,.038,.035,0x774258,a);
          for(let j=-1;j<=1;j++){
            const b=a+j*.142,d=.143+.019*cos(7*k+j)+.018*edema;
            const w=.021*(1-.39*injury);
            oval(X+d*cos(b),Y+d*sin(b),z+.03,w,w,w,0xb55448);
          }
        });
      }
      dots.push(()=>{
        const X=x+dx*edema,Y=y+dy*edema;
        for(let j=0;j<12;j++){
          const b=angle+.59+5.08*((j*.618+n*.39)%1);
          const d=radius+.014+.043*seed(j+6*n)+.033*edema;
          const r=(.033+.038*seed(j+4*n))*ease(.09+.49*seed(j+n),.97,injury);
          const a=X+cos(b)*d,c=Y+sin(b)*d,z=.123+.199*edema+.025*seed(3*j);
          oval(a,c,z,r,r*.97,r,0xe6ac9a);
          for(let h=0;h<3;h++){
            const t=h*tau/3+j;
            oval(a+.332*r*cos(t),c+.332*r*sin(t),z+.623*r,.394*r,.368*r,.36*r,0x733950);
          }
        }
      });
    });

    // A thin branching microvascular bed follows the enlarged exocrine field.
    for(const s of [-1,1])for(let n=0;n<4;n++){
      const mid=.502+n*.855;
      deform(6,21,(v,u)=>{
        const x=mid+.133*sin(4*u+2*n)+.138*u;
        const y=ductY(x)+s*(.215+.522*u);
        const [dx,dy,dz]=tissuePoint(x,y,.14);
        const r=.017+.007*cos(8*u);
        return {x:x+r*cos(tau*v),y,z:.131+r*sin(tau*v),dx,dy,dz,
          color:0xa44446,light:.88+.143*sin(tau*v)};
      });
    }
    // Smaller tributaries drain the uncinate process, the neck and tail.
    // The first part of each branch is behind the cut wall of the main duct.
    for(const [x,s,len] of [[-1.55,-1,.82],[-1.31,1,.78],[-.95,-1,1.01],
      [-.58,1,.59],[-.344,-1,.82],[.125,1,.74],[3.79,-1,.49],[3.86,1,.54]]){
      deform(7,25,(u,v)=>{
        const X=x+v*.142+.057*sin(6*v+x),Y=ductY(x)+s*len*v;
        const [dx,dy,dz]=tissuePoint(X,Y,.129);
        const f=ease(.04,.225,v),r=(.035-.018*v)*(1-ease(.89,1,v));
        return {x:X+r*cos(u*PI),y:Y,z:.179*f+.059*gauss(v-.27,.111)-.034*sin(u*PI)-.136*ease(.72,1,v),
          dx:dx*v,dy:dy*v,dz:dz*ease(.27,.73,v),
          color:0x94a9a0,light:.84+.138*sin(PI*u)};
      });
    }
    // A single irregular calculus, always on the bile/ampullary side.
    let sx=0,sy=0;
    grid(27,18,(u,v,i)=>{
      const a=u*tau,b=PI*v;
      const r=.15+.003*sin(7*a+2*b)*sin(b)+.0025*sin(11*b)*cos(4*a);
      put(i,sx+r*cos(a)*sin(b),sy+r*sin(a)*sin(b),cut+r*cos(b),
        0x996025,.938+.09*sin(a*12+7*b)+.18*cos(4*a+5*b)*sin(b));
    });
    const seek=run(t=>{
      [sx,sy]=stone(t);
      const block=ease(.401,.488,t)*(1-ease(.792,.892,t));
      pressure=ease(.41,.537,t)*(1-.77*ease(.837,1,t));
      injury=ease(.482,.744,t);
      edema=ease(.622,.997,t);
      for(const emit of dots)emit();
      for(let k=0;k<18;k++){
        const a=k*2.399,b=.117*sqrt(seed(87+k));
        const r=.013+.011*seed(k+42);
        oval(sx+b*cos(a),sy+b*sin(a),cut+sqrt(.0225-b*b)-.008,r,r*.83,r,k%4?0xaf782f:0xd3a74d,a);
      }

      // Continuous phase with a plateau during impaction. Distinct streams
      // meet downstream, never reversing up the pancreatic duct.
      const slowing=(start:number)=>{
        const u=min(1,max(0,(t-start)/.076));
        return .076*u**3*(1-.5*u)+max(0,t-start-.076);
      };
      const time=t-slowing(.395)+slowing(.799);
      for(let k=0;k<16;k++){
        const u=(k/16+time*.681)%1;
        const x=mix(tail,-2.481,u),y=ductY(x);
        const h=.053*ease(0,.041,u)*(1-ease(.93,1,u))*(1-.41*block)*ease(.17,.283,hypot(x-sx,y-sy));
        oval(x,y,cut+.008,h*1.71,h,h*.8,0xb6e2dc,Math.atan2(ductY(x+.01)-y,.01));
      }
      for(let k=0;k<8;k++){
        const u=(k/8+time*1.21)%1,y=mix(2.555,floor,u),x=bileX(y);
        const r=.059*ease(.175,.285,hypot(x-sx,y-sy))*(1-.36*block);
        oval(x,y,cut,r,r*1.56,r*.8,0xbac475);
      }
      for(let k=0;k<4;k++){
        const u=(k/4+t*1.906)%1,x=mix(-2.243,-3.356,u);
        const y=ductY(x)-.427*ease(.543,1,u);
        const r=.057*(1-block)*(1-ease(.774,1,u))*ease(.172,.29,hypot(x-sx,y-sy));
        oval(x,y,cut,r*1.36,r,r,k%2?0xbadbd0:0xc0ca78,.45);
      }
    });
    // The anterior duodenal cutaway never changes, so its vertex normals
    // are kept. Only the duct, gland and stone buffers need fresh normals.
    liveNormals(root.getObjectByName(label) as Mesh,firstDynamic);
    return seek;
  },
};
