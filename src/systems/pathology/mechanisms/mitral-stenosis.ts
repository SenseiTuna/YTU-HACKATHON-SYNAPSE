import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, DoubleSide, Color, Vector3 } from 'three';
import type { Mechanism } from './types.ts';
import { studio, type P, type Studio, mix, lerp, ease, hash, pi, tau, sin, cos } from './shared/g01/tissue.ts';

// Batch the many small moving cords and fibres by anatomy. Keep the same
// indexed tubes throughout, with a radial normal and one sample per station.
type Fibre=(name:string,color:string,r:number|((u:number)=>number),path:(u:number)=>P,
  segments:number,ref?:P,sides?:number)=>void;
function bundles(s:Studio){
  type Strand={color:Color;r:number|((u:number)=>number);line:(u:number)=>P;ref:Vector3;centres:Vector3[];sides:number};
  const all=new Map<string,Strand[]>();
  const add:Fibre=(name,col,r,line,n,ref=[0,0,1],sides=8)=>{
    const group=all.get(name)??[];
    group.push({color:new Color(col),line,ref:new Vector3(...ref),r,sides,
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
        for(const {line,ref,r,centres,sides} of group){
          const n=centres.length-1;
          for(let i=0;i<=n;i++)centres[i].set(...line(i/n));
          for(let i=0;i<=n;i++){
            const p=centres[i],radius=typeof r==='number'?r:r(i/n);
            d.subVectors(centres[Math.min(n,i+1)],centres[Math.max(0,i-1)]).normalize();
            x.crossVectors(d,ref).normalize();y.crossVectors(d,x);
            for(let j=0;j<sides;j++,k++){
              h.copy(x).multiplyScalar(dx[k]).addScaledVector(y,dy[k]);
              normals.setXYZ(k,h.x,h.y,h.z);
              h.multiplyScalar(radius).add(p);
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

// Anterior and the aortic root are to the left in the long axis. The
// second specimen is the same valve seen from the left atrium, anterior up.
const base=.902,rootX=-1.058,rootR=.562,join=rootX+rootR;
const width=1.243,offsetX=-2.529,faceX=2.831-offsetX,scale=1.485;
const sq=(x:number)=>x*x;
const bell=(x:number)=>Math.exp(-x*x);
function frame(t:number){
  // Anatomical comparisons at matched phases bracket one contraction.
  const scar=ease(t,.017,.228),load=ease(t,.771,.995);
  const closed=ease(t,.279,.375)*(1-ease(t,.586,.733));
  const open=ease(t,.387,.456)*(1-ease(t,.525,.579));
  const eject=ease(t,.441,.474)*(1-ease(t,.51,.537));
  const beat=ease(t,.353,.566)*(1-ease(t,.587,.742));
  const fast=ease(t,.576,.744);
  const fill=(1-.428*scar)*(1-ease(t,.246,.301))+ease(t,.709,.748);
  return {scar,load,closed,open,eject,beat,fill,fast};
}
type State=ReturnType<typeof frame>;
const length=(q:State)=>4.107-.678*q.beat;
const rearHinge=(q:State)=>1.518-.227*q.beat;
function section(u:number,q:State){
  const s=Math.sqrt(Math.max(0,u*(2-u))),w=sin(pi*u);
  const b=q.beat,mid=.703*(1-u)**1.45-.051;
  const broad=s*(1.569+.154*w);
  const shrink=b*s*ease(1-u,0,.44);
  const left=mid-broad+.464*shrink,right=mid+broad-.511*shrink-.227*b*u*u;
  return {y:base-length(q)*(1-u),s,mid,left,right,z:broad*.862+.335*u**6-.31*shrink,h:.397+.059*w+.115*b};
}
type Slice=ReturnType<typeof section>;
function contour(f:Slice,c:number,s:number,h:number):P{
  const w=h*f.h;
  return [f.mid+c*(c<0?f.mid-f.left:f.right-f.mid)+w*f.s*c,
    f.y-w*(1-f.s*f.s),-(f.z+w*f.s)*s];
}
const wall=(u:number,a:number,q:State,h=0)=>contour(section(u,q),cos(a),sin(a),h);
function ventricle(s:Studio,q:State,fibre:Fibre){
  // Reuse exact end-diastolic and end-systolic coordinates.
  const n=48,m=38;
  const phases=[frame(0),frame(.566)];
  const cuts=phases.map(state=>Array.from({length:n+1},(_,i)=>section(i/n,state)));
  function sheet(name:string,color:string,nx:number,ny:number,
                 sample:(u:number,v:number,step:number)=>P,grain=.052){
    const mesh=s.sheet(name,color,nx,ny,(u,v)=>sample(u,v,0),false,grain);
    const g=mesh.geometry,position=g.attributes.position;
    const key=[position.array.slice()];
    const data=new Float32Array(position.array.length);
    for(let j=0,o=0;j<=ny;j++)for(let k=0;k<=nx;k++,o+=3)
      data.set(sample(k/nx,j/ny,1),o);
    key.push(data);
    let previous=0;
    s.drive(()=>{
      const state=q.beat;
      if(previous===state)return;
      previous=state;
      if(state===0||state===1)position.array.set(key[state]);
      else{
        const [a,b]=key,r=state;
        for(let j=0;j<a.length;j++)position.array[j]=mix(a[j],b[j],r);
      }
      position.needsUpdate=true;g.computeVertexNormals();
      g.boundingSphere=null;g.boundingBox=null;
    });
    return mesh;
  }
  const angles=Array.from({length:m+1},(_,i)=>[cos(pi*i/m),sin(pi*i/m)]);
  const cut=(u:number,k:number)=>cuts[k][Math.round(u*n)];
  for(const h of [0,1]){
    const obj=sheet(h?'Epicardial contour':'Left ventricular endocardium',h?'#a74d40':'#763636',
      n,m,(u,v,i)=>{
        const [c,d]=angles[Math.round(v*m)];
        return contour(cut(u,i),c,d,h);
      },.097);
    if(!h){
      const color=obj.geometry.attributes.color;
      for(let j=0;j<color.count;j++){
        const f=.506+.425*sq(angles[Math.floor(j/(n+1))][0]);
        color.setXYZ(j,color.getX(j)*f,color.getY(j)*f,color.getZ(j)*f);
      }
    }
  }
  for(const side of [-1,1]){
    for(const [lo,hi,col] of [[0,.052,'#ecac89'],[.052,.947,'#af4d42'],[.947,1,'#cf7760']] as const){
      const muscle=lo===.052;
      const k=muscle?16:3;
      const obj=sheet(muscle?(side<0?'Interventricular septum':'Left ventricular free wall'):'Cut margin',col,n,k,
        (u,v,i)=>contour(cut(u,i),side,0,mix(lo,hi,v)),muscle?.095:.064);
      if(muscle){
        const color=obj.geometry.attributes.color;
        for(let j=0;j<color.count;j++){
          const u=(j%(n+1))/n,v=Math.floor(j/(n+1))/k;
          const scale=.961+.105*sin(53*v-8*u+1.7*sin(17*u+v))+.05*sin(27*u+52*v);
          color.setXYZ(j,color.getX(j)*scale,color.getY(j)*scale,color.getZ(j)*scale);
        }
      }
    }
  }
  sheet('Ventricular base','#b0584a',m,5,(v,h,i)=>wall(1,pi*v,phases[i],h));
  // Fibrous roof across the rear base, leaving actual mitral and aortic
  // apertures. Each inner curve runs to the appropriate hinge line.
  for(const anterior of [false,true])sheet('Fibrous base','#b7735c',32,5,(u,v,i)=>{
    const f=cuts[i][n],radius=anterior?rootR:.5*(f.right-join);
    const x=(anterior?rootX:join+radius)+radius*cos(pi*u);
    const inner=(anterior?rootR:width)*sin(pi*u);
    const r=x>f.mid?f.right-f.mid:f.mid-f.left;
    const outer=f.z*Math.sqrt(Math.max(0,1-sq((x-f.mid)/r)));
    return [x,base-.046*sin(v*pi),-mix(inner,outer,v)];
  });
  for(let j=0;j<9;j++){
    const a=.281+2.48*j/8+.128*hash(26+j);
    const origin=.044+.138*hash(45+j),run=.302+.206*hash(j);
    const trunk=(u:number)=>a+.102*sin(5*u+j)+.061*cos(8*u+j);
    fibre('Trabeculae carneae',j%3?'#90423b':'#a64b40',
      u=>.015+.049*sin(pi*u),u=>wall(origin+run*u,trunk(u),q,.016-.136*sin(pi*u)),19,[1,0,0],7);
    for(let k=0;k<2;k++){
      const t=.241+.357*k;
      fibre('Trabeculae carneae','#974036',u=>.019+.015*sin(pi*u),u=>{
        const v=t+.336*u;
        return wall(origin+run*v,trunk(v)+(k?1:-1)*.236*u,q,mix(.016-.136*sin(pi*v),.022,u));
      },11,[1,0,0],6);
    }
  }
}
const rootLength=2.309;
const axis=(u:number)=>rootX-.465*u-.081*sin(pi*u);
const sinus=(u:number)=>rootR+.137*sin(pi*Math.min(1,u/.574))**2;
function baseChambers(s:Studio,q:State,fibre:Fibre){
  const aorta=(u:number,v:number,h:number):P=>{
    const c=cos(pi*v),w=h*.117*(1-Math.max(0,c)*(1-ease(u,0,.241)));
    return [axis(u)+(sinus(u)+w)*c,base+rootLength*u,-(sinus(u)+w)*sin(pi*v)];
  };
  for(const h of [0,1])s.sheet('Aortic root',h?'#b96651':'#8e3d38',47,32,
    (u,v)=>aorta(u,v,h),false,.064);
  for(const v of [0,1])for(const [a,b,c] of [[0,.146,'#eabe8e'],[.146,.825,'#cb6952'],[.825,1,'#e59a72']] as const)
    s.sheet('Aortic wall layers',c,47,4,(u,h)=>aorta(u,v,mix(a,b,h)),false,.063);
  for(const u of [0,1])s.sheet('Aortic cut rim','#e7a580',32,5,(v,h)=>aorta(u,v,h),false);
  // Two cut cusps and the recess of the remaining far cusp. All three
  // scalloped hinges lie on the sinus wall. Their free edges meet in
  // diastole and part before ejection, independently of the septum.
  const depth=.779,span=Math.sqrt(1-depth*depth);
  function sinusStation(u:number,v:number){
    const g=v*v,tip=.101+.141*q.open-.067*sin(pi*v)*q.open;
    return .302*g+(1-g)*(tip*u+.013*sin(pi*u));
  }
  for(const side of [-1,1]){
    function cusp(u:number,v:number):P{
      const f=sinusStation(u,v),r=sinus(f);
      const a=Math.sqrt(1-sq(depth*v));
      const x=mix(a,span*v,u*(1-.73*q.open)+.094*q.open*sin(pi*u));
      return [axis(f)+side*r*x,base+f*rootLength,-depth*v*r];
    }
    s.sheet('Aortic cusp','#edc497',24,20,cusp,true,.074);
    fibre('Aortic free edge','#f3ce9f',.017,v=>cusp(1,v),22,[0,1,0],7);
    fibre('Aortic cusp margin','#ffe2b5',.024,u=>cusp(u,0),21,[0,0,1],7);
    fibre('Basal cusp insertion','#d5956a',.033,v=>cusp(0,v),22,[0,0,1],7);
  }
  s.sheet('Recessed aortic cusp','#ab6450',24,32,(u,v)=>{
    const w=Math.abs(2*v-1),f=sinusStation(u,w),r=sinus(f);
    const z=mix(Math.sqrt(1-sq(span*w)),depth*w,u*(1-.811*q.open));
    return [axis(f)+span*r*(2*v-1),base+rootLength*f,-r*z];
  },true,.06);
}


// A true opening in the posterior atrial wall shares its entire inner
// and outer rim with the pulmonary venous cuff.
function atrium(s:Studio,q:State,fibre:Fibre){
  const lo=.361,hi=.527;
  const at=(u:number,v:number,h:number):P=>{
    const a=pi*u/2,k=sin(a),c=cos(a),w=sin(pi*u);
    const y=base+(2.029+.622*q.load+.154*h)*k;
    const f=(y-base)/rootLength;
    const limit=axis(f)+sinus(f)+.117*ease(f,0,.241);
    const left=limit+.158*ease(u,0,.116);
    const right=rearHinge(q)+(.736+.889*q.load)*w+.243*u;
    const axisX=mix((left+right)/2,.586+.216*q.load,ease(u,.49,.981));
    const x=axisX+cos(pi*v)*c*((right-left)/2+.153*h);
    const z=-sin(pi*v)*c*(width+(.303+.345*q.load)*w+.139*h);
    return [Math.max(x,limit+.142*(1-h)*ease(f,0,.121)),y,z];
  };
  const opening=(u:number,h:number)=>.068*(1+.146*h)*sin(pi*u);
  function vein(u:number,v:number,h:number){
    const a=at(mix(lo,hi,v),opening(v,h),h);
    const p=at((lo+hi)*.5,0,0),r=.188+.044*h+.028*q.load;
    const b:P=[p[0]+.842-.072*cos(v*pi),p[1]+.269-r*cos(v*pi),-.207-r*sin(v*pi)];
    return lerp(a,b,u);
  }
  for(const h of [0,1]){
    for(let j=0;j<3;j++){
      const l=[0,lo,hi][j],r=[lo,hi,1][j];
      s.sheet(h?'Atrial outer wall':'Left atrial endocardium',h?'#af5748':'#81383d',j===1?18:21,24,(u,v)=>{
        const edge=j===1?opening(u,h):0;
        return at(mix(l,r,u),mix(edge,1,v),h);
      },true,.067);
    }
    s.sheet('Pulmonary vein',h?'#b96c59':'#913f40',12,18,(u,v)=>vein(u,v,h),true,.083);
  }
  for(const v of [0,1]){
    s.sheet('Atrial myocardium','#db886c',34,5,(u,h)=>at(mix(v?hi:0,v?1:lo,u),0,h),true,.103);
    s.sheet('Venous cut edge','#db9077',12,4,(u,h)=>vein(u,v,h));
  }
  s.sheet('Anterior atrial myocardium','#dc896b',52,6,(u,h)=>at(u,1,h));
  s.sheet('Pulmonary venous rim','#dea080',18,4,(v,h)=>vein(1,v,h));
  for(let j=0;j<7;j++)fibre('Atrial vessels',j%3?'#8b3c39':'#a65343',.012,
    u=>at(.084+(.527+.186*hash(j))*u,.143+.112*j+.031*sin(6*u+j),1.043),23,[1,0,0],6);
}

// The free edge runs along the intercommissural coordinate v. Actual
// contact over a finite interval at either end produces commissural fusion.
const aperture=(q:State)=>1-.409*q.scar;
function row(v:number,back:boolean,q:State){
  const f=q.scar,d=1-q.closed,h=Math.sqrt(Math.max(0,1-v*v));
  const k=Math.max(0,1-sq(v/aperture(q))),span=k**(.526+.211*f);
  const hinge=back?rearHinge(q):join,centre=(rearHinge(q)+join)*.5;
  const slit=(.552-.381*f)*d*span*(1-.171*f*(1-q.fast));
  const edge=.609+.091*f*d+.026*cos(2*pi*v)+.009*sin(9*v);
  const notch=bell((Math.abs(v)-.451)/.065);
  const tip=mix(centre,edge,h)+(back?slit:-slit);
  const x0=mix(centre,hinge,h);

  const bow=back?.069+.048*notch:-.033-(.063+.091*q.fast)*f*d;

  // Mobile base of the anterior leaflet bows into the LV during filling,
  // while its thick free margin stays tethered near the posterior leaflet.
  const depth=mix(.349+.086*f,1.03-(.483-.204*q.fast)*f,d);
  const asym=(back?-.201-.1*notch:.171)*(1-f)*span*d;
  return {x0,tip,bow:h*bow,top:base-(.076+.042*q.closed)*v*v,drop:h*depth+asym,
    curve:h*(.103*q.closed+(back?.038:-(.149+.209*q.fast)*f)*d+.021*cos(13*v)),z:-width*v};
}
function sample(r:ReturnType<typeof row>,u:number,arch=sin(pi*u)):P{
  return [mix(r.x0,r.tip,u)+r.bow*arch,r.top-u*r.drop+r.curve*arch,r.z];
}
function leaflet(u:number,v:number,back:boolean,q:State){
  return sample(row(v,back,q),u);
}
function papillae(s:Studio,q:State,fibre:Fibre){
  function pap(side:number,u:number):P{
    const angle=side<0?2.261:.496;
    const origin=wall(.199,angle,q,.106);
    const tip:P=[.496+.481*side+.027*q.scar-.078*q.beat,
      -1.345+.609*q.scar+.157*q.beat+.052*side,side<0?-.791:-.302];
    const p=lerp(origin,tip,u);
    p[0]+=.105*sin(pi*u);p[2]+=.064*sin(pi*u);
    return p;
  }
  for(const side of [-1,1]){
    fibre('Papillary muscle','#b55747',
      u=>.097+.148*sin(pi*u)**.782,u=>pap(side,u),26,[0,0,1],14);
    // Broad flared insertions arise within the endocardial wall, sweep
    // into the belly and stay attached as the ventricular apex shortens.
    s.sheet('Papillary insertion','#aa5143',32,12,(v,u)=>{
      const a=tau*v,c=cos(a),d=sin(a);
      const anchor=wall(.225+.178*d,(side<0?2.261:.496)-.415*c,q,.055);
      const belly=pap(side,.383);
      belly[0]+=.208*c;belly[2]-=.199*d;
      const p=lerp(anchor,belly,u);
      p[2]+=.063*sin(pi*u);
      return p;
    },true,.123);
    for(let j=0;j<5;j++){
      const a=2*pi*j/5;
      fibre('Papillary ridges',j%2?'#b05743':'#cd7053',u=>.015*sin(pi*u),u=>{
        const p=pap(side,u),r=.091+.151*sin(pi*u)**.782;
        return [p[0]+r*cos(a+.197*u),p[1],p[2]+r*sin(a+.197*u)];
      },17,[0,0,1],6);
    }
    for(const back of [false,true])for(let j=0;j<2;j++){
      const v=(side<0?.548:.157)+j*.161;
      let start=pap(side,1),fork=leaflet(.84,v,back,q);
      const ends:P[]=[];
      function prepare(){
        start=pap(side,1);
        for(let i=0;i<3;i++)ends[i]=leaflet(i===1?.82:.982,v+(.061-.022*q.scar)*(i-1),back,q);
        fork=lerp(start,ends[1],.536+.138*q.scar);
        const slack=(1-q.closed)*(1-.764*q.scar);
        fork[0]+=(back?1:-1)*(.049+.227*slack);
        fork[1]-=.124*slack;
      }
      prepare();s.drive(prepare);
      const strand=(u:number,i:number)=>{
        const stem=i<0,a=stem?start:fork,b=stem?fork:ends[i],p=lerp(a,b,u);
        const k=stem?u*u*(u-1):u*sq(1-u);
        for(let j=0;j<3;j++)p[j]+=k*(.5*(ends[1][j]-start[j])-(b[j]-a[j]));
        return p;
      };
      fibre('Chordal trunk','#d6ae86',()=>.018+.028*q.scar,u=>strand(u,-1),7,[0,0,1],6);
      for(let i=0;i<3;i++)fibre('Chordae tendineae','#edcaa1',u=>.0115+(.021-.011*u)*q.scar,u=>strand(u,i),7,[0,0,1],6);
    }
  }
  s.cells('Papillary heads','#bc624f',2,(o,i)=>{
    o.position.set(...pap(i?1:-1,1));o.scale.set(.109,.103,.112);
  });
}




// Rigid change of view and magnification. The free edges coincide with the
// long-axis model down to each local scallop, including the stenotic tips.
const face=(p:P):P=>[faceX-scale*p[2],.035+scale*(.511-p[0]),-.087+scale*(p[1]-base)];
function valves(s:Studio,q:State,fibre:Fibre){
  for(const detail of [false,true])for(const back of [false,true]){
    const name=(back?'Posterior':'Anterior')+(detail?' leaflet, atrial view':' leaflet in section');
    const point=(u:number,v:number,h=0)=>{
      const p=leaflet(u,v,back,q);
      p[1]+=h;
      return detail?face(p):p;
    };
    const n=27,k=detail?72:36;
    const wave=Float32Array.from({length:n+1},(_,i)=>sin(pi*i/n));
    const rows=Array.from({length:k+1},(_,j)=>row(detail?2*j/k-1:j/k,back,q));
    s.drive(()=>{for(let j=0;j<=k;j++)rows[j]=row(detail?2*j/k-1:j/k,back,q);});
    const m=s.sheet(name,back?'#dca680':'#e5b589',n,k,(u,v)=>{
      const p=sample(rows[Math.round(v*k)],u,wave[Math.round(u*n)]);
      return detail?face(p):p;
    },true,.072);
    const a=m.geometry.attributes.color,rest=a.array.slice();
    const weight=Float32Array.from({length:a.count},(_,i)=>{
      const u=(i%(n+1))/n,v=Math.floor(i/(n+1))/k;
      const side=Math.abs(detail?2*v-1:v);
      return ease(u+.218*ease(side,.452,.734),.548,.998)*(.866+.134*hash(i+303));
    });
    let old=-1;
    s.drive(()=>{
      if(old===q.scar)return;
      old=q.scar;
      for(let i=0;i<weight.length;i++){
        const f=weight[i]*q.scar,j=i*3;
        a.setXYZ(i,rest[j]*(1+.132*f),rest[j+1]*(1+.359*f),rest[j+2]*(1+.549*f));
      }
      a.needsUpdate=true;
    });
    if(!detail)s.sheet(name+' insertion','#d99876',36,4,(v,u)=>{
      const p=leaflet(0,v,back,q);p[1]=mix(p[1],base,u);return p;
    });
    if(!detail)fibre(name+' margin','#f4cda5',u=>.027+q.scar*.039*ease(u,.424,1),
      u=>point(u,0),28,[0,0,1],8);
    const size=detail?scale:1;
    fibre(name+' thickened edge','#f0cf9c',u=>{
      const v=detail?2*u-1:u;
      return size*(.021+q.scar*(.035+.006*sin(41*v)+.006*sin(23*v)));
    },u=>point(1,detail?2*u-1:u),k,detail?[0,0,1]:[0,1,0],9);
    const count=detail?23:8;
    for(let j=0;j<count;j++){
      const v=detail?-.93+1.86*j/(count-1):.064+.114*j;
      fibre('Collagen fibres',j%3?'#e5b581':'#ffe0ac',u=>size*(.005+.008*q.scar)*sin(pi*u),
        u=>point(.12+.848*u,v+.021*sin(5*u+j),.003+.008*q.scar*u),13,
        [0,0,1],5);
    }
  }
  // Join both surfaces over the fused zone with an irregular fan of
  // fibrotic tissue. The inner limit follows the actual free opening.
  for(const side of [-1,1]){
    s.sheet('Commissural fusion','#e4bb8b',27,18,(u,w)=>{
      const v=side*mix(aperture(q),1,u),f=2*w-1;
      const spread=.084+.296*u+.052*sin(11*u+side);
      const a=1-q.scar*spread*Math.abs(f);
      const p=leaflet(a,v,f>0,q);
      p[1]+=q.scar*(.071+.018*cos(27*u+7*f)+.014*sin(51*u))*sq(1-f*f);
      return face(p);
    },true,.13);
  }
  function cuff(a:number,h:number,y:number):P{
    const c=cos(a),v=sin(a),mid=(rearHinge(q)+join)/2;
    const ripple=1+.075*sin(7*a)+.053*cos(4*a);
    return face([mid+(mid-join+h*ripple)*c,base-(.076+.042*q.closed)*v*v+y,
      -(width+h*ripple)*v]);
  }
  for(const [l,r,col] of [[0,.074,'#da976e'],[.074,.257,'#a95243'],[.257,.293,'#cb7355']] as const)
    s.sheet('Atrial cuff in section',col,86,7,(u,v)=>cuff(tau*u,mix(l,r,v),.031*sin(pi*v)),true,.141);
  for(const h of [0,.293])s.sheet('Excised annular tissue',h?'#9c463b':'#782e2d',86,7,
    (u,v)=>cuff(tau*u,h,-.492*v),true,.083);
  s.sheet('Annular cut rim','#9b4a3c',86,5,(u,v)=>cuff(tau*u,.293*v,-.492));
  fibre('Annulus','#c98758',.049,u=>cuff(tau*u,.017,.026),110,[0,0,1],9);
  for(let i=0;i<14;i++)fibre('Periannular vessels',i%3?'#933d37':'#ba5d48',u=>.013*sin(pi*u),
    u=>cuff(tau*(i+.903*u)/14,.159+.067*sin(i+.753*pi*u),.029),13,[0,0,1],6);
}

function circulation(s:Studio,q:State){
  // Tracers converge at the moving tips, then fan out downstream.
  // Both streams stop through valve closure. No systolic mitral reflux.
  const path=(y:number,lane:number):P=>{
    const a=leaflet(1,0,false,q),b=leaflet(1,0,true,q);
    const centre=(a[0]+b[0])/2,d=y-(a[1]+b[1])/2;
    const x=centre-.156*ease(d,.089,1.6)-.185*ease(-d,.155,1.456);
    const core=mix(.273,.033,q.scar);
    const w=mix(core,.113,ease(-d,.056,.815))+.274*ease(d,.388,1.673);
    return [x+w*lane,y,-.018+.019*lane];
  };
  s.cells('Diastolic inflow','#f6af81',36,(o,i,t)=>{
    const u=((i+.27*sin(i*18.61))/36+1.337*t+.384*ease(t,.712,.859))%1;
    const v=u+.057*q.scar*sin(tau*(u-.465))*sin(pi*u);
    const y=mix(2.623+.188*q.load,-1.784,v);
    const a=sin(13.803*i),p=path(y,a),b=path(y-.031,a);
    const size=mix(.081,.055,q.scar)*q.fill*Math.min(1,u*12,(1-u)*12);
    o.position.set(...p);o.scale.set(1.493*size,.671*size,size);
    o.rotation.set(.41*sin(11*t+i),0,Math.atan2(-.031,b[0]-p[0]));
  },true);
  s.cells('Diastolic transmitral jet','#ffd59a',24,(o,i,t)=>{
    const u=(i/24+5.248*t)%1;
    const y=mix(.481,-1.346,u);
    const r=.037*q.fill*q.scar*q.fast*Math.min(1,u*9,(1-u)*7);
    o.position.set(...path(y,.399*sin(i*4.87)));
    o.scale.set(1.785*r,.685*r,r);
    o.rotation.set(.27*sin(i+23*t),0,-pi/2-.144*u);
  },true);
  s.cells('Aortic ejection','#ffca8c',23,(o,i,t)=>{
    const u=(i/23+t*2.237)%1,y=mix(-.428,base+rootLength,u);
    const f=(y-base)/rootLength;
    const x=y<base?mix(-.199,rootX,ease(y,-1.57,base)):axis(f);
    const r=.073*q.eject*Math.min(1,14*u,14*(1-u));
    o.position.set(x+.116*sin(11*i),y,-.029);
    o.scale.set(1.541*r,.67*r,r);
    o.rotation.set(.589*sin(11*t+i),0,pi/2+.427-.274*ease(y,.529,base));
  },true);
}


export const mechanism:Mechanism={
  title:['Romatizmal mitral darlığı','Rheumatic mitral stenosis'],
  kind:'change',eye:[.021,.048,1],center:[.184,.01,-.18],size:[10.17,7.521],
  note:[
    'Solda uzun eksen kesiti, sağda aynı kapağın sol kulakçıktan büyütülmüş görünümü var. İlk ve son geçişler yıllar içindeki olası değişimleri karşılaştırır. Ortada tek atım izlenir. Bu örnekte mitral kaçak yoktur. Akım izleri ölçüm değildir.',
    'The long-axis section is on the left. The enlarged view on the right looks down on the same valve from the left atrium. The first and last transitions compare possible changes over years. One beat is shown in between. This example has no mitral regurgitation. Flow tracers are qualitative.',
  ],
  sources:[
    ['MSD Manual Professional · Mitral Stenosis','https://www.msdmanuals.com/professional/cardiovascular-disorders/valvular-disorders/mitral-stenosis'],
    ['European Society of Cardiology · Aetiology and epidemiology of mitral stenosis','https://www.escardio.org/communities/councils/cardiology-practice/scientific-documents-and-publications/ejournal/volume-16/Aetiology-and-epidemiology-of-mitral-stenosis/'],
    ['British Society of Echocardiography · The assessment of mitral valve disease','https://pmc.ncbi.nlm.nih.gov/articles/PMC8495880/'],
    ['The Role of 2D and 3D Echo in Mitral Stenosis','https://pmc.ncbi.nlm.nih.gov/articles/PMC8705457/'],
  ],
  steps:[
    {at:0,title:['Diyastolde geniş açıklık','Wide opening in diastole'],text:[
      'Sağlıklı mitral yaprakçıklar birbirinden ayrılır. Sol kulakçıktan sol karıncığa kan geçerken aort kapağı kapalıdır.',
      'Healthy mitral leaflets separate. Blood flows from the left atrium to the left ventricle while the aortic valve is closed.',
    ],point:[2.705855,.818909,-1.610255]},
    {at:.25,title:['Geç diyastolde kaynaşmış komissürler','Fused commissures in late diastole'],text:[
      'Romatizmal fibrozis yaprakçık uçlarını kalınlaştırır. İki uçtaki komissürler kaynaşınca ortada balık ağzı biçiminde dar bir açıklık kalır.',
      'Rheumatic fibrosis thickens the leaflet tips. Fusion at both commissures leaves a narrow, fish-mouth opening in the centre.',
    ],point:[4.220275,-.132086,-.589283]},
    {at:.5,title:['Sistolde kapak kapanır','Closure in systole'],text:[
      'Kısalıp kalınlaşan kordalar yaprakçıkları iki papiller kasa bağlar. Bu örnekte yaprakçıklar sistolde birleşir ve kan açık aort kapağından çıkar.',
      'Shortened, thickened chordae connect the leaflets to the two papillary muscles. Here the mitral edges meet in systole and blood exits through the open aortic valve.',
    ],point:[-1.623342,.109792,-.200013]},
    {at:.75,title:['Kubbeleşme ve dar akım jeti','Doming and a narrow jet'],text:[
      'Yeni diyastolde ön yaprakçığın gövdesi karıncığa doğru kubbeleşir. Uçlar kısıtlı kaldığı için kan dar ağızdan hızlanarak geçer.',
      'In the next diastole the anterior leaflet bows towards the ventricle. Restricted tips cause blood to accelerate through the narrow orifice.',
    ],point:[-2.338722,.113635,.047222]},
    {at:1,title:['Sol kulakçıkta yüklenme','Left atrial pressure overload'],text:[
      'Doluşu sürdürmek için sol kulakçıkta daha yüksek basınç gerekir. Basınç uzun süre yüksek kalırsa kulakçık genişleyebilir.',
      'Higher left atrial pressure is needed to maintain filling. Persistent pressure elevation can lead to left atrial enlargement.',
    ],point:[-.829151,3.384127,0]},
  ],
  build(root){
    const cut=new Group();cut.position.x=offsetX;root.add(cut);
    const s=studio(cut),q=frame(0),lines=bundles(s);
    s.drive(t=>Object.assign(q,frame(t)));
    ventricle(s,q,lines.add);baseChambers(s,q,lines.add);atrium(s,q,lines.add);
    valves(s,q,lines.add);papillae(s,q,lines.add);circulation(s,q);
    lines.finish();s.pose(0);
    return s.pose;
  },
};
