import type {Mesh} from 'three';
import type {Mechanism} from './types.ts';
import {ease,gauss,mix,seed,shade,step,tissue,type P} from './shared/g04.ts';

const {sin,cos,sqrt,abs,min,max,PI}=Math;
const X=-1.78,R=1.447,Y=-1.063,turn=R*PI/2;
const wall=.189,opening=.935,depth=.034;
const entryX=X+R;
const proximal=3.95;
const radial=36,layers=10;
const cs=Array.from({length:radial+1},(_,j)=>cos(j*PI/radial));
const sn=Array.from({length:radial+1},(_,j)=>sin(j*PI/radial));
const cutColor=(k:number)=>k===0?0xe59678:k<.23?0xf3b994:k<.56?0xf6cda3:k<.82?0xc56759:k<1?0x98423e:0xe6a085;
const margin=(k:number)=>opening-wall*k;
const gauge=(k:number)=>R+wall*k;

// The sagittal bend is described in section coordinates. The ileal
// centreline passes medially through the valve and turns superiorly.
function frame(s:number){
  const a=min(PI/2,max(0,s/R)),c=cos(a),h=sin(a);
  const x=entryX-min(0,s)-R*h;
  const y=Y+R*(1-c)+max(0,s-turn)-.18*ease(.34,3.43,-s)+.049*sin(3*s)*ease(0,1,-s);
  return {x,y,c,h};
}
type Section=ReturnType<typeof frame>;
// Match the entire rim to the cylindrical colonic wall, including the
// posterior extent of the orifice. The correction vanishes inside the bowel.
const rimWeight=(s:number)=>1-ease(0,s<0?1.06:1.55,abs(s));

export const mechanism:Mechanism={
  title:['Çocukta ileokolik invajinasyon','Ileocolic intussusception in a child'],
  kind:'change',eye:[.072,-.076,1],center:[.054,.05,-.39],size:[7.56,6.51],
  note:[
    'Boyuna açılmış bir çocuk bağırsağı örneği. Katmanlar ve mezenter damarları büyütüldü, süre sıkıştırıldı. İskemi her olguda gelişmez. İnvajinasyon şüphesi acil değerlendirme gerektirir.',
    'A longitudinal cutaway of a child’s bowel. Layers and mesenteric vessels are enlarged and time is compressed. Ischemia is not inevitable. Suspected intussusception needs urgent assessment.',
  ],
  sources:[
    ['Royal Children’s Hospital Melbourne · Intussusception','https://www.rch.org.au/clinicalguide/guideline_index/Intussusception/'],
    ['Ultrasonography · Emergency ultrasonography of the gastrointestinal tract of children','https://pmc.ncbi.nlm.nih.gov/articles/PMC5494868/'],
    ['Archives of Medical Science · Intussusception with vascular compromise in children','https://pmc.ncbi.nlm.nih.gov/articles/PMC3258819/'],
  ],
  steps:[
    step(0,[-.43,-.43,.034],'İleoçekal geçiş','Ileocecal junction',
      'Terminal ileum, ileoçekal kapaktan çekuma açılır. Çekumun kör tabanı aşağıda, çıkan kolon yukarıdadır.',
      'The terminal ileum opens into the cecum through the ileocecal valve. The blind end of the cecum lies below and the ascending colon extends upward.'),
    step(.25,[-1.77346,-.93356,.034],'İleum içeri katlanır','The ileum folds inward',
      'Bağırsak kasılmaları ileumun bir bölümünü kapaktan çekum içine ilerletir. İçeri giren duvar ön uçta kendi üzerine döner.',
      'Contractions carry part of the ileum through the valve into the cecum. The entering bowel wall folds back on itself at the leading edge.'),
    step(.5,[-1.01539,.14813,.12007],'Mezenter de sürüklenir','The mesentery is drawn in',
      'Katlanmış ileum çıkan kolona ilerler. Yağlı mezenter ve damarları, giren ve geri dönen ileum duvarlarının arasına çekilir.',
      'The folded ileum advances into the ascending colon. Fatty mesentery and its vessels are drawn between the entering and returning limbs.'),
    step(.75,[-1.15385,.75451,.15641],'Venöz göllenme ve ödem','Venous congestion and edema',
      'Boyundaki bası venöz dönüşü zorlaştırır. İçerideki venler genişler, duvar ödemle kalınlaşır ve bağırsak lümeni daralır.',
      'Compression at the neck impairs venous return. Entrapped veins distend, the bowel wall thickens with edema and the lumen narrows.'),
    step(1,[-2.3,1.91,.034],'İskemi riski','Risk of ischemia',
      'Bası sürerse arteriyel kan gelişi de azalabilir. Bu örnekte sıkışan duvarın kanlanması bozulur ve geçiş ileri derecede daralır.',
      'Persistent pressure can also reduce arterial inflow. Here the trapped wall becomes poorly perfused and the passage is severely narrowed.'),
  ],
  build(root){
    const label='Ileocolic junction · longitudinal hemisection';
    const {grid,put,oval,tube,run}=tissue(root,label,410);
    // Two parts of a single receiving colon. The opening follows the
    // lip of the returning ileum all the way round the posterior half.
    for(const above of [true,false]){
      const sign=above?1:-1,n=above?103:47;
      function receiver(u:number,v:number,k:number,i:number){
        const b=gauge(k),r=margin(k);
        const arc=Math.asin(r/b);
        const a=v<.375?Math.asin(r*sin(v*PI/.75)/b):mix(arc,PI,(v-.375)/.625);
        const c=cos(a),h=sin(a);
        const edge=Y+sign*(v<.375?r*cos(v*PI/.75):0);
        const y=mix(edge,above?3.159:-2.12,u);
        const relief=ease(.045,.281,u);
        const fold=sin(3.93*y+.41*c+.096*sin(11*y+4*a));
        const haustra=.036+.082*cos(7.86*y+.82*c)+.029*cos(3*a+2*y);
        const ridge=(1-k)*.116*gauss(fold,.25);
        const radius=b+relief*(haustra-ridge+.015*cos(15*a+14*y));
        const pigment=k===0?0xd7846b:cutColor(k);
        put(i,X+radius*c,y,depth-radius*h,pigment,
          .931+.065*cos(9*a+3*y)+.047*cos(23*a+11*y)+ridge*.99);
      }
      for(const k of [0,1])grid(48,n,(v,u,i)=>receiver(u,v,k,i),true);
      for(const v of [0,1])grid(layers,n,(k,u,i)=>receiver(u,v,k,i),true);
      if(above)grid(48,layers,(v,k,i)=>receiver(1,v,k,i),true);
      else{
        // The inferior blind pouch closes both the mucosal and serosal
        // surfaces. Use the exact terminal ring of the receiving colon.
        function pouch(u:number,v:number,k:number,i:number){
          const b=gauge(k),r=margin(k),arc=Math.asin(r/b);
          const a=v<.375?Math.asin(r*sin(v*PI/.75)/b):mix(arc,PI,(v-.375)/.625);
          const c=cos(a),h=sin(a),y=-2.12;
          const fold=sin(3.93*y+.41*c+.096*sin(11*y+4*a));
          const radius=b+.036+.082*cos(7.86*y+.82*c)+.029*cos(3*a+2*y)
            -(1-k)*.116*gauss(fold,.25)+.015*cos(15*a+14*y);
          const p=PI*u/2,d=radius*cos(p);
          put(i,X+c*d+.075*sin(p)**2,y-(.807+k*wall)*sin(p),depth-h*d,
            k===0?0xd7846b:cutColor(k),.906+.076*cos(7*a+9*u)*cos(p));
        }
        for(const k of [0,1])grid(48,26,(v,u,i)=>pouch(u,v,k,i),true);
        for(const v of [0,1])grid(layers,26,(k,u,i)=>pouch(u,v,k,i),true);
      }
    }


    let reach=0,advance=0,congestion=0,edema=0,ischemia=0,time=0;
    const update:(()=>void)[]=[];
    // Signed distance s follows the bowel towards the ascending colon.
    // k=0 always denotes mucosa, k=1 serosa, even after the hairpin.
    function ring(s:number){
      const bend=frame(s),near=rimWeight(s);
      const inside=ease(-.82,.136,s),distal=ease(0,1.09,s);
      const activity=advance*inside;
      const hypoxia=ischemia*inside*(.55+.45*ease(.27,1.8,s));
      const peak=gauss(s-reach,.399);
      const wave=gauss(s+2.84-2.54*ease(.019,.351,time),.397);
      const squeezed=.09*wave*sin(PI*ease(0,.383,time));
      const mucosa=.462-.199*activity-.185*edema*inside+.137*edema*(1-inside)
        -.022*ischemia*inside-squeezed;
      const outer=opening+(.086*advance+.116*edema)*distal;
      const going=.163+.071*edema*inside,back=wall+(.109*edema+.018*congestion)*distal;
      // The mesenteric side has the broad space. The opposite serosal
      // surfaces lie much closer together, leaving a narrow cleft.
      const oppose=max(0,outer-mucosa-going-back-.071)*distal*.919;
      const ridges=(.037+.021*sin(6*s))*(1-.68*inside*advance)*(1-peak);
      return {...bend,s,near,mucosa,outer,going,back,oppose,ridges,
        shade:min(1,.45*congestion*inside+.55*hypoxia),peak};
    }
    const gradient=Array.from({length:layers+1},(_,j)=>{
      const k=j/layers,a=cutColor(k);
      return Array.from({length:65},(_,m)=>shade(a,k<.26?0x6d2641:k<.62?0xad5764:0x532638,m/64));
    });
    type Band=ReturnType<typeof ring>;
    const base=ring(0);
    // Normal offsets at the mouth place the layers on the real medial
    // cut edge. No surrogate closing plane blocks the ileal lumen.
    let first=Infinity;
    function deposit(i:number,b:Section,r:number,c:number,h:number,k:number,
      near:number,tone:number,light:number){
      const u=r*c,z=r*h,g=gauge(k);
      const offset=near*(sqrt(max(0,g*g-z*z))-R);
      const color=gradient[Math.round(k*layers)][Math.round(64*tone)];
      put(i,b.x+b.h*u+offset,b.y+b.c*u,depth-z,color,light);
    }
    type Profile=(a:number,j:number,i:number,k:number)=>void;
    function sleeve(n:number,plot:Profile){
      for(const k of [0,1])grid(radial,n,(v,u,i)=>plot(Math.round(v*radial),Math.round(u*n),i,k));
      for(const a of [0,radial])grid(layers,n,(k,u,i)=>plot(a,Math.round(u*n),i,k));
    }
    // Entering and returning limbs share the innermost and outermost
    // rows of the tip. The upstream cut end stays open throughout.
    for(const returning of [false,true]){
      const n=returning?64:121;
      const sections:Band[]=Array(n+1).fill(base);
      update.push(()=>{
        for(let j=0;j<=n;j++)sections[j]=ring(mix(returning?0:-proximal,reach,j/n));
      });
      function plot(a:number,j:number,i:number,k:number){
        // The first station also occurs on both lips and on the cut end.
        // Keep the lowest index so the entire moving limb is relit.
        if(first===Infinity)first=i;
        const b=sections[j],c=cs[a],h=sn[a];
        const f=returning?b.outer-b.oppose*(1-c)*.5-b.back*k:b.mucosa+b.going*k;
        const shift=b.s+(returning?-1:1)*reach*.425;
        const texture=sin(14*shift+.85*c+sin(3*shift))**4;
        const fold=returning?.024*ease(0,.553,b.s)*(1-b.peak):b.ridges;
        const r=f+(returning?1:-1)*fold*((1-k)*texture+.19*cos(20*shift+5*h));
        const lit=.937+.054*cos(9*shift+3*h)+.061*cos(17*h+2*c)+.074*texture-.07*b.shade;
        deposit(i,b,r,c,h,k,b.near,b.shade,lit);
      }
      sleeve(n,plot);
      if(!returning)grid(radial,layers,(v,k,i)=>plot(Math.round(v*radial),0,i,k));
    }
    // The leading turn is an actual semicircular roll of each layer.
    // The reflected mucosal side faces the receiving colon, while the
    // two serosal faces flank the entrained mesentery.
    const turns=29;
    let tip=base;
    const angles=Array.from({length:turns+1},(_,j)=>{
      const a=PI*j/turns;
      return {sin:sin(a),u:.5-.5*cos(a)};
    });
    update.push(()=>{tip=ring(reach);});
    sleeve(turns,(a,j,i,k)=>{
      const c=cs[a],h=sn[a],bend=angles[j];
      const lo=tip.mucosa+tip.going*k,hi=tip.outer-tip.oppose*(1-c)/2-tip.back*k;
      const r=mix(lo,hi,bend.u);
      const s=reach+.5*(hi-lo)*bend.sin;
      const lit=.973+.056*cos(11*h+3*bend.u)+.042*sin(6*bend.u+2*c);
      deposit(i,frame(s),r,c,h,k,rimWeight(s),tip.shade,lit);
    });


    // A continuous mesenteric fold. The root remains outside the bowel.
    // The mobile end follows the entering ileum, never crossing the lumen.
    const samples=120;
    const fanRows=Array.from({length:samples+1},()=>({
      x:0,y:0,nx:0,ny:0,span:0,s:0,tension:0,neck:0,edge:0,
    }));
    update.push(()=>{
      const end=reach;
      for(let j=0;j<=samples;j++){
        const u=j/samples,s=mix(-3.781,end,u),b=ring(s);
        const open=ease(.019,3.76,-s);
        const r=b.mucosa+b.going;
        const p=fanRows[j];
        p.s=s;
        p.x=b.x+b.h*r+wall*b.near;
        p.y=b.y+b.c*r;
        p.span=max(.033,b.outer-b.back-r)+(2.793+.12*cos(3*s)+.042*sin(13*s))*open;
        p.nx=b.h*p.span-1.13*open;
        p.ny=b.c*p.span;
        p.tension=congestion*ease(.042,1.07,s);
        p.neck=congestion*gauss(s-.018,.266);
        p.edge=1-ease(.91,1,u);
      }
    });
    function sheet(i:number,j:number,f:number,bottom:boolean){
      const p=fanRows[j],v=j/samples,a=v*41+f*13;
      const grain=.58*sin(a+1.5*sin(32*v))+.29*cos(68*v-11*f)+.13*sin(21*f);
      const z=.022*grain*sin(PI*f);
      let x=p.x+f*p.nx,y=p.y+f*p.ny;
      // At the apex the outermost edge of the mesentery follows the
      // serosal arc between the two limbs, not a flat transverse edge.
      if(v>.895){
        const r=tip.mucosa+tip.going+f*p.span;
        const s=reach+p.span*sqrt(f*(1-f));
        const b=frame(s),w=ease(.895,1,v);
        x=mix(x,b.x+b.h*r+wall*rimWeight(s),w);
        y=mix(y,b.y+b.c*r,w);
      }
      const thick=bottom?.113:0;
      put(i,x,y,depth+z-thick,bottom?0xc28951:0xe2a968,
        .982+.106*grain+.062*cos(83*v-16*f)+.05*sin(21*f));
    }
    for(const bottom of [true,false])grid(15,samples,(f,u,i)=>sheet(i,Math.round(u*samples),f,bottom));
    for(const f of [0,1])grid(1,samples,(v,u,i)=>sheet(i,Math.round(u*samples),f,!!v));
    for(const j of [0,samples])grid(15,1,(f,v,i)=>sheet(i,j,f,!!v));
    const gold=Array.from({length:8},(_,i)=>shade(0xd99d59,0xf4d289,i/7));
    const fat=Array.from({length:231},(_,j)=>({
      row:Math.round(mix(2,114,seed(81+j*2.56))),f:.096+.816*seed(j+13),
      size:.114+.101*seed(j+51),angle:j*2.4,
    }));
    // Width depends on pressure at the neck, not vessel colour alone.
    // The venous segment on the trapped side distends before arterial flow falls.
    function vessel(u:number,vein:boolean,branch=0):P{
      const v=(branch?mix(.118*branch,.118*branch+.193,u):u)*samples;
      const j=min(samples-1,Math.floor(v)),a=fanRows[j],b=fanRows[j+1],w=v-j;
      const f=(vein?.684:.335)+.053*sin(v*.154)+(branch?-u*.277:0)
        -(branch?0:(vein?.523:.286)*ease(.896,1,u));
      const h=depth+min(.047,mix(a.span,b.span,w)*.092)*(branch?1-.67*u:1);
      return [mix(a.x,b.x,w)+f*mix(a.nx,b.nx,w),
        mix(a.y,b.y,w)+f*mix(a.ny,b.ny,w),h];
    }
    function caliber(u:number,vein:boolean){
      const p=fanRows[Math.round(u*samples)];
      const normal=vein?.052:.042;
      const response=vein?(1+.856*p.tension-.616*p.neck):(1-.61*ischemia*ease(-.358,.18,p.s));
      return min(normal*response,p.span*.173)*(.098+.902*p.edge);
    }
    const blues=Array.from({length:42},(_,j)=>shade(0x526e91,0x493856,j/41));
    const reds=Array.from({length:42},(_,j)=>shade(0xc34937,0x813b41,j/41));
    for(const vein of [false,true]){
      tube(u=>vessel(u,vein),u=>caliber(u,vein),u=>{
        const r=fanRows[Math.round(u*samples)];
        return vein?blues[Math.round(41*r.tension)]:reds[Math.round(41*ischemia*ease(-.19,.59,r.s))];
      },samples,10);
      for(let k=1;k<=6;k++)tube(u=>vessel(u,vein,k),
        u=>caliber(.118*k+.193*u,vein)*(.61-.413*u),vein?0x676988:0xc75541,23,7);
    }

    // Vasa recta continue to the bowel attachment along the entrained
    // segment. End each twig on the mesenteric border of the entering limb.
    for(let k=0;k<8;k++)for(const vein of [false,true]){
      const u=.515+.054*k;
      tube(v=>{
        const [x,y,z]=vessel(u,vein),b=fanRows[Math.round(samples*(u+.025))];
        return [mix(x,b.x,v)+.019*sin(v*PI),mix(y,b.y,v),mix(z,depth+.013,v)];
      },v=>caliber(u,vein)*.406*(1-.57*v),vein?0x665880:0xbc5841,9,6);
    }
    // Integrals of smooth decelerations keep the pulse direction stable
    // and allow arbitrary jumps along the timeline without previous state.
    function integral(t:number,start:number,end:number){
      const d=end-start,u=min(1,max(0,(t-start)/d));
      return d*u**3*(1-u*.5)+max(0,t-end);
    }
    const seek=run(t=>{
      time=t;
      advance=ease(.022,.309,t);
      reach=.028+1.024*ease(.018,.25,t)+1.753*ease(.25,.521,t)+.822*ease(.521,.862,t);
      congestion=ease(.451,.755,t);
      edema=ease(.527,.863,t);
      ischemia=ease(.768,.996,t);
      for(const action of update)action();
      for(const {row,f,size,angle} of fat){
        const p=fanRows[row],r=min(size,p.span*.139)*(1-.72*ease(.87,1,row/samples));
        oval(p.x+p.nx*f,p.y+p.ny*f,depth-.017,r*1.12,r*.825,r*.257,
          gold[row%gold.length],angle);
      }
      for(const vein of [true,false]){
        const amount=vein?congestion:ischemia;
        const flow=vein?t-.946*integral(t,.45,.755):t-.84*integral(t,.777,.99);
        for(let i=0;i<8;i++){
          const v=(i/8+flow*.953)%1,u=vein?1-v:v;
          const [x,y,z]=vessel(u,vein);
          const r=caliber(u,vein)*(.803-.329*amount)*ease(0,.035,v)*(1-ease(.949,1,v));
          oval(x,y,z+caliber(u,vein)*.762,r,r*.87,r*.61,vein?0x93a9bc:0xf88b63);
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
