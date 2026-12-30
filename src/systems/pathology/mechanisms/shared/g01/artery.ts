import { type Studio, type P, cos, sin, pi, exp, hash, mix, ease } from './tissue.ts';

// Open longitudinal preparation. Axial, radial and depth coordinates are mapped
// into the individual vessel frame. The eccentric mass lies under the intima.
export function artery(s:Studio, orient:(x:number,y:number,z:number)=>P, growth:(t:number)=>number,
                       height:number, center=0, width=1.52) {
  const bump=(x:number)=>exp(-(((x-center)/width)**2)*1.64);
  const pulse=(t:number)=>.022*sin(t*19);
  const shape=(x:number,a:number,t:number,layer:number)=>{
    const d=growth(t), b=bump(x)*((1-cos(a))/2)**3;
    const expansion=.27*ease(d,0,.45)*b;
    const r=1.06+pulse(t)+layer+expansion;
    const thickness=height*d*b;
    return r-(layer<0?thickness:0);
  };
  const wall=(u:number,v:number,t:number,layer:number):P=>{
    const x=mix(-3.65,3.65,u),a=pi*v,r=shape(x,a,t,layer);
    return orient(x,r*cos(a),-r*sin(a));
  };
  s.sheet('Endothelium','#ae4d4c',84,36,(u,v,t)=>wall(u,v,t,-.068));
  s.sheet('Adventitia','#cf8976',72,28,(u,v,t)=>wall(u,v,t,.31));
  const layers:[number,number,string,string][]=[
    [-.068,-.009,'#f3c6a1','Intimal surface'],[-.009,0,'#df923c','Subintimal plaque'],
    [0,.027,'#f1c195','Internal elastic lamina'],[.027,.2,'#aa4645','Tunica media'],
    [.2,.225,'#e4a378','External elastic lamina'],[.225,.31,'#d58572','Adventitia'],
  ];
  for(const side of [0,1]) {
    for(const [lo,hi,color,name] of layers) {
      if(!side && name==='Subintimal plaque')continue;
      s.sheet(name,color,96,6,(u,v,t)=>{
        const x=mix(-3.65,3.65,u),a=pi*side;
        const r=mix(shape(x,a,t,lo),shape(x,a,t,hi),v);
        return orient(x,r*cos(a),.004*sin(pi*v));
      },true,.085);
    }
  }
  for(const u of [0,1]) s.sheet('Transverse margin','#c07660',44,8,(a,v,t)=>{
    const x=mix(-3.65,3.65,u);
    const r=mix(shape(x,a*pi,t,-.068),shape(x,a*pi,t,.31),v);
    return orient(x,r*cos(pi*a),-r*sin(pi*a));
  });
  // The cap follows the inner boundary. Its core does not float in the lumen.
  function core(x:number,h:number,t:number,z=.021):P {
    const outer=shape(x,pi,t,0);
    return orient(x,-outer+h*height*growth(t)*bump(x),z);
  }
  function lipid(t:number,i:number):P {
    const x=center+(hash(i)-.5)*2.12*width;
    return core(x,.13+.71*hash(i+431),t,.025+.024*hash(i+220));
  }
  s.cells('Extracellular lipid','#ffcd6c',126,(o,i,t)=>{
    const k=growth(t), x=(hash(i)-.5)*2.12*width;
    const r=(.044+.084*hash(i+88))*bump(center+x)*ease(k,.24,.8);
    o.position.set(...lipid(t,i)); o.scale.set(r,r*.84,r*.73); o.rotation.z=sin(6*i);
  });
  for(let j=0;j<4;j++) {
    s.sweep('Fibrous cap','#ffe1ac',(u,t)=>.014*ease(growth(t),.3,.7)*sin(pi*u),
      (u,t)=>core(center+(2*u-1)*width*1.24,.92+.033*j+.009*sin(15*u+j),t,.066),48);
  }
  const floor=(x:number,t:number)=>-shape(x,pi,t,-.068);
  const flow=(u:number,t:number):P=>{
    const x=7.24*u-3.62;
    return orient(x,mix(floor(x,t),1,.48+.075*sin(u*8)),.08);
  };
  return {flow,core,floor,bump};
}
