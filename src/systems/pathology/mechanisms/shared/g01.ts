import { artery as layeredArtery } from './g01/artery.ts';
import { cos, sin, pi, mix, type Studio, type P } from './g01/tissue.ts';

// An eccentric plaque can extend beyond the original centre line. A polar
// sweep about that old centre would invert the intima and fold it in front
// of the cut plane. Use the two current intimal edges as the diameter.
export function artery(s:Studio, orient:(x:number,y:number,z:number)=>P,
  growth:(t:number)=>number,height:number,center=0,width=1.52) {
  const sheet:Studio['sheet']=(name,color,n,k,form,moving,grain)=>{
    if(name!=='Endothelium') return s.sheet(name,color,n,k,form,moving,grain);
    const top:P[]=[], bottom:P[]=[];
    return s.sheet(name,color,n,k,(u,v,t)=>{
      const i=Math.round(n*u);
      if(v===0) {
        top[i]=form(u,0,t);
        bottom[i]=form(u,1,t);
      }
      const a=top[i], b=bottom[i], f=(1-cos(pi*v))/2;
      return [mix(a[0],b[0],f),mix(a[1],b[1],f),-.5*Math.hypot(a[0]-b[0],a[1]-b[1])*sin(pi*v)];
    },moving,grain);
  };
  return layeredArtery({...s,sheet},orient,growth,height,center,width);
}
