import { BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, DoubleSide, Color, Vector3 } from 'three';
import type { Mechanism } from './types.ts';
import { studio, type P, type Studio, mix, lerp, ease, hash, pi, tau, sin, cos } from './shared/g01/tissue.ts';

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

// Left heart in long axis, anterior (septal) to screen left. A reference
// comparison ends at .25. Only then do we follow the example into systole.
const base=1.01,rootX=-1.058,rootR=.562,join=rootX+rootR;
const sq=(x:number)=>x*x;
const bell=(x:number)=>Math.exp(-x*x);
function frame(t:number){
  const growth=ease(t,.019,.239);
  const closed=ease(t,.273,.405),open=ease(t,.415,.489);
  const beat=ease(t,.381,1),sam=ease(t,.496,.881);
  const gap=ease(sam,.345,.996);
  return {growth,closed,open,beat,sam,gap,
    inflow:1-ease(t,.266,.36),eject:ease(t,.458,.515),leak:ease(gap,.605,.969)};
}
type State=ReturnType<typeof frame>;
const length=(q:State)=>4.223-.727*q.beat;
const rearHinge=(q:State)=>1.518-.268*q.beat;
const narrowing=(u:number)=>bell((u-.803)/.162)*(1-ease(u,.874,1));
function section(u:number,q:State){
  const s=Math.sqrt(Math.max(0,u*(2-u))),w=sin(pi*u);
  const b=q.beat,mid=.776*(1-u)**1.45-.051;
  const broad=s*(1.569+.156*w);
  const shrink=b*s*ease(1-u,0,.44);
  const left=mid-broad+.464*shrink,right=mid+broad-.519*shrink-.268*b*u*u;
  const bulge=.753*q.growth*narrowing(u);
  return {y:base-length(q)*(1-u),s,mid,left,right,bulge,
    z:broad*.85-.362*shrink,h:.444+.059*w+.111*b};
}
type Slice=ReturnType<typeof section>;
function contour(f:Slice,c:number,s:number,h:number):P{
  // Only the subaortic endocardial side of the septum advances. The opposite
  // endocardium and epicardial border still follow ordinary systolic motion.
  const septal=c<0?f.bulge*c*c*c*c:0,w=h*f.h;
  return [f.mid+c*(c<0?f.mid-f.left:f.right-f.mid)+w*f.s*c+septal*(1-h),
    f.y-w*(1-f.s*f.s),-(f.z+w*f.s)*s];
}
const wall=(u:number,a:number,q:State,h=0)=>contour(section(u,q),cos(a),sin(a),h);
const septum=(y:number,q:State)=>{
  const f=section(1+(y-base)/length(q),q);
  return f.left+f.bulge;
};
function ventricle(s:Studio,q:State,fibre:Fibre){
  // These walls are affine in hypertrophy, then in contraction. Precompute
  // the three shapes without mixing the two time scales during interpolation.
  const n=66,m=42;
  const phases=[frame(0),frame(.25),frame(1)];
  const cuts=phases.map(state=>Array.from({length:n+1},(_,i)=>section(i/n,state)));
  function sheet(name:string,color:string,nx:number,ny:number,
                 sample:(u:number,v:number,step:number)=>P,grain=.052){
    const mesh=s.sheet(name,color,nx,ny,(u,v)=>sample(u,v,0),false,grain);
    const g=mesh.geometry,position=g.attributes.position;
    const key=[position.array.slice()];
    for(let i=1;i<=2;i++){
      const data=new Float32Array(position.array.length);
      for(let j=0,o=0;j<=ny;j++)for(let k=0;k<=nx;k++,o+=3)
        data.set(sample(k/nx,j/ny,i),o);
      key.push(data);
    }
    let previous=0;
    s.drive(()=>{
      const state=q.growth+q.beat;
      if(previous===state)return;
      previous=state;
      const i=state<1?0:1;
      if(state===0||state===1||state===2)position.array.set(key[state]);
      else{
        const a=key[i],b=key[i+1],r=state-i;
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
    const inner=(anterior?rootR:.978)*sin(pi*u);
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
  // Short adjacent RV cut. Its thin free wall merges with the interventricular
  // groove apically. The outflow and inlet of the RV lie outside this section.
  function rv(u:number,v:number,h:number,state=q):P{
    const t=mix(.152,.881,u),a=.804*v;
    const p=wall(t,pi-a,state,1);
    const w=(.719-.153*state.beat)*(.731+.33*sin(pi*u))*Math.sqrt(u)*(1-v*v);
    const thickness=.169*h*(.26+.74*Math.sqrt(u));
    return [p[0]-1.46*w-thickness*cos(a),p[1]-.09*h*(1-u),p[2]-thickness*sin(a)];
  }
  for(const h of [0,1])sheet('Right ventricular free wall',h?'#a14b41':'#753233',36,18,(u,v,i)=>rv(u,v,h,phases[i]),.079);
  for(const v of [0,1])sheet('RV myocardium','#c46a59',36,4,(u,h,i)=>rv(u,v,h,phases[i]),.09);
  for(const u of [0,1])sheet('RV cut edge','#c46a59',18,4,(v,h,i)=>rv(u,v,h,phases[i]));
  for(let j=0;j<5;j++)fibre('RV trabeculae','#91433a',u=>.01+.029*sin(pi*u),
    u=>rv(.019+.091*j+u*(.315+.169*hash(j)),.194+.095*j+.074*sin(j+4*u),-.13*sin(pi*u)),14,[0,0,1],6);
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
  function atrium(u:number,v:number,h:number):P{
    const upper=Math.sqrt(Math.max(0,1-u**3));
    const y=base+2.194*u+.151*u*h;
    const f=(y-base)/rootLength;
    const limit=axis(f)+sinus(f)+.117*ease(f,0,.241);
    const l=limit+.142*ease(u,0,.16);
    const r=rearHinge(q)+(.303+.099*q.leak)*sin(pi*u)+.32*u;
    const mid=(l+r)*.5;
    const x=mid+cos(pi*v)*upper*((r-l)*.5+.14*h);
    return [Math.max(x,limit+.14*(1-h)*ease(f,0,.116)),y,-(.98+.289*sin(pi*u)+.144*h)*upper*sin(pi*v)];
  }
  for(const h of [0,1])s.sheet('Left atrium',h?'#ac5648':'#833b39',36,25,(u,v)=>atrium(u,v,h),true,.075);
  for(const v of [0,1])s.sheet('Atrial myocardium','#d5896e',36,6,(u,w)=>atrium(u,v,w),true,.09);
  s.sheet('Atrial basal cut','#d27d66',23,4,(v,w)=>atrium(0,v,w));
  for(let j=0;j<5;j++){
    const path=Array.from({length:15},(_,i)=>aorta(.062+.051*i,.19+.156*j+.049*sin(.91*i+j),1.024));
    s.tube('Aortic adventitial vessels','#994f3d',.012,path,20);
  }
}

// Long-axis A2/P2 cut. The posterior edge can follow only part of the
// anterior excursion. An eccentric jet is possible once coaptation is lost.
function edge(back:boolean,q:State){
  return {
    x:mix(back?1.066:-.064,.628-1.037*q.sam+(back?.592*q.gap:0),q.closed),
    y:mix(back?.243:-.163,.553-.531*q.sam+(back?.333*q.gap:0),q.closed),
  };
}
function leaflet(u:number,v:number,back:boolean,q:State):P{
  const h=Math.sqrt(Math.max(0,1-v*v)),e=edge(back,q);
  const hinge=back?rearHinge(q):join;
  const centre=.5*(rearHinge(q)+join);
  const bow=back?.106-.059*q.closed:.044*(1-q.closed)-.112*q.sam;
  const x=mix(hinge,e.x,u)+bow*sin(pi*u);
  const y=mix(base,e.y,u)+(.049+.04*q.closed)*sin(pi*u);
  return [mix(centre,x,h),base+(y-base)*h-.09*v*v,-.978*v];
}

function mitralApparatus(s:Studio,q:State,fibre:Fibre){
  for(const back of [false,true]){
    const name=back?'Posterior mitral leaflet':'Anterior mitral leaflet';
    s.sheet(name,back?'#e6b68c':'#f0cc9f',33,25,(u,v)=>leaflet(u,v,back,q),true,.092);
    fibre(name+' in section','#ffe0b2',.034,u=>leaflet(u,0,back,q),34);
    fibre(name+' hinge','#d99d77',.045,u=>leaflet(0,u,back,q),24,[0,1,0]);
    fibre(name+' free edge','#f4cc9c',.026,u=>leaflet(1,u,back,q),28,[0,1,0]);
    for(let j=0;j<5;j++)fibre('Valvular fibres','#dba983',u=>.008*sin(pi*u),
      u=>leaflet(u,.113+.143*j+.031*sin(pi*u),back,q),17,[0,0,1],5);
  }
  function pap(side:number,u:number):P{
    const angle=side<0?1.628:.496;
    const origin=wall(.199,angle,q,.106);
    const tip:P=[.508+.309*side-.15*q.growth-.156*q.beat,
      -.821+.106*q.beat+.058*side,side<0?-.832:-.312];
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
      const anchor=wall(.203+.154*d,(side<0?1.628:.496)-.337*c,q,.058);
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
        for(let i=0;i<3;i++)ends[i]=leaflet(i===1?.82:.982,v+.061*(i-1),back,q);
        fork=lerp(start,ends[1],.584);
        const slack=1-q.closed;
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
      fibre('Chordal trunk','#d6ae86',.018,u=>strand(u,-1),7,[0,0,1],6);
      for(let i=0;i<3;i++)fibre('Chordae tendineae','#edcaa1',.0115,u=>strand(u,i),7,[0,0,1],6);
    }
  }
  s.cells('Papillary heads','#bc624f',2,(o,i)=>{
    o.position.set(...pap(i?1:-1,1));o.scale.set(.109,.103,.112);
  });
}


// Find the moving right border of the outflow tract in the cut plane.
// The leaflet is monotone in y. The local stream is kept inside the actual
// corridor at every pose, not sent through a fixed stenotic ring.
function corridor(y:number,q:State){
  const left=septum(y,q);
  const edgeY=edge(false,q).y;
  let a=0,b=1;
  for(let j=0;j<11;j++){
    const u=(a+b)*.5;
    if(leaflet(u,0,false,q)[1]>y)a=u;else b=u;
  }
  const right=leaflet((a+b)*.5,0,false,q)[0];
  const bound=Math.min(right,.115-.611*ease(y,.105,base));
  const limit=mix(.714,bound,ease(y,edgeY-1.033,edgeY));
  return {left,right:limit};
}
function circulation(s:Studio,q:State){
  s.cells('Mitral inflow','#f2a77e',23,(o,i,t)=>{
    const u=(i/23+2.48*t)%1;
    const width=.094*q.inflow*Math.min(1,u*12,(1-u)*12);
    const x=.469+.169*sin(i*7.1)+.078*sin(pi*u*2);
    o.position.set(x,mix(2.895,-2.351,u),-.063+.041*sin(i*13));
    o.rotation.set(.389*sin(i+t*17),0,-pi/2+.09*cos(2*pi*u));
    o.scale.set(1.437*width,.66*width,width);
  },true);
  s.cells('LV outflow','#ffc492',38,(o,i,t)=>{
    const u=(i/38+1.918*t)%1;
    // Stretch tracer spacing around the narrowing, keeping net motion
    // antegrade. The tracers are qualitative, not a velocity measurement.
    const v=u+.051*q.sam*sin(2*pi*(u-.435))*sin(pi*u);
    const y=mix(-1.728,base+rootLength,v),f=(y-base)/rootLength;
    const lane=.102*sin(9.1*i),r=.068+.019*hash(i+7);
    let x:number,angle:number,space:number;
    if(y<base){
      const {left,right}=corridor(y,q);
      const b=corridor(y-.067,q);
      space=right-left;
      x=mix(left,right,.5+lane);
      angle=Math.atan2(.067,x-mix(b.left,b.right,.5+lane));
    }else{
      space=2*rootR;
      x=axis(f)+lane*space;
      angle=Math.atan2(rootLength,-.465-.081*pi*cos(pi*f));
    }
    const k=Math.min(.161*space,r)*q.eject*Math.min(1,16*u,16*(1-u));
    o.position.set(x,y,-.035+.035*cos(i*4.9));
    o.scale.set(1.449*k,.655*k,k);o.rotation.set(.431*cos(i+12*t),0,angle);
  },true);
  // A short, denser streamline makes the accelerated stream legible even
  // when only a sliver remains between leaflet and endocardium.
  s.cells('Subaortic jet','#ffe1a1',23,(o,i,t)=>{
    const u=(i/23+6.89*t)%1,y=mix(-.391,base-.025,u);
    const {left,right}=corridor(y,q),x=mix(left,right,.472+.063*sin(i*14));
    const last=corridor(y-.038,q),k=Math.min(.031,(right-left)*.135)*q.sam*Math.min(1,7*u,7*(1-u));
    o.position.set(x,y,-.011);
    o.rotation.set(.203*sin(i+12*t),0,Math.atan2(.038,x-mix(last.left,last.right,.472+.063*sin(i*14))));
    o.scale.set(2.358*k,.778*k,k);
  },true);
  // A posteriorly directed systolic jet passes between the two displaced
  // free edges. No transvalvular inflow is present while this jet is active.
  s.cells('Posterior mitral regurgitation','#f38c65',31,(o,i,t)=>{
    const u=(i/31+3.681*t)%1;
    const a=edge(false,q),b=edge(true,q),y=mix(-.562,2.676,u);
    const x=.5*(a.x+b.x),d=y-b.y;
    const width=.033+.038*Math.max(0,d)**1.42;
    const p=x+.191*d+.374*Math.max(0,d)*ease(d,-.13,.845);
    const k=q.leak*Math.min(.054,.14*(b.x-a.x))*Math.min(1,u*12,(1-u)*12);
    o.position.set(p+width*sin(i*14.63),y,-.027+width*.504*cos(i*1.73));
    o.scale.set(k*1.938,.766*k,k);
    o.rotation.set(.4*sin(t*27+i),0,pi/2-.191-.348*ease(d,-.19,.71));
  },true);
}

export const mechanism:Mechanism={
  title:['Obstrüktif hipertrofik kardiyomiyopati','Obstructive hypertrophic cardiomyopathy'],
  kind:'change',center:[-.216,-.084,-.247],eye:[.036,.074,1],size:[6.28,7.289],
  note:[
    'İlk iki görünüm septum kalınlığını diyastolde karşılaştırır. Kalınlaşma tek atımda gelişmez. Ardından örnek kalpte sistol izlenir. Kesitin solunda septum ve aort yer alır. Akım izleri basınç farkını ölçmez. Her hastada tıkanma veya kaçak görülmez.',
    'The first two views compare septal thickness in diastole. Hypertrophy does not develop in one beat. The example then enters systole. The septum and aorta are on the left. Tracers do not measure pressure gradients. Obstruction and regurgitation are not universal.',
  ],
  sources:[
    ['MSD Manual Professional · Hypertrophic Cardiomyopathy','https://www.msdmanuals.com/professional/cardiovascular-disorders/cardiomyopathies/hypertrophic-cardiomyopathy'],
    ['British Society of Echocardiography · Transthoracic echocardiography of hypertrophic cardiomyopathy in adults','https://pmc.ncbi.nlm.nih.gov/articles/PMC8243716/'],
    ['Journal of Thoracic Disease · Systolic anterior motion of the mitral valve in hypertrophic cardiomyopathy','https://pmc.ncbi.nlm.nih.gov/articles/PMC9264047/'],
    ['Preintervention imaging and intraoperative management care of the hypertrophic obstructive cardiomyopathy patient','https://pmc.ncbi.nlm.nih.gov/articles/PMC8941714/'],
  ],
  steps:[
    {at:0,title:['Diyastolde referans kesiti','Diastolic reference'],text:[
      'Sol karıncık açık mitral kapaktan dolar. Aort kapağı kapalıdır. Referans kesitinde septumun üst bölümü çıkış yoluna belirgin biçimde taşmaz.',
      'The left ventricle fills through the open mitral valve. The aortic valve is closed. In this reference view the upper septum does not bulge into the outflow tract.',
    ],point:[-1.729,.202,0]},
    {at:.25,title:['Asimetrik septal hipertrofi','Asymmetric septal hypertrophy'],text:[
      'Aynı doluş evresindeki bu kalpte bazal septum karşı duvardan kalındır. Kalıcı kas kalınlaşması aort kapağının altındaki alanı daraltır.',
      'At the same filling phase the basal septum in this heart is thicker than the opposite wall. Persistent muscle thickening leaves less space below the aortic valve.',
    ],point:[-1.124,.189,0]},
    {at:.5,title:['Sistol başında ejeksiyon','Early systolic ejection'],text:[
      'Mitral yaprakçıklar birleşir. Karıncık basıncı yükselince aort kapağı açılır ve kan sol karıncıktan aorta atılmaya başlar.',
      'The mitral leaflets meet. Rising ventricular pressure opens the aortic valve and blood begins to enter the aorta.',
    ],point:[-1.68193,1.424144,.01695]},
    {at:.75,title:['Ön yaprakçığın sistolik hareketi','Systolic anterior motion'],text:[
      'Çıkış akımı ön mitral yaprakçığı kalın septuma doğru sürükler. Bu sistolik öne hareket (SAM), aort kapağı açıkken çıkış yolunu daraltır.',
      'Outflow drags the anterior mitral leaflet towards the thick septum. This systolic anterior motion (SAM) narrows the outflow tract while the aortic valve remains open.',
    ],point:[-.315014,.472027,.027394]},
    {at:1,title:['Dinamik daralma ve olası kaçak','Dynamic narrowing and possible regurgitation'],text:[
      'Geç sistolde aort kapağının altındaki geçit iyice daralır. Mitral yaprakçıkların kenarları ayrı kalırsa kanın bir kısmı sol kulakçığa, arkaya doğru kaçabilir.',
      'In late systole the passage below the aortic valve becomes very narrow. If the mitral edges fail to meet, some blood may leak backwards into the left atrium in a posteriorly directed jet.',
    ],point:[.52172,1.555556,.020057]},
  ],
  build(root){
    const s=studio(root),q=frame(0);
    s.drive(t=>Object.assign(q,frame(t)));
    const lines=bundles(s);
    ventricle(s,q,lines.add);baseChambers(s,q,lines.add);
    mitralApparatus(s,q,lines.add);circulation(s,q);
    lines.finish();
    s.pose(0);
    return s.pose;
  },
};
