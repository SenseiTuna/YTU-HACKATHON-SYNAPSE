import { BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, DoubleSide, Color, Vector3 } from 'three';
import type { Mechanism } from './types.ts';
import { type Studio, type P, studio, pi, tau, sin, cos, ease, hash, mix, lerp } from './shared/g01/tissue.ts';

// Excised mitral apparatus. +Y is atrial, +X posterior, Z follows the
// commissural axis. The anterolateral half of the chamber wall is cut away.
const sq=(x:number)=>x*x;
const bell=(x:number)=>Math.exp(-x*x);
const height=(v:number)=>.426-.223*v*v;
const breadth=1.505;
const hinge=(v:number)=>.133*v*v;
const wave=(t:number)=>({
  closed:ease(t,.114,.243)*(1-ease(t,.34,.543))+ease(t,.691,.889),
  shortening:ease(t,.221,.345)*(1-ease(t,.389,.565))+ease(t,.857,1),
  seed:ease(t,.056,.243),grow:ease(t,.247,.504),
  injury:ease(t,.456,.682),hole:ease(t,.539,.749),jet:ease(t,.894,.957),
  phase:t*26,
});
type Cycle=ReturnType<typeof wave>;
const hu=.47,hv=.148,ru=.222,rv=.16;
const attachment:[number,number]=[.779,-.121];

// Each depth through the saddle has one shared coaptation curve. In systole
// both intact free edges meet even after the perforation has opened.
function leaflet(q:Cycle,back:boolean,u:number,v:number):P{
  const sign=back?1:-1,c=q.closed,h=Math.sqrt(Math.max(0,1-v*v));
  const cleft=back?bell((Math.abs(v)-.438)/.075):0;
  const annulus=hinge(v)+sign*1.286*h;
  const arch=.188+.047*cos(2*pi*v)+.052*bell((Math.abs(v)-.438)/.083);
  const edge=hinge(v)+h*(arch+sign*(.572+.07*cleft)*(1-c));
  const billow=sin(pi*u)*h;
  const x=mix(annulus,edge,u)+sign*billow*(.073-.052*c+.047*cleft);
  const drop=mix(back?.979-.134*cleft:1.213,.209,c);
  const y=height(v)-h*drop*u+billow*(.078+.127*c-.052*cleft+.019*cos(15*v));
  return [x,y,breadth*v];
}
function basis(q:Cycle){
  const a=1.09-.91*q.closed,co=cos(a),si=sin(a);
  const n:P=[-si,co,0],along:P=[-co,-si,0];
  return {n,along};
}
const offset=(p:P,n:P,k:number):P=>[p[0]+k*n[0],p[1]+k*n[1],p[2]+k*n[2]];
const angle=(a:number,u:number)=>mix(-1.389,0,ease(u,.16,.93))*(1-a)+mix(2.939,2.36,ease(u,.22,1))*a;
// Batch the many small moving cords and fibres by anatomy. Keep the same
// indexed tubes throughout, with a radial normal and one sample per station.
type Fibre=(name:string,color:string,r:number|((u:number)=>number),path:(u:number)=>P,
  segments:number,ref?:P,sides?:number)=>void;
function bundles(s:Studio){
  type Strand={color:Color;radius:Float32Array;line:(u:number)=>P;ref:Vector3;centres:Vector3[];sides:number};
  const all=new Map<string,Strand[]>();
  const add:Fibre=(name,col,r,line,n,ref=[0,0,1],sides=8)=>{
    const group=all.get(name)??[];
    const radius=Float32Array.from({length:n+1},(_,i)=>typeof r==='number'?r:r(i/n));
    group.push({color:new Color(col),line,ref:new Vector3(...ref),radius,sides,
      centres:Array.from({length:n+1},()=>new Vector3())});
    all.set(name,group);
  };
  function finish(){
    for(const [name,group] of all){
      const count=group.reduce((n,c)=>n+c.sides*c.centres.length,0);
      const g=new BufferGeometry(),idx:number[]=[],colors:number[]=[];
      const pos=new Float32BufferAttribute(new Float32Array(count*3),3);
      const normals=new Float32BufferAttribute(new Float32Array(count*3),3);
      const dx=new Float32Array(count),dy=new Float32Array(count);
      let start=0;
      for(const {centres,sides,color} of group){
        for(let i=0;i<centres.length;i++)for(let j=0;j<sides;j++){
          const a=start+i*sides+j,b=start+i*sides+(j+1)%sides;
          if(i)idx.push(a-sides,b-sides,a,a,b-sides,b);
          const shade=.948+.091*hash(a);
          colors.push(color.r*shade,color.g*shade,color.b*shade);
          dx[a]=cos(tau*j/sides);dy[a]=sin(tau*j/sides);
        }
        start+=sides*centres.length;
      }
      g.setAttribute('position',pos);g.setAttribute('normal',normals);
      g.setAttribute('color',new Float32BufferAttribute(colors,3));g.setIndex(idx);
      const mesh=new Mesh(g,new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.597}));
      mesh.name=name;s.root.add(mesh);
      const d=new Vector3(),x=new Vector3(),y=new Vector3(),h=new Vector3();
      s.drive(()=>{
        let k=0;
        for(const {line,ref,radius,centres,sides} of group){
          const n=centres.length-1;
          for(let i=0;i<=n;i++)centres[i].set(...line(i/n));
          for(let i=0;i<=n;i++){
            const p=centres[i];
            d.subVectors(centres[Math.min(n,i+1)],centres[Math.max(0,i-1)]).normalize();
            x.crossVectors(d,ref).normalize();y.crossVectors(d,x);
            for(let j=0;j<sides;j++,k++){
              h.copy(x).multiplyScalar(dx[k]).addScaledVector(y,dy[k]);
              normals.setXYZ(k,h.x,h.y,h.z);
              h.multiplyScalar(radius[i]).add(p);
              pos.setXYZ(k,h.x,h.y,h.z);
            }
          }
        }
        pos.needsUpdate=true;normals.needsUpdate=true;g.boundingSphere=null;g.boundingBox=null;
      });
    }
  }
  return {add,finish};
}

// The ventricular wall and intact anterior leaflet are affine in their
// respective phase. Sample both endpoints once and only interpolate at seek.
function linearSheet(s:Studio,name:string,color:string,n:number,k:number,
  sample:(u:number,v:number,b:number)=>P,phase:()=>number,grain:number){
  const mesh=s.sheet(name,color,n,k,(u,v)=>sample(u,v,0),false,grain);
  const g=mesh.geometry,pos=g.attributes.position,rest=pos.array.slice();
  const delta=new Float32Array(rest.length);
  for(let j=0,h=0;j<=k;j++)for(let i=0;i<=n;i++){
    const p=sample(i/n,j/k,1);
    for(let z=0;z<3;z++,h++)delta[h]=p[z]-rest[h];
  }
  let previous=0;
  s.drive(()=>{
    const v=phase();
    if(previous===v)return;
    if(v===0)pos.array.set(rest);
    else for(let i=0;i<delta.length;i++)pos.array[i]=rest[i]+v*delta[i];
    pos.needsUpdate=true;g.computeVertexNormals();g.boundingBox=null;g.boundingSphere=null;
    previous=v;
  });
  return mesh;
}
function myocardium(s:Studio,q:Cycle,fibre:Fibre){
  function wall(u:number,a:number,h=0,b=q.shortening):P{
    const v=-sin(a),top=ease(u,.35,1);
    const r=mix(1.58+.131*sin(pi*u)-.356*b,1.286,top);
    const w=.359*(1+.26*b)*(1-.47*top)*h;
    const z=mix(1.574+.153*sin(pi*u)-.32*b,breadth,top);
    return [mix(-.068,hinge(v),top)+(r+w)*cos(a),height(v)-(1-u)*(2.735-.35*b),v*(z+w)];
  }
  for(const h of [0,1]){
    const m=linearSheet(s,h?'Ventricular muscle':'Left ventricular endocardium',h?'#a0493f':'#803738',38,45,
      (u,v,b)=>wall(u,angle(v,u),h,b),()=>q.shortening,.085);
    if(!h){
      const colors=m.geometry.attributes.color;
      for(let i=0;i<colors.count;i++){
        const k=.57+.41*sq(cos(pi*Math.floor(i/39)/45));
        colors.setXYZ(i,colors.getX(i)*k,colors.getY(i)*k,colors.getZ(i)*k);
      }
    }
  }
  for(const v of [0,1])for(const [l,r,col] of [[0,.081,'#df9775'],[.081,.915,'#aa5045'],[.915,1,'#d58162']] as const)
    linearSheet(s,'Cut myocardium',col,39,6,(u,w,b)=>wall(u,angle(v,u),mix(l,r,w),b),()=>q.shortening,.116);
  for(const u of [0,1])linearSheet(s,'Ventricular cut rim','#bf6653',45,5,(v,w,b)=>wall(u,angle(v,u),w,b),()=>q.shortening,.08);
  for(let j=0;j<13;j++){
    const a=.052+j*.073;
    fibre('Trabeculae carneae',j%3?'#974c44':'#ac5548',u=>.015+.046*sin(pi*u),u=>{
      const y=.037+.531*u+.055*hash(j);
      return wall(y,angle(a+.026*sin(5*u+j),y),-.14*sin(pi*u));
    },16,[1,0,0],7);
  }

  // The atrial cuff shares the posterior hinge line with the ventricular
  // cut. The open anterior side excludes the aortic outflow from the specimen.
  function atrium(u:number,v:number,h:number):P{
    const a=2.36*v,z=-sin(a),bulge=sin(u*pi*.85);
    return [hinge(z)+(1.286+.315*bulge+h)*cos(a),height(z)+1.694*u+.102*u*sin(4*a),
      z*(breadth+.295*bulge+h)];
  }
  for(const h of [0,.138])s.sheet('Left atrial cuff',h?'#ae5447':'#7b3438',32,42,(u,v)=>atrium(u,v,h),false,.063);
  for(const v of [0,1])s.sheet('Atrial cut edge','#e49375',32,5,(u,w)=>atrium(u,v,.138*w),false,.079);
  s.sheet('Atrial cut rim','#d48069',42,5,(v,w)=>atrium(1,v,.138*w),false);
  for(let j=0;j<8;j++){
    const path=Array.from({length:17},(_,i)=>atrium(.143+.049*j+.426*i/16,.048+.111*j+.05*sin(.173*i+j),.142));
    s.tube('Atrial vessels',j%2?'#923f3b':'#a35a4c',.012,path,21);
  }
  const ring=Array.from({length:121},(_,i)=>{
    const a=tau*i/120,v=sin(a);
    return [hinge(v)+1.286*cos(a),height(v),breadth*v] as P;
  });
  s.tube('Fibrous mitral annulus','#d89b74',.062,ring,120);

  // Both papillary muscles send a fan to both leaflets on their own half
  // of the valve. The bifurcation, trunk and distal insertion share points.
  function pap(side:number,u:number):P{
    const a=side>0?-1.193:1.782;
    const p=wall(.086,a),b=q.shortening;
    const tip:P=[.079+.211*side,-1.074+.088*b+.064*side,side*(1.036-.117*b)];
    const x=lerp(p,tip,u);
    x[2]-=.068*side*sin(pi*u);
    x[0]+=.061*sin(1.21*pi*u);
    return x;
  }
  s.cells('Papillary muscle heads','#bd6451',2,(o,i)=>{
    const side=i?1:-1;
    o.position.set(...pap(side,.975));o.scale.set(.112,.123,.104);
    o.rotation.set(-.367*side,0,.086);
  });
  for(const side of [-1,1]){
    fibre('Papillary muscle','#bd6050',u=>.089+.165*sin(pi*(.066+.934*u))**.73,
      u=>pap(side,u),30,[1,0,0],16);
    for(let j=0;j<5;j++)fibre('Papillary fibres',j%2?'#cf7059':'#a94f41',
      u=>.012+.006*sin(pi*u),u=>{
        const k=.066+.848*u,p=pap(side,k),a=tau*j/5+.291*k;
        const w=.084+.157*sin(pi*(.066+.934*k))**.73;
        const d=pap(side,k+.001),z=d[2]-p[2],y=d[1]-p[1],l=w/Math.hypot(z,y);
        return [p[0]+w*cos(a),p[1]-l*z*sin(a),p[2]+l*y*sin(a)];
      },20,[1,0,0],6);
    for(const back of [false,true])for(let j=0;j<3;j++){
      const v=side*(.204+.281*j);
      const attach=(i:number)=>{
        const p=leaflet(q,back,i===0?.814:.981,v+.096*side*i);
        return back?offset(p,basis(q).n,-.022):p;
      };
      const ends:P[]=[];
      let root:P,fork:P;
      s.drive(()=>{
        root=pap(side,1);
        for(let i=-1;i<=1;i++)ends[i+1]=attach(i);
        fork=lerp(root,ends[1],.569);
        // Slack chordae sweep beneath the open free edge, then tighten.
        const slack=1-q.closed;
        fork[1]-=slack*(.246-.055*j);
        fork[0]+=(back?1:-1)*(.039+slack*(.313-.038*j));
      });
      // A common tangent rounds the slack cords through the fork.
      function strand(u:number,i:number){
        const stem=i<0,a=stem?root:fork,b=stem?fork:ends[i],p=lerp(a,b,u);
        const k=stem?u*u*(u-1):u*sq(1-u);
        for(let j=0;j<3;j++)p[j]+=k*(.499*(ends[1][j]-root[j])-(b[j]-a[j]));
        if(!stem)p[0]+=(back?1:-1)*.035*(1-q.closed)*sq(sin(pi*u));
        return p;
      }
      fibre('Chordal trunk','#dcb48e',.018,u=>strand(u,-1),8,[0,0,1],6);
      for(let i=0;i<3;i++)fibre('Chordae tendineae','#f3d5ac',.0115,u=>strand(u,i),7,[0,0,1],6);
    }
  }
}


// A radial grid ending on all four sides of the posterior leaflet opens
// a real hole. The two tissue faces and the torn rim use the same boundary.
function cusps(s:Studio,q:Cycle,fibre:Fibre){
  const rays=144,rows=18;
  const grid=Array.from({length:rays+1},(_,i)=>{
    const p=4*(i%rays)/rays;
    const u=p<1?p:p<2?1:p<3?3-p:0;
    const v=p<1?-1:p<2?2*p-3:p<3?1:7-2*p;
    const a=Math.atan2((v-hv)/rv,(u-hu)/ru);
    const f=1+.061*sin(7*a+.76)+.035*cos(13*a)+.027*sin(19*a);
    return {u,v,x:ru*f*cos(a),z:rv*f*sin(a),fold:sin(11*a)};
  });
  const positions:P[]=new Array((rays+1)*(rows+1));
  let n=basis(q).n;
  function prepare(){
    n=basis(q).n;
    for(let j=0,index=0;j<=rows;j++){
      const k=j/rows,w=.024*q.hole*sq(1-k)*sq(1-k);
      for(const a of grid){
        const u=mix(hu+a.x*q.hole,a.u,k),v=mix(hv+a.z*q.hole,a.v,k);
        const p=leaflet(q,true,u,v);
        p[0]+=n[0]*w*a.fold;p[1]+=n[1]*w*a.fold;
        positions[index++]=p;
      }
    }
  }
  prepare();s.drive(prepare);
  function perforated(index:number,k:number,h:number){
    return offset(positions[index+Math.round(k*rows)*(rays+1)],n,h);
  }
  for(const h of [-.023,.023]){
    const m=s.sheet(h>0?'Atrial face of posterior leaflet':'Ventricular face of posterior leaflet',
      h>0?'#edbd91':'#ce8b69',rays,rows,(u,v)=>perforated(Math.round(u*rays),v,h),true,.091);
    const c=m.geometry.attributes.color,base=c.array.slice(),weight=new Float32Array(c.count);
    for(let i=0;i<weight.length;i++){
      const a=grid[i%(rays+1)],k=Math.floor(i/(rays+1))/rows;
      weight[i]=bell(k*Math.hypot((a.u-hu)/.306,(a.v-hv)/.242))*(.83+.17*hash(i));
    }
    let previous=0;
    s.drive(()=>{
      if(previous===q.injury)return;
      previous=q.injury;
      for(let i=0;i<c.count;i++){
        const w=q.injury*weight[i],j=3*i;
        c.setXYZ(i,base[j]*(1-.41*w),base[j+1]*(1-.897*w),base[j+2]*(1-.871*w));
      }
      c.needsUpdate=true;
    });
  }
  s.sheet('Perforation rim','#9e3d31',rays,4,(u,v)=>perforated(Math.round(u*rays),0,.023*(1-2*v)),true,.15);
  const beats=[q,{...q,closed:1}];
  linearSheet(s,'Anterior leaflet','#e8be99',27,61,(u,v,b)=>leaflet(beats[b],false,u,2*v-1),()=>q.closed,.077);
  for(const back of [false,true]){
    fibre(back?'Posterior free edge':'Anterior free edge','#f3cc9d',.026,
      u=>leaflet(q,back,1,2*u-1),68,[0,1,0]);
    for(let j=0;j<6;j++){
      const v=-.847+j*.339;
      if(back&&Math.abs(v-hv)<.231)continue;
      fibre('Valvular fibres','#e0ae83',u=>.007*sin(pi*u),u=>{
        const p=leaflet(q,back,u,v+.029*sin(pi*u));
        return back?offset(p,n,.023):[p[0],p[1]+.003,p[2]];
      },17,[0,0,1],5);
    }
  }
}
type MatrixPoint=(x:number,y:number,z:number)=>P;
function vegetation(s:Studio,q:Cycle){
  // Local coordinates of the fibrin matrix: x toward the free edge,
  // y away from the atrial face, z along the commissural direction.
  const pose=()=>{
    const base=leaflet(q,true,...attachment),{n,along}=basis(q);
    const tilt=.064+.24*sin(q.phase+.72)+.077*q.closed;
    const c=cos(tilt),k=sin(tilt),g=q.grow;
    const spread=q.seed*(.45+.55*g),length=q.seed*(.219+.781*g);
    const place:MatrixPoint=(x,y,z)=>{
      const a=x*spread*c+y*length*k,b=.021+y*length*c-x*spread*k;
      return [base[0]+a*along[0]+b*n[0],base[1]+a*along[1]+b*n[1],
        base[2]+z*spread+y*y*length*(.139*sin(q.phase-1)-.223)];
    };
    return {base,place,spread,length};
  };
  let m=pose();
  s.drive(()=>{m=pose();});
  // Small, adherent nidus precedes the irregular mobile lobules.
  s.cells('Platelet and fibrin deposit','#bb6f42',21,(o,i)=>{
    const a=tau*i/21,f=Math.sqrt(hash(i+8));
    o.position.set(...m.place(.147*f*cos(a),.024+.021*hash(i+262),.219*f*sin(a)));
    const r=(.049+.057*hash(i+56))*q.seed;
    o.scale.set(r,r*.632,r);o.rotation.set(0,0,1.09-.91*q.closed);
  });
  s.cells('Bacteria at the attachment','#874336',23,(o,i,t)=>{
    const a=tau*i/23,p=m.place(.116*cos(a),.102+.091*hash(i+35),.132*sin(a));
    const f=ease(t,.045+.082*hash(i+33),.18+.051*hash(i+55));
    const start:P=[-.082+.451*hash(i+101),1.509+.416*hash(i+13),-.133+.538*hash(i+3)];
    const size=.035*ease(t,.027,.089)*(1-.759*q.grow);
    o.position.set(...lerp(start,p,f));o.scale.set(size,size*1.2,size);
    o.rotation.set(i,.81,i+t*11);
  });
  const centre=(u:number):P=>[.061*sin(5.3*u),.799*u,.048*sin(7*u)];
  const width=(u:number)=>.129*(1-u)+.144*Math.sqrt(Math.max(0,sin(pi*u)))*(1-.327*sin(3*pi*u));
  function lobe(u:number,a:number,f=1):P{
    const p=centre(u),r=width(u)*f*(1+.121*sin(6*a+14*u)+.102*cos(3*a-9*u)+.062*sin(12*a));
    return m.place(p[0]+r*cos(a),p[1],p[2]+1.106*r*sin(a));
  }
  s.sheet('Fibrin attachment','#ad603b',5,32,(u,v)=>lobe(0,tau*v,u),true,.069);
  s.sheet('Fibrin matrix','#c78a48',33,32,(u,v)=>lobe(u,tau*v),true,.173);
  for(const [j,color] of ['#cf9156','#94462d','#e4bf86'].entries()){
    const count=[36,24,27][j];
    const lobules=s.cells('Friable vegetation',color,count,(o,i)=>{
      const id=100*j+i,u=.068+.903*hash(id+34),a=hash(id+118)*tau;
      const k=.039+.056*hash(id+87);
      const r=k*m.spread*(.26+.74*q.grow);
      o.position.set(...lobe(u,a,.891));
      o.scale.set(r,.693*r,r*(.621+.836*hash(id+1)));o.rotation.set(id*.24,i,a);
    });
    const g=lobules.geometry,p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const w=1+.17*sin(9*x+4*y+3*j)*cos(8*z+2*x)+.094*sin(5*x+7*z-6*y);
      p.setXYZ(i,x*w,y*w,z*w);
    }
    g.computeVertexNormals();
  }
  for(let i=0;i<7;i++)s.sweep('Surface fibrin','#f4d99b',u=>.008*q.grow*sin(pi*u),
    u=>lobe(.11+.752*u,tau*i/7+.91*u,1.067),21,[0,0,1],5);
}


function circulation(s:Studio,q:Cycle){
  // The filling stream is extinguished before coaptation. A second beat
  // demonstrates reflux only after a defect has developed in the leaflet.
  s.cells('Diastolic transmitral flow','#f9a983',26,(o,i,t)=>{
    const u=(i/26+t*2.435)%1;
    const x=.042+.143*sin(i*38.4)+.133*q.closed-.065*sq(u),z=.216+.135*sin(i*3.91);
    o.position.set(x,mix(1.878,-1.841,u),z);
    const k=.062*(1-ease(q.closed,.015,.493))*Math.min(1,13*u,13*(1-u));
    o.scale.set(1.53*k,.751*k,k);o.rotation.set(.643*sin(i+15*t),0,-pi/2-.094*u);
  },true);
  // All jet trajectories pass through the centre of the very same hole
  // used to form the leaflet mesh. Only the receiving atrial side fans out.
  const jet=(u:number,a:number,r:number):P=>{
    const p=leaflet(q,true,hu,hv),d=2.371*u-.649;
    const w=distanceWidth(d)*r;
    return [p[0]-.168*d-.282*sq(Math.max(0,d))+w*cos(a),p[1]+d,
      p[2]+.034*d+.091*sq(Math.max(0,d))+w*sin(a)];
  };
  function distanceWidth(d:number){return .037+.104*d*d;}
  const plume=s.sheet('Regurgitant jet core','#ed8e59',26,12,
    (u,v)=>jet(u,tau*v,q.jet*(.841+.116*sin(18*u+q.phase+5*v))),true,.048);
  plume.material.transparent=true;plume.material.depthWrite=false;
  s.drive(()=>{plume.material.opacity=.31*q.jet;plume.visible=q.jet>0;});
  for(const [i,col] of ['#ffc98c','#ff9968'].entries()){
    const count=i?37:31;
    s.cells('Systolic mitral regurgitation',col,count,(o,j,t)=>{
      const u=(j/count+4.92*t+.032*i)%1,k=hash(17*j+42*i);
      const a=tau*k+u*3.6;
      o.position.set(...jet(u,a,.155+.818*hash(31*j+51*i)));
      const r=(.033+.021*k)*q.jet*Math.min(1,12*u,8*(1-u));
      o.scale.set(1.97*r,.671*r,r);
      o.rotation.set(.27*cos(a),0,pi/2+.165+.684*Math.max(0,u-.274));
    },true);
  }
}

export const mechanism:Mechanism={
  title:['Doğal mitral kapakta enfektif endokardit','Infective endocarditis of the native mitral valve'],
  kind:'change',eye:[-.567,.613,1],center:[.016,-.264,-.145],size:[5.16,5.549],
  note:[
    'Sol kulakçık üstte, sol karıncık altta. Kesitte mitral kapak ve destek dokuları gösterilir. Bakteriler büyütülmüş, farklı kalp döngüleri bir araya getirilmiştir. Delinme ve kaçak her olguda gelişmez.',
    'The left atrium is above the left ventricle. The cutaway isolates the mitral valve and its supports. Bacteria are enlarged and separate heartbeats are combined. Perforation and regurgitation are possible complications.',
  ],
  sources:[
    ['MSD Manual Professional · Infective Endocarditis','https://www.msdmanuals.com/professional/cardiovascular-disorders/endocarditis/infective-endocarditis'],
    ['British Society of Echocardiography · The assessment of mitral valve disease','https://pmc.ncbi.nlm.nih.gov/articles/PMC8495880/'],
    ['Open Heart · Embolic risk management in infective endocarditis','https://openheart.bmj.com/content/12/1/e003060'],
    ['Insights into the Mechanism of Severe Mitral Regurgitation · RT-3D TEE with Pathological Correlation','https://pmc.ncbi.nlm.nih.gov/articles/PMC4659949/'],
    ['Israel Medical Association Journal · Severe mitral regurgitation due to infective endocarditis','https://www.ima.org.il/FilesUploadPublic/IMAJ/0/53/26970.pdf'],
  ],
  steps:[
    {at:0,title:['Diyastolde doluş','Diastolic filling'],text:[
      'Kan sol kulakçıktan açık mitral kapak yoluyla sol karıncığa geçer. Kordalar her iki yaprakçığı papiller kaslara bağlar.',
      'Blood flows from the left atrium through the open mitral valve into the left ventricle. Chordae connect both leaflets to the papillary muscles.',
    ],point:[.906101,-.323276,-.048218]},
    {at:.25,title:['Bakterilerin tutunması','Bacterial adhesion'],text:[
      'Bu örnekte kandaki bakteriler arka yaprakçığın kulakçık yüzünde, hasarlı endotel üzerinde biriken trombosit ve fibrine tutunur.',
      'In this example, circulating bacteria adhere to platelets and fibrin on damaged endothelium on the atrial face of the posterior leaflet.',
    ],point:[.443393,.53694,-.146807]},
    {at:.5,title:['Hareketli vejetasyon','Mobile vegetation'],text:[
      'Bakteriler çoğalırken trombosit ve fibrin birikimi sürer. Düzensiz kitle yaprakçığa bağlı kalır ve serbest ucu kan akımıyla sallanır.',
      'As bacteria multiply, platelets and fibrin accumulate. The irregular mass remains attached to the leaflet while its free end oscillates in the blood stream.',
    ],point:[.4700008,.125729,-.1321634]},
    {at:.75,title:['Yaprakçıkta delinme','Leaflet perforation'],text:[
      'Enfeksiyon komşu kapak dokusunu tahrip edebilir. Arka yaprakçıkta, iki yaprakçığın birleşme hattından ayrı bir açıklık oluşur.',
      'Infection can destroy adjacent valve tissue. An opening forms through the posterior leaflet away from the line where the leaflets meet.',
    ],point:[1.1484379,.2810786,.3153147]},
    {at:1,title:['Sistolde mitral kaçak','Systolic mitral regurgitation'],text:[
      'Karıncık kasıldığında yaprakçık kenarları birleşir. Arka yaprakçıktaki delik, kanın sol karıncıktan sol kulakçığa geri kaçmasına izin verir.',
      'When the ventricle contracts the leaflet edges meet. Blood still flows back from the left ventricle into the left atrium through the perforation.',
    ],point:[.585956,1.025506,.259568]},
  ],
  build(root){
    const s=studio(root),q=wave(0);
    s.drive(t=>Object.assign(q,wave(t)));
    const lines=bundles(s);
    myocardium(s,q,lines.add);cusps(s,q,lines.add);vegetation(s,q);circulation(s,q);
    lines.finish();
    s.pose(0);
    return s.pose;
  },
};
