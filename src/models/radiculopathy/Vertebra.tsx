import { useMemo } from 'react';
import { Color } from 'three';
import { basalPoint, type Region } from './Disc';
import { curve, mix, surface, tau, Tissue, type Point } from './geometry';

const cortical=new Color('#859399'),marrow=new Color('#a6aca3');
function spineBean(region:Region,height:number) {
  const side=surface(84,18,(u,v)=>{
    const r=.97+.050*(Math.abs(v-.5)*2)**2;
    const p=basalPoint(region,u*tau,r);
    return [p[0],p[1],mix(-height/2,height/2,v)+.008*Math.sin(tau*u*3)];
  },(u,v)=>cortical.clone().lerp(marrow,.35+.09*Math.sin(u*54+v*9)**2));
  const ends=[-1,1].map(sign=>surface(84,15,(u,v)=>{
    const p=basalPoint(region,u*tau,1.013*Math.max(.001,v));
    return [p[0],p[1],sign*(height/2-.010*(1-v*v))];
  },(u,v)=>marrow.clone().multiplyScalar(.90+.08*Math.sin(u*113+v*43)**2)));
  return [side,...ends];
}
interface Strut { path:Point[]; width:number[]; height:number[] }
function strut({path,width,height}:Strut) {
  const axis=curve(path);
  return surface(22,19,(u,v)=>{
    const center=axis.getPointAt(u),dir=axis.getTangentAt(u),a=tau*v;
    const index=u*(width.length-1),i=Math.floor(index),f=index-i,j=Math.min(width.length-1,i+1);
    const w=mix(width[i],width[j],f),h=mix(height[i],height[j],f);
    const l=Math.max(.0001,Math.hypot(dir.x,dir.y));
    return [center.x-dir.y/l*w*Math.cos(a),center.y+dir.x/l*w*Math.cos(a),center.z+h*Math.sin(a)];
  },(u,v)=>cortical.clone().lerp(marrow,.27+.12*Math.sin(u*15+v*57)**2));
}
function arches(region:Region,oneSide:boolean) {
  const cervical=region==='cervical';
  const far=oneSide?[-1]:[-1,1];
  const parts=[];
  for(const s of far) {
    const P=(x:number,y:number,z:number):Point=>[s*x,y,z];
    const facetY=cervical?-.62:-.66;
    parts.push(strut({path:[P(.46,-.10,.0),P(.57,-.36,.026),P(.67,facetY,.01)],
      width:[.15,.083,.12],height:[.16,.13,.13]}));
    parts.push(strut({path:[P(.68,facetY,.03),P(.47,-.82,.05),P(.18,-.91,.11),P(.04,-.92,.13)],
      width:[.13,.082,.083,.064],height:[.15,.09,.10,.085]}));
    if(cervical) {
      const hole=surface(50,14,(u,v)=>{
        const a=tau*u,b=tau*v,r=.047+.012*Math.max(0,Math.cos(a));
        return [s*(1.015+(.167+r*Math.cos(b))*Math.cos(a)),-.027+(.112+r*Math.cos(b))*Math.sin(a),.016+r*Math.sin(b)];
      },()=>cortical.clone());
      parts.push(hole);
      parts.push(strut({path:[P(.58,.048,-.01),P(.76,.069,0),P(.91,.055,.012)],
        width:[.088,.064,.052],height:[.095,.065,.046]}));
      parts.push(strut({path:[P(.50,-.25,0),P(.72,-.18,.01),P(.95,-.13,.022),P(1.20,-.16,.045)],width:[.08,.05,.044,.039],height:[.08,.06,.045,.04]}));
    } else {
      parts.push(strut({path:[P(.66,-.47,-.01),P(.92,-.50,.01),P(1.22,-.43,.055),P(1.40,-.40,.09)],
        width:[.12,.085,.070,.014],height:[.115,.093,.043,.012]}));
    }
    const facet=surface(36,20,(u,v)=>{
      const lon=tau*u,lat=(v-.5)*Math.PI,c=Math.cos(lat);
      return [s*(.65+.15*c*Math.cos(lon)),facetY+.13*c*Math.sin(lon),.02+.25*Math.sin(lat)];
    },(_u,v)=>cortical.clone().lerp(marrow,.24+.36*v));
    parts.push(facet);
  }
  const spinousBase=surface(30,16,(u,v)=>{
    const a=tau*u,lat=(v-.5)*Math.PI,c=Math.cos(lat);
    return [.126*c*Math.cos(a),-.935+.092*c*Math.sin(a),.125+.105*Math.sin(lat)];
  },()=>cortical.clone());
  parts.push(spinousBase);  if(cervical) {
    for(const s of [-1,1]){
      parts.push(strut({path:[[0,-.90,.1],[s*.042,-1.03,.15],[s*.08,-1.15,.18]],width:[.07,.053,.025],height:[.09,.063,.03]}));
    }
  }else parts.push(strut({path:[[0,-.91,.12],[0,-1.10,.15],[0,-1.27,.21]],width:[.08,.083,.027],height:[.14,.105,.052]}));
  return parts;
}
export function Vertebra({region,height,oneSide=false}:{region:Region;height:number;oneSide?:boolean}) {
  const body=useMemo(()=>spineBean(region,height),[region,height]);
  const arch=useMemo(()=>arches(region,oneSide),[region,oneSide]);
  return <group name="vertebra">
    {body.map((g,i)=><Tissue key={'b'+i} geometry={g}/>)}
    {arch.map((g,i)=><Tissue key={'a'+i} geometry={g}/>)}
  </group>;
}
