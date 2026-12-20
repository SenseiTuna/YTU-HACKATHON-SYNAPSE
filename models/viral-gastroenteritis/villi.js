import * as T from 'three';
import {put,grid,combine,instances,orb,fract,tube,tau} from './tissue.js';

const base=-1.135;
const heights=[1.66,1.83,1.97,1.79,1.63];
const spacing=1.145;
const theta=Math.PI;

function villus(parent,paint,index,cutaway) {
  const group=new T.Group();
  const x=(index-2)*spacing;
  const h=heights[index],r=.285+.014*Math.cos(index*1.7);
  group.position.set(x,base,0);
  parent.add(group);
  const injury={value:0}, lengthScale={value:h};
  const stock=new Map();
  function tissue(hex,style='',opacity=1) {
    const mat=paint(hex,style,opacity);
    if(!stock.has(mat))stock.set(mat,new T.ShaderMaterial({
      vertexShader:mat.vertexShader,fragmentShader:mat.fragmentShader,
      uniforms:{...mat.uniforms,injury,lengthScale},defines:{...mat.defines,VILLUS_FORM:1},
      side:T.DoubleSide,transparent:mat.transparent,depthWrite:mat.depthWrite,
    }));
    return stock.get(mat);
  }
  group.userData.injury=injury;
  const lean=(index===2?-.031:.084*Math.cos(1.21*index));
  const axis=y=>lean*(y/h)**1.6+.025*Math.sin(4*y+index)*y/h;
  const width=y=>r*(1+.046*Math.cos(7*y+index)+.057*Math.exp(-7*y)+.017*Math.sin(15*y+index));
  const radius=y=>width(y)*Math.sqrt(1-Math.min(1,Math.max(0,(y-h+r)/r))**2);
  const contour=(u,a,z=1)=>{
    const y=h*(1-(1-u)**1.39),w=radius(y);
    return [axis(y)+w*Math.cos(a),y,w*Math.sin(a)*z];
  };
  if(!cutaway){
    const g=grid(43,24,(u,v)=>{
      const [X,Y,Z]=contour(u,tau*v);
      return [X*1.45,Y+.055*u-.128*(1-u)**4,Z*1.5];
    });
    put(group,g,tissue(index===0||index===4?0xc48472:0x965b58,'EPITHELIUM'),'villi');
    return group;
  }

  // The cut rim follows the same arc as the basal lamina, including the tip.
  const back=grid(60,24,(u,v)=>contour(u,-theta*v));
  const core=grid(68,10,(u,v)=>{
    const y=h*(1-(1-u)**1.42);
    return [axis(y)+(2*v-1)*radius(y),y,.022*Math.sin(theta*v)];
  });
  put(group,combine([back,core]),tissue(0xd49986,'VILLUS'),'villi');
  const line=new T.CatmullRomCurve3(Array.from({length:135},(_,i)=>{
    const y=h*Math.sin(theta*i/134);
    return new T.Vector3(axis(y)+(i<67?-1:1)*radius(y),y,.042);
  }));
  const n=Math.round(line.getLength()/.077);
  const bodies=[],lamina=[],brush=[];
  const goblets=instances(group,orb,n, tissue(0x9ec9bd,'SHINE'),'enterocyte');
  const mucin=instances(group,orb,n, tissue(0xc1e4d8),'enterocyte');
  const nuclei=instances(group,orb,n,tissue(0x703e64),'enterocyte');
  const border=instances(group,new T.CylinderGeometry(.70,1,2,5,1),n*6,tissue(0xffdea1),'enterocyte');
  const loose=instances(group,orb,42,tissue(0x8c5270),'villi');
  // Six-point sampling across each curved column keeps its apical surface
  // contiguous with the next cell when the basal path turns around the apex.
  const along=q=>{
    const p=line.getPointAt(q),t=line.getTangentAt(q);
    return {a:Math.atan2(t.y,t.x),pos:d=>[p.x-t.y*d,p.y+t.x*d]};
  };
  for(let i=0;i<n;i++){
    const q=(i+.5)/n,{a,pos}=along(q);
    const secretory=(i+4*index)%11===2;
    const height=.158+.006*Math.sin(i*1.8);
    lamina.push([...pos(0),.106]);
    brush.push([...pos(height-.003),.088]);
    // Rounded basolateral margins, an oval basal nucleus and a broad
    // apical pole. Goblet cells expand apically around their mucin vacuole.
    const profiles=Array.from({length:11},(_,j)=>{
      const a=tau*j/10;
      return {x:Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.58,
        z:Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.58};
    });
    const widths=[.02,.81,.93,1,.98,.91,.02];
    bodies.push(grid(10,6,(u,v)=>{
      const {x,z}=profiles[Math.round(10*u)];
      const k=Math.round(6*v),w=widths[k]*(secretory?.61+.4*v:1);
      const f=[0,.035,.18,.52,.87,.98,1][k];
      const pt=along(q+.493*x*w/n).pos(f*height);
      return [...pt,.043+.071*w*z];
    }));
    nuclei.set(...pos(secretory?.028:.042),.109,.022,secretory?.021:.035,.022,a);
    if(secretory){
      goblets.set(...pos(.111),.101,.037,.058,.042,a);
      for(let j=-1;j<=1;j++){
        const [xx,yy]=pos(.131-.009*j*j);
        mucin.set(xx+.017*Math.cos(a)*j,yy+.017*Math.sin(a)*j,.138,.010,.018,.008,a);
      }
    }else for(let k=0;k<6;k++){
      const b=along((i+.076+.168*k)/n);
      border.set(...b.pos(height+.013),.078,.0059,.020+.003*Math.cos(i+k),.038,b.a);
    }
  }
  put(group,combine(bodies),tissue(0xefae8a),'enterocyte');
  put(group,tube(brush,.008,142),tissue(0xfdd49d),'enterocyte');
  put(group,tube(lamina,.009,138),tissue(0xaf6567),'enterocyte');
  for(let i=0;i<42;i++){
    const y=.067+fract(i*.636)*h*.90;
    loose.set(axis(y)+radius(y)*Math.sin(21*i)*.82,y,.039,.016,.029,.016,i);
  }
  for(const batch of [nuclei,goblets,mucin,border,loose])batch.finish();

  // An ascending and a descending limb, both under the basement membrane.
  // The return limb and absorbing film share a centreline.
  const cap=(side,v)=>{
    const start=bed(x+side*.18,side);
    const y=start+(h-.098-start)*v;
    const offset=(.18+.017*Math.sin(11*y+index)*Math.sin(v*theta))*Math.sqrt(1-v**12);
    return [axis(Math.max(0,y))+side*offset,y,.086+.016*Math.sin(8*y)*Math.sin(v*theta)];
  };
  const plexus=[];
  for(const side of [-1,1]){
    const points=Array.from({length:44},(_,k)=>cap(side,k/43));
    put(group,tube(points,.035,76),tissue(side<0?0xb74354:0x475c83,'SHINE'),'capillary');
    for(let i=0;i<5;i++){
      const t=.20+.135*i;
      const from=cap(side,t),to=cap(side,t+.105);
      const mid=cap(side,t+.052);
      plexus.push(tube([from,[mid[0]-.056*side,mid[1]-.02,.098],
        [mid[0]-.047*side,mid[1]+.024,.11],to],.011,14));
    }
  }
  put(group,combine(plexus),tissue(0xad4f65),'capillary');
  const cells=instances(group,orb,18,tissue(0xab3d46,'SHINE'),'capillary');
  group.userData.circulate=state=>{
    for(let i=0;i<18;i++){
      const t=fract(state.flow*.67+i/18)*2,side=t<1?-1:1;
      const v=t<1?t:2-t;
      const [cx,cy,cz]=cap(side,v);
      cells.set(cx,cy,cz+.027,.018,.027,.010,.14*Math.sin(v*22));
    }
    cells.finish();
  };
  const lymph=Array.from({length:20},(_,i)=>{const y=i*h*.04;return [axis(y),y,.04];});
  put(group,tube(lymph,.047,38),tissue(0xdec692),'villi');
  // Bake the blind lacteal tip into villus space before applying the common
  // strain. A local mesh translation would otherwise leave it above the stalk.
  const tip=orb.clone().scale(.047,.069,.047).translate(...lymph.at(-1));
  put(group,tip,tissue(0xe2c694),'villi');
  // Surface-normal entry, short interstitial leg, then a venous segment.
  group.userData.path=side=>{
    const {pos}=along(.524+side*.017);
    return [[...pos(.384),.18],[...pos(.192),.152],[...pos(.084),.132],
      [...pos(.005),.123],cap(1,.988),cap(1,.945),cap(1,.90),cap(1,.81),cap(1,.70)];
  };
  group.userData.epithelium=along(.291).pos(.079);
  group.userData.cap=cap(1,.501);
  return group;
}
const bed=(x,s)=>-.376-.061*s+.022*Math.cos(tau*x/spacing)+.02*Math.sin(8*x+s);

function foundation(parent,paint) {
  const baseAt=x=>base+.022*Math.cos(tau*x/spacing);
  // The inter-villus crypt has an open central space down to its curved base.
  const indentation=x=>{
    const f=(fract(x/spacing)-.5)*spacing;
    return .24*Math.sqrt(Math.max(0,1-(f/.106)**2));
  };
  for(const [top,bottom,hex] of [[0,.515,0xcf8b81],[.515,.59,0xa14f72],[.59,.714,0xdfa28e]]){
    const wall=grid(310,7,(u,v)=>{
      const x=u*5.72-2.86;
      return [x,baseAt(x)-top-(bottom-top)*v-(top===0?indentation(x)*(1-v):0),-.043];
    });
    put(parent,wall,paint(hex,'FIBRE'),'villi');
  }
  for(const s of [-1,1]){
    const path=Array.from({length:152},(_,i)=>{
      const x=i/151*5.72-2.86;
      return [x,base+bed(x,s),.076];
    });
    put(parent,tube(path,.037,175),paint(s<0?0xb43f55:0x536993,'SHINE'),'capillary');
  }
  const glands=[],count=24;
  const nuclei=instances(parent,orb,4*count,paint(0x6a3958),'enterocyte');
  const cells=instances(parent,new T.CylinderGeometry(.82,1,2,8),4*count,paint(0xe4977c),'enterocyte');
  for(const slot of [-1.5,-.5,.5,1.5]){
    const x=slot*spacing;
    const line=new T.CatmullRomCurve3(Array.from({length:51},(_,k)=>{
      const a=theta*k/50;
      return new T.Vector3(x+.103*Math.cos(a),base+.022-.262*Math.sin(a),.065);
    }));
    for(let i=0;i<count;i++){
      const u=(i+.5)/count,t=line.getTangentAt(u),c=line.getPointAt(u);
      const a=Math.atan2(-t.y,-t.x);
      cells.set(c.x,c.y,c.z,.016,.042,.051,a);
      nuclei.set(c.x-.022*t.y,c.y+.022*t.x,.111,.011,.018,.013,a);
    }
    glands.push(tube(line.getPoints(44).map(p=>[p.x,p.y,.018]),.043,40));
  }
  cells.finish();nuclei.finish();
  put(parent,combine(glands),paint(0xcf866d),'enterocyte');
}

export function villi(parent,paint) {
  foundation(parent,paint);
  const row=heights.map((_,i)=>villus(parent,paint,i,i>0&&i<4));
  for(let i=0;i<6;i++){
    const unit=villus(parent,paint,i%5,false);
    unit.position.set((i-2.5)*1.03,base,-.69);
    unit.scale.set(.86,.63+.08*Math.sin(i*3.2),.9);
  }
  const routes=row.slice(1,4).map(unit=>[-1,1].map(side=>unit.userData.path(side)));
  return state=>{
    for(const [i,unit] of row.entries()){
      unit.userData.injury.value=[.042,.154,.237,.113,.052][i]*state.impaired;
      unit.userData.circulate?.(state);
    }
    // Identical to VILLUS_FORM. Endpoints stay at the epithelium and capillary
    // as villi shorten; neither the secretory crypt nor the base slides.
    const map=(index,[x,y,z])=>{
      const u=Math.max(0,Math.min(1,y/(.76*heights[index])));
      const k=row[index].userData.injury.value*u*u*(3-2*u);
      return [row[index].position.x+x*(1+.67*k),base+y*(1-k),z];
    };
    return {
      apex:map(2,[0,heights[2]+.18,0])[1],
      cell:map(2,[...row[2].userData.epithelium,.114]),
      vessel:map(2,row[2].userData.cap),
      uptake:routes.flatMap((lanes,i)=>lanes.map(path=>path.map(p=>map(i+1,p)))),
    };
  };
}
