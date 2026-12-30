import type {Mesh} from 'three';
import type {Mechanism} from './types.ts';
import {ease,gauss,mix,seed,shade,step,tau,tissue,type P} from './shared/g04.ts';

const {PI,sin,cos,hypot,min,max,abs,sqrt}=Math;
type XY=[number,number];
type Track=(u:number)=>XY;
type Portal={x:number;y:number;inward:number};
const R=1.7,dx=sqrt(3)*R/2;
const centres:XY[]=[[-dx,-R/2],[dx,-R/2],[0,R]];
const angle=(k:number)=>PI/6+k*PI/3;
const radial=(x:number,y:number,a:number,r:number):XY=>[x+r*cos(a),y+r*sin(a)];
const mixXY=(a:XY,b:XY,t:number):XY=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
const border=(a:number)=>3.46-.56*sin(3*a)+.064*cos(7*a)+.035*sin(13*a);
const perimeter=(a:number,r=1):XY=>radial(0,0,a,r*border(a));

// Material coordinates of a single section. The same deformation is applied to
// cell plates, sinusoidal channels, vessels and scar, including the cut edges.
function relief(x:number,y:number){
  const hill=(a:number,b:number,rx:number,ry:number,lean:number)=>{
    const q=x-a,l=y-b+lean*q;
    return max(0,1-q*q/(rx*rx)-l*l/(ry*ry))**1.48;
  };
  return .96*hill(1.21,-.66,1.49,1.5,-.31)+.84*hill(.23,1.51,1.38,1.6,.32)
    +.61*hill(-2.04,-.63,.94,1.10,-.32)+.67*hill(-1.05,-1.37,.77,.93,.38)
    +.23*hill(-.46,2.84,.78,.58,.31);
}
function field(x:number,y:number):[number,number,number,number,number,number]{
  const dome=relief(x,y);
  return [1.075*x+.057*sin(2.27*y+.71*x)+.041*cos(3*x-y),
    .885*y+.058*sin(2.93*x-.78*y)-.027*cos(4*y+x),
    .039*sin(2.64*x+1.82*y)+.036*cos(3.28*y-x)+.012*cos(8*y+7*x),
    .127*sin(2.25*y-1.43*x)+.052*sin(3.54*x+2.65*y),
    .108*sin(2.09*x+1.51*y)+.039*cos(3.67*y-1.94*x),
    dome+.043*sin(5*x-3*y)*cos(4*y)+.024*cos(7*x+3*y)];
}

// Match Three's area-weighted normals on this indexed, deforming skin.
// Using the flat arrays avoids repeated BufferAttribute method calls on
// every triangle. The instance mesh and the shared prototype are untouched.
function liveNormals(mesh:Mesh){
  const g=mesh.geometry,idx=g.getIndex()?.array;
  if(!idx)return;
  const pos=g.getAttribute('position').array,normal=g.getAttribute('normal'),n=normal.array;
  g.computeVertexNormals=()=>{
    n.fill(0);
    for(let j=0;j<idx.length;j+=3){
      const a=3*idx[j],b=3*idx[j+1],c=3*idx[j+2];
      const x=pos[c]-pos[b],y=pos[c+1]-pos[b+1],z=pos[c+2]-pos[b+2];
      const u=pos[a]-pos[b],v=pos[a+1]-pos[b+1],w=pos[a+2]-pos[b+2];
      const X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u;
      n[a]+=X;n[a+1]+=Y;n[a+2]+=Z;
      n[b]+=X;n[b+1]+=Y;n[b+2]+=Z;
      n[c]+=X;n[c+1]+=Y;n[c+2]+=Z;
    }
    for(let j=0;j<n.length;j+=3){
      const x=n[j],y=n[j+1],z=n[j+2],q=1/(sqrt(x*x+y*y+z*z)||1);
      n[j]=x*q;n[j+1]=y*q;n[j+2]=z*q;
    }
    normal.needsUpdate=true;
  };
  g.computeVertexNormals();
}

export const mechanism:Mechanism={
  title:['Karaciğer sirozu ve lobül yapısı','Cirrhosis and lobular architecture'],
  kind:'change',eye:[.116,-.55,1],center:[.01,.42,-.21],size:[8.12,6.57],
  note:[
    'Portal alanda başlayan bir örnek. Her kronik hasar siroza ilerlemez. Hücreler, akım ve zaman öğretim için ölçeklendirildi. Beş görünüm klinik evreleme değildir.',
    'One pattern of injury beginning in portal tracts. Not all chronic injury progresses to cirrhosis. Cells, flow and time are scaled for teaching. The five views are not clinical stages.',
  ],
  sources:[
    ['AASLD · A Beginner’s Guide to Liver Histopathology','https://www.aasld.org/liver-fellow-network/core-series/clinical-pearls/beginners-guide-liver-histopathology'],
    ['AASLD · Liver Biopsy Interpretation: Special Stains','https://www.aasld.org/liver-fellow-network/core-series/pathology-pearls/liver-biopsy-interpretation-special-stains'],
    ['MSD Manual · Cirrhosis','https://www.msdmanuals.com/professional/hepatic-and-biliary-disorders/fibrosis-and-cirrhosis/cirrhosis'],
  ],
  steps:[
    step(0,[-1.55428,-.60593,.21829],'Lobülde kan akımı','Blood flow in a lobule',
      'Portal ven ve hepatik arter dallarından gelen kan, hepatosit kordonları arasındaki sinüzoidlerden santral vene akar. Yeşil kesit safra kanalıdır.',
      'Blood from branches of the portal vein and hepatic artery flows through sinusoids between liver cell plates to the central vein. The green profile is a bile duct.'),
    step(.25,[-.21117,-.31613,.15957],'Süregelen hasar','Persistent injury',
      'Bu örnekte portal alan çevresinde iltihap hücreleri toplanır. Komşu hepatositler hasar görür ve kordonların düzeni bozulur.',
      'In this example, inflammatory cells collect around a portal tract. Nearby hepatocytes are injured and their plates become disorganized.'),
    step(.5,[-.27824,.13165,.20018],'Kollajen birikimi','Collagen deposition',
      'Onarım yanıtı sürdükçe açık renkli kollajen lifleri birikir. Genişleyen bağ dokusu portal alandan lobül içine uzanır.',
      'With continued repair, pale collagen fibers accumulate. The expanding connective tissue extends from the portal tract into the lobule.'),
    step(.75,[-.73576,-.01269,.14035],'Köprüleşen fibrozis','Bridging fibrosis',
      'Kalınlaşan lifli bantlar komşu portal alanları birbirine bağlar. Bu köprüler hepatosit kordonlarını ayırır ve damarların seyrini değiştirir.',
      'Thickening fibrous bands link adjacent portal tracts. These bridges separate liver cell plates and distort the course of vessels.'),
    step(1,[1.37115,-.7877,1.06855],'Nodüller ve akım direnci','Nodules and flow resistance',
      'Lifli bantlar rejenerasyon nodüllerini çevreler. Damarlar sıkışıp biçim değiştirince akıma direnç artar ve portal basınç yükselebilir.',
      'Fibrous bands surround regenerative nodules. Compression and distortion of vessels increase resistance to flow and can raise portal pressure.'),
  ],
  build(root){
    const label='Liver · hepatic plates, portal tracts and bridging septa';
    const {grid:patch,put,oval,run}=tissue(root,label,1650);
    let injury=0,scar=0,bridge=0,bulge=0,distort=0,travel=0;
    const emitters:(()=>void)[]=[];
    function surface(x:number,y:number,z:number):P{
      const [a,b,c,d,e,f]=field(x,y);
      return [a+d*distort,b+e*distort,c+f*bulge+z];
    }
    // Compile each patch only once. Each vertex has a base field, a width
    // delta and two height weights. Cells and rows of a septum share their
    // current coefficients, so only the inexpensive blends run per vertex.
    const motion=()=>({width:0,height:0,detail:0,tint:0});
    const fixed=motion(),squeeze=motion(),controls:ReturnType<typeof motion>[]=[];
    let count=0,prepared=false,weights:Float32Array;
    function grid(nx:number,ny:number,setup:(u:number,v:number,i:number)=>void){
      count+=(nx+1)*(ny+1);
      patch(nx,ny,(u,v,i)=>{
        if(!prepared)setup(u,v,i);
        const c=controls[i],j=i*16,w=c.width,b=weights;
        put(i,b[j]+w*b[j+6]+distort*(b[j+3]+w*b[j+9]),
          b[j+1]+w*b[j+7]+distort*(b[j+4]+w*b[j+10]),
          b[j+2]+w*b[j+8]+bulge*(b[j+5]+w*b[j+11])+b[j+12]*c.height+b[j+13]*c.detail,
          c.tint||b[j+14],b[j+15]);
      });
    }
    function place(i:number,x:number,y:number,z:number,color:number,light=1,depth=1,
      c=fixed,dx=0,dy=0,height=0,detail=0){
      const j=16*i,p=field(x,y);
      controls[i]=c;
      if(dx||dy){
        const q=field(x+dx,y+dy);
        for(let a=0;a<6;a++)weights[j+6+a]=q[a]-p[a];
      }
      weights.set(p,j);
      weights[j+2]=z+p[2]*depth;
      weights[j+5]=p[5]*depth;
      weights[j+12]=height;
      weights[j+13]=detail;
      weights[j+14]=color;
      weights[j+15]=light;
    }
    function bead(x:number,y:number,z:number,w:number,h:number,d:number,color:number,a=0){
      const p=surface(x,y,z);
      oval(p[0],p[1],p[2],w,h,d,color,a);
    }

    // A continuous cut surface, parenchymal edge and reverse face.
    grid(114,46,(u,v,i)=>{
      const [x,y]=perimeter(tau*u,v);
      place(i,x,y,0,0x994839,.93+.129*sin(16*x+7*y)*cos(26*y-x)+.066*sin(23*x+39*y));
    });
    grid(114,17,(u,v,i)=>{
      const [x,y]=perimeter(tau*u,1+.013*sin(PI*v)*cos(13*u+6*v));
      const tone=.82+.094*sin(149*u+2*v)+.084*cos(352*u-5*v)*sin(43*v+15*u)+.114*cos(28*u+v);
      place(i,x,y,-1.13*v,0xa45042,tone,1-v);
    });
    grid(114,15,(u,v,i)=>{
      const [x,y]=perimeter(tau*u,v);
      place(i,x,y,-1.13,0x7e3c37,.9+.085*cos(73*u+13*v),0);
    });
    const portals:Portal[]=[];
    const corners=centres.map(([x,y])=>Array.from({length:6},(_,k)=>{
      const a=angle(k),[px,py]=radial(x,y,a,R);
      const existing=portals.find(p=>hypot(px-p.x,py-p.y)<.001);
      if(existing)return existing;
      const node={x:px,y:py,inward:a+PI};
      portals.push(node);
      return node;
    }));
    // Portal, arterial and biliary profiles have separate walls and lumina.
    // Venular compression is preferentially transverse to the long axis.
    function profile(x:number,y:number,r:number,rim:number,core:number,vein=false){
      const cross=[.001,.59,.69,.82,.99,1.16,1.29],levels=[.027,.039,.091,.172,.168,.137,.021];
      grid(r>.1?26:15,6,(u,v,i)=>{
        const k=Math.round(6*v),a=u*tau,s=cross[k]*r*(1+.045*cos(3*a+2*x));
        place(i,x+s*cos(a),y+s*sin(a),levels[k],k<3?core:rim,
          .81+.16*cos(a-.8)+.085*cos(7*a)+.085*sin(9*v),1,squeeze,0,vein?-s*sin(a):0);
      });
    }

    // Hepatocyte plates. Each cell has a slightly flattened, polygonal body
    // and its own nucleus. Injury starts near selected portal tracts.
    const damage=(x:number,y:number)=>max(gauss(hypot(x,y),.7),
      .88*gauss(hypot(x+dx,y-.85),.57),.74*gauss(hypot(x,y+1.7),.61),
      .68*gauss(hypot(x-dx,y-.85),.59));
    function hepatocyte(x:number,y:number,a:number,rx:number,ry:number,n:number){
      const hit=damage(x,y),rough=seed(n*2.15),ca=cos(a),sa=sin(a);
      const thick=.095+.033*rough;
      const normal=shade(0xb55a43,0xe49567,seed(n+7.91));
      const injured=shade(0x842c32,0xb04b42,seed(n+5));
      const tones=Array.from({length:13},(_,j)=>shade(normal,injured,j/12));
      const alive=(j:number)=>1-hit*j*(.37+.59*rough);
      const cell=motion();
      grid(7,3,(u,v,i)=>{
        const b=u*tau+.123*n,r=(v<.2?.001:v<.5?.68:v<.9?1:1.06)*(1+.07*cos(3*b+n));
        const dx=rx*cos(b)*r,dy=ry*sin(b)*r;
        place(i,x+ca*dx-sa*dy,y+sa*dx+ca*dy,v===1?-.027:0,normal,
          1+.086*sin(b+2*n)-v*.27,1,cell,0,0,v===1?0:thick*(1-.65*v*v));
      });
      const nucleus=seed(n*7.77)>.11;
      const [X,Y,Z,D,E,F]=field(x+.014*ca,y+.016*sa);
      emitters.push(()=>{
        const h=cell.height=alive(injury);
        cell.tint=tones[Math.round(12*hit*injury)];
        if(!nucleus)return;
        const r=.033*(.79+.34*rough)*min(1,h*2);
        oval(X+D*distort,Y+E*distort,Z+F*bulge+thick*h+.003,r*1.21,r,r*.72,0x783c49,a);
      });
    }
    // The curved wall of each sinusoid meets both the terminal venule and
    // the portal inlet. Branches use the parent curves as their endpoints.
    function vessel(path:Track,width:number,length:number,artery=false,primary=false){
      const stations=Array.from({length:length+1},(_,j)=>{
        const u=j/length,[x,y]=path(u),a=path(max(0,u-.001)),b=path(min(1,u+.001));
        const dx=b[0]-a[0],dy=b[1]-a[1],l=hypot(dx,dy)||1;
        return {x,y,tx:-dy/l,ty:dx/l};
      });
      grid(6,length,(v,u,i)=>{
        const {x,y,tx,ty}=stations[Math.round(length*u)];
        const compression=(.23+.47*gauss(u-.72,.2))/.57;
        const w=width*(1+.125*sin(18*u+x*2));
        const off=w*cos(PI*v),lip=sin(PI*v);
        const z=primary?(.123+.034*gauss(u-.93,.094)+.031*gauss(u-.055,.055))*
          ease(.024,.076,u)*(1-ease(.86,.932,u)):.128*(artery?ease(.087,.284,u):1);
        place(i,x+off*tx,y+off*ty,z+(v===0||v===1?-.068:.012*lip),
          artery?0xba4038:lip<.76?0x9e5355:0x633344,.92+.078*cos(19*u)+.19*lip,
          1,squeeze,-off*tx*compression,-off*ty*compression);
      });
      if(primary)emitters.push(()=>{
        for(let j=0;j<3;j++){
          const u=(travel+seed(stations[0].x*17+stations[0].y*11+stations[length].x)+j/3)%1;
          const [x,y]=path(u),[a,b]=path(min(1,u+.01));
          const w=.049*ease(.053,.106,u)*(1-ease(.811,.895,u))*(1-.49*bulge);
          bead(x,y,.154,w*1.52,w,w*.69,0xf39678,Math.atan2(b-y,a-x));
        }
      });
    }
    // The same distortion field defines both edges of adjacent sectors.
    function sector(l:number,k:number,q:number,f:number):XY{
      const [cx,cy]=centres[l],a=corners[l][k],b=corners[l][(k+1)%6];
      const x=mix(a.x,b.x,f)-cx,y=mix(a.y,b.y,f)-cy;
      const ripple=.043*sin(PI*q)*(sin(9*q+3*y)+.42*cos(18*q+3*x));
      return [cx+x*q-y*ripple,cy+y*q+x*ripple];
    }
    const portalRoute=new Map<Portal,Track>();
    for(let l=0;l<3;l++){
      const [cx,cy]=centres[l];
      profile(cx,cy,.184,0x9e6663,0x522938,true);
      for(let k=0;k<6;k++){
        const a=angle(k),port=corners[l][k];
        const axis:Track=u=>sector(l,k,1-u,0);
        if(!portalRoute.has(port))portalRoute.set(port,axis);
        vessel(axis,.064,27,false,true);
        vessel(u=>sector(l,k,.905-.65*u,.48*sin(u*PI)**.68),.03,19);
        vessel(u=>sector(l,k,.807-.31*u,1-.58*sin(PI*u)),.025,12);
        for(let row=0;row<6;row++){
          const count=[1,2,3,4,4,5][row];
          for(let j=0;j<count;j++){
            const id=1000*l+k*60+row*7+j+71;
            const q=.21+.131*row+.024*(seed(id)-.5);
            const [x,y]=sector(l,k,q,(j+.5+.12*(seed(17*id)-.5))/count);
            if(portals.some(p=>hypot(x-p.x,y-p.y)<.272))continue;
            hepatocyte(x,y,a+.38+.23*seed(id+3),.143,.9*q/count+.011,id);
          }
        }
      }
    }
    // Continue the parenchyma beyond the outer tracts to the specimen edge.
    // Do not repeat these cells across shared lobular sectors.
    for(let j=0;j<45;j++){
      const a=tau*j/45;
      const [x,y]=perimeter(a);
      for(let k=0;k<6;k++){
        const f=1-(.17+.197*k)/hypot(x,y),X=x*f,Y=y*f;
        if(portals.some(p=>hypot(X-p.x,Y-p.y)<.34))continue;
        if(centres.some(([cx,cy])=>max(...[0,1,2].map(n=>abs((X-cx)*cos(n*PI/3)+(Y-cy)*sin(n*PI/3))))<dx+.07))continue;
        hepatocyte(X,Y,a,.143,.247*f,j*8+k+6018);
      }
    }
    for(const p of portals){
      const {x,y,inward}=p;
      const [ax,ay]=radial(x,y,inward+PI/3,.204);
      const [bx,by]=radial(x,y,inward-PI/3,.201);
      profile(x,y,.112,0x92717a,0x44354b);
      profile(ax,ay,.066,0xcf6249,0x841f24);
      profile(bx,by,.058,0xaab469,0x536334);
      const inlet:XY=[ax,ay];
      const end=portalRoute.get(p)!(.19);
      vessel(u=>mixXY(mixXY(inlet,end,u),radial(ax,ay,inward,.155),.62*sin(PI*u)),.033,10,true);
    }
    // Portal inflammation and periportal matrix. The fine rim is present
    // before injury. It expands most at the shared central portal tract.
    portals.forEach(({x,y},j)=>{
      const local=damage(x,y),total=Math.round(61*local);
      const collar=motion();
      grid(44,9,(u,v,i)=>{
        const a=tau*u,b=2.33*j+3*a;
        const lobes=1+.212*cos(b)+.141*sin(5*a+2*j)+.12*cos(7*a+j);
        const r=.238+.024*sin(3*a+2*j),c=cos(a),s=sin(a);
        const h=sin(PI*v)**.47*(.86+.16*cos(b)+.16*sin(5*a+2*j));
        const extent=.302*lobes*v;
        place(i,x+r*c,y+r*s,.004+.009*cos(24*v+2*sin(3*a)),
          0xe2b690,.895+.099*cos(24*v+sin(7*a))+.073*sin(17*a),1,collar,c*extent,s*extent,h);
      });
      emitters.push(()=>{
        collar.width=(.017+.206*scar*local+.084*bridge+.028*bulge)/.302;
        collar.height=.042+.164*scar*local+.093*bridge-.043*bulge;
        for(let n=0;n<total;n++){
          const a=n*2.404+j,d=.29+.305*seed(j*63+n+77);
          const [X,Y]=radial(x,y,a,d+.056*scar);
          if(hypot(X,Y)>border(Math.atan2(Y,X))-.08)continue;
          const radius=(.038+.034*seed(37*n+9))*injury*(1-.48*scar)*(1-.57*bridge);
          const h=.103+.018*sin(2*n);
          bead(X,Y,h,radius,radius*.95,radius,0xe6a09b);
          bead(X,Y,h+.55*radius,radius*.7,radius*.68,radius*.71,0x662f50);
        }
      });
    });

    // Septa extend from both ends. Their fronts meet at different times.
    // Two additional, curved bridges subdivide the original territories,
    // so a regenerative nodule need not preserve a complete lobule.
    let edge=0;
    function septum(p:Portal,q:Portal,late=0){
      const n=edge++,dx=q.x-p.x,dy=q.y-p.y,len=hypot(dx,dy);
      const nx=-dy/len,ny=dx/len;
      const local=damage(p.x,p.y),far=damage(q.x,q.y);
      const offset=late===1?.379:late===2?.121:.235*(2*seed(n+19)-1);
      const delay=late?.187:.171*(1-max(local,far))+.038*seed(n+32);
      const path=(u:number):XY=>{
        const f=sin(PI*u)*(offset+.091*sin(7*u+3*n)+.047*cos(17*u+6*n));
        return [p.x+u*dx+nx*f,p.y+u*dy+ny*f];
      };
      const strength=(u:number)=>{
        const a=.246+scar*local*.34+ease(.529+delay,.746+delay,clock)*len*.47;
        const b=.246+scar*far*.34+ease(.545+delay,.773+delay,clock)*len*.47;
        const s=u*len,t=(1-u)*len;
        return max(1-ease(a-.166,a,s),1-ease(b-.179,b,t))*
          ease(.204,.337,min(s,t));
      };
      const samples=late?42:28;
      const rows=Array.from({length:samples+1},motion);
      function band(u:number,v:number,i=-1,depth=0):P{
        const [x,y]=path(u),f=strength(u);
        const w=(.06+.048*scar+.048*bridge+.079*bulge)*sqrt(f);
        const edge=.865+.186*sin(15*u+n)+.134*cos(6*u+3*n)+.074*sin(27*u+4*v+n);
        const r=edge*(v+.078*cos(18*u+v*3+n)+.04*sin(29*u+3*n));
        const z=mix(-.044,.156+.035*bridge+.063*bulge,f)*(1-.57*v*v)
          +f*(.009*cos(16*v+2*sin(11*u+n))+.015*sin(7*u+2*n));
        if(i<0)return surface(x+w*r*nx,y+w*r*ny,z);
        const light=.941+.11*cos(16*v+2*sin(11*u+n))+.054*cos(41*u+9*v)+.054*cos(8*u+n);
        place(i,x,y,-.044*(1-.57*v*v)-.178*depth,depth?0xb07961:0xe5b990,
          light*(1-.39*depth),1,rows[Math.round(samples*u)],.235*r*nx,.235*r*ny,
          1-.57*v*v,.009*cos(16*v+2*sin(11*u+n))+.015*sin(7*u+2*n));
        return [x,y,z];
      }
      grid(12,samples,(u,v,i)=>{
        band(v,2*u-1,i);
      });
      // Deep edges anchor both sides into the cut parenchyma as the
      // scar thickens. A few spindle-shaped nuclei follow the collagen.
      for(const s of [-1,1])grid(1,samples,(u,v,i)=>{
        band(v,s,i,u);
      });
      emitters.push(()=>{
        const broad=(.06+.048*scar+.048*bridge+.079*bulge)/.235;
        for(let j=0;j<=samples;j++){
          const f=strength(j/samples),c=rows[j];
          c.width=broad*sqrt(f);
          c.height=(.2+.035*bridge+.063*bulge)*f;
          c.detail=f;
        }
        for(let k=0;k<6;k++){
          const u=.24+.107*k,v=.61*sin(35*k+n),f=strength(u);
          const [x,y,z]=band(u,v),[a,b]=band(u+.016,v);
          oval(x,y,z,.046*f,.013*f,.013*f,0xa4635c,Math.atan2(b-y,a-x));
        }
      });
    }
    const links=new Set<number>();
    for(const row of corners)row.forEach((p,j)=>{
      const q=row[(j+1)%6],a=portals.indexOf(p),b=portals.indexOf(q),id=min(a,b)*32+max(a,b);
      if(!links.has(id))septum(p,q);
      links.add(id);
    });
    septum(corners[0][3],corners[0][0],1);
    septum(corners[2][2],corners[2][0],2);

    let clock=0;
    weights=new Float32Array(count*16);
    const seek=run(t=>{
      clock=t;
      injury=ease(.018,.244,t);
      scar=ease(.266,.511,t);
      bridge=ease(.522,.774,t);
      bulge=ease(.722,1,t);
      distort=.13*scar+.31*bridge+.56*bulge;
      // Integrate a decreasing positive speed. No phase reversal on
      // deceleration, no accumulated time state when the user scrubs.
      const f=max(0,(t-.5)*2);
      travel=1.86*t-.75*(f**3-.5*f**4);
      squeeze.width=.57*bulge;
      for(const emit of emitters)emit();
    });
    prepared=true;
    const skin=root.getObjectByName(label) as Mesh;
    liveNormals(skin);
    return seek;
  },
};
