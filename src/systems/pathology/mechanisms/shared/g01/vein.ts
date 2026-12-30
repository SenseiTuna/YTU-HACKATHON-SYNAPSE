import { type P, type Studio, mix, sin, cos, exp, pi } from './tissue.ts';

// Posterior half of a vein. Both pockets open cranially. The cusps arise
// distally from the wall and their free margins move toward the axis.
export function vein(s:Studio,x0:number,distend:(t:number)=>number,gap:(t:number)=>number,
                     bend:(y:number,t:number)=>number=()=>0) {
  const x=(y:number,t:number)=>x0+bend(y,t);
  const radius=(y:number,t:number)=>.79+.16*exp(-((y+.09)**2)/.62)+distend(t)*(.79+.17*sin(2*y));
  function wall(u:number,v:number,t:number,layer:number):P {
    const y=mix(-3.46,3.46,u),r=radius(y,t)+layer;
    return [x(y,t)+r*cos(pi*v),y,-r*sin(pi*v)];
  }
  s.sheet('Venous intima','#5c4865',62,32,(u,v,t)=>wall(u,v,t,0));
  s.sheet('External coat','#8b849a',62,32,(u,v,t)=>wall(u,v,t,.162));
  for(const side of [-1,1]) {
    for(const [a,b,c] of [[0,.038,'#dba997'],[.038,.111,'#795877'],[.111,.162,'#b4979a']] as const)
      s.sheet('Vein wall',c,62,4,(u,v,t)=>wall(u,side>0?0:1,t,mix(a,b,v)));
    const cusp=(u:number,v:number,t:number):P=>{
      const z=-.69*v,y=mix(-.85+.54*v*v,.47+.14*v*v,u);
      const rim=Math.sqrt(Math.max(.001,radius(y,t)**2-z*z));
      const inner=gap(t)*(1-v*v)+rim*v*v;
      return [x(y,t)+side*mix(rim,inner,u*(1.27-.27*u)+.066*sin(pi*u)),y,z];
    };
    s.sheet('Valve leaflet','#d9b4a7',22,15,cusp);
    s.sweep('Free margin','#ffe3c9',.032,(u,t)=>cusp(1,u,t),16,[0,1,0]);
    s.sweep('Cusp in section','#f1d2b4',.025,(u,t)=>cusp(u,0,t),18);
  }
  for(const u of [0,1])s.sheet('Cut margin','#988094',26,4,(v,q,t)=>wall(u,v,t,.162*q));
  return {x,radius};
}
