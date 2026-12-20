import * as T from 'three';
import {grid,put,orb,instances,fract} from './tissue.js';

function current(parent,paint) {
  const surface=grid(136,14,(u,v)=>[u,v,0]);
  const front=grid(136,12,(u,v)=>[u,v,0]);
  const edge=grid(136,1,(u,v)=>[u,v,0]);
  const back=grid(136,1,(u,v)=>[u,v,0]);
  put(parent,back,paint(0x0b4d69,'WATER'),'lumen');
  put(parent,surface,paint(0x339ebf,'WATER',.88),'lumen',3);
  put(parent,front,paint(0x259bc4,'WATER WASH',.23),'lumen',4);
  put(parent,edge,paint(0xadd6d8,'SYMBOL',.89),'lumen',6);
  const trails=instances(parent,orb,91,paint(0x83becd,'SHINE'),'lumen');
  const height=(x,state)=>1.28+.582*state.retention+.044*Math.sin(x*5.2-state.flow*23)+
    .029*Math.cos(x*8.4-state.flow*29);
  return state=>{
    for(let i=0;i<=136;i++){
      const x=(i/136-.5)*5.8,y=height(x,state);
      for(let j=0;j<=14;j++){
        const z=-1.18+j*.1265;
        surface.attributes.position.setXYZ(i*15+j,x,y+.027*Math.cos(5*z+3*x),z);
      }
      for(let j=0;j<=12;j++){
        const v=j/12;
        front.attributes.position.setXYZ(i*13+j,x,-1.06+(y+1.06)*v,.432+.16*v);
      }
      edge.attributes.position.setXYZ(i*2,x,y-.008,.609);
      edge.attributes.position.setXYZ(i*2+1,x,y+.017,.609);
      back.attributes.position.setXYZ(i*2,x,-1.12,-1.16);
      back.attributes.position.setXYZ(i*2+1,x,y,-1.16);
    }
    for(const g of [front,back,surface,edge]){
      g.attributes.position.needsUpdate=true;
      g.computeVertexNormals();g.boundingSphere=null;
    }
    const n=35+Math.round(56*state.retention);
    for(let i=0;i<n;i++){
      const x=(fract(i*.618034+state.flow*(.93+.053*Math.cos(i*4.53)))-.5)*5.47;
      const y=height(x,state)-.075-fract(i*.41781+Math.sin(i*41.4)*.17)*(.186+.586*state.retention);
      trails.set(x,y,-.063+.31*Math.sin(i*3.58),(.023+.075*state.retention)*(.51+fract(i*.81)),.014,.014);
    }
    trails.finish();
    return height(0,state);
  };
}

// A short, tapered ribbon visualizes the direction of net transepithelial
// transport. Its leading end enters the cut capillary or the open crypt;
// there is no separate conduit between these two fluid compartments.
function flux(parent,paint,absorption) {
  const n=22;
  const g=grid(n,6,()=>[0,0,0]);
  const material=paint(absorption?0x99ddca:0x8ccbe4,'WATER SHINE',.92);
  const mesh=put(parent,g,material,absorption?'enterocyte':'lumen',7);
  const p=new T.Vector3(),d=new T.Vector3();
  const line=new T.CatmullRomCurve3();
  return (points,t,width)=>{
    if(points!==line.points)line.points=points;
    // Surface-tangent sweep of a translucent pulse. Keep it at the exposed
    // cut surface so it remains legible in both en face and oblique views.
    for(let i=0;i<=n;i++){
      const u=i/n;
      const length=absorption?.38:.28;
      const f=Math.max(0,Math.min(1,t*(1+length)-length*(1-u)));
      line.getPoint(f,p);line.getTangent(f,d);
      const r=width*(.14+u)*Math.sin(Math.PI*u)**.37*Math.min(1,f*12,12*(1-f));
      for(let j=0;j<=6;j++){
        const a=j*Math.PI/3;
        g.attributes.position.setXYZ(i*7+j,p.x-d.y*r*Math.cos(a),p.y+d.x*r*Math.cos(a),
          p.z+.053+.47*r*Math.sin(a));
      }
    }
    mesh.visible=t>.005&&t<.995;
    g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.boundingSphere=null;
  };
}

export function transport(parent,paint) {
  const fluid=current(parent,paint);
  const absorption=Array.from({length:6},()=>flux(parent,paint,true));
  const secretion=Array.from({length:4},()=>flux(parent,paint,false));
  return (state,tops)=>{
    const y=fluid(state);
    for(const [i,update] of absorption.entries()){
      const points=tops.uptake[i].map(p=>new T.Vector3(...p));
      update(points,fract(state.inward*1.47+.42*i),.053-.029*state.impaired);
    }
    for(const [i,update] of secretion.entries()){
      const side=i%2?1:-1, x=i<2?-.5725:.5725;
      // Interstitium → crypt epithelium → crypt lumen → villus interval.
      // The two opposed vectors traverse opposite walls of the same gland.
      const points=[[x+side*.147,-1.262,.09],[x+side*.094,-1.256,.118],
        [x+side*.028,-1.231,.12],[x+side*.016,-1.103,.14],
        [x+side*.027,-.76,.147],[x+side*.043,-.33,.151],
        [x+side*.031,.127,.16],[x+side*.048,.48,.149],
        [x+side*.083,.83,.106],[x+side*.119,Math.min(y-.11,1.22),.041]];
      update(points.map(p=>new T.Vector3(...p)),fract(state.outward*1.41+i*.43),.024+.028*state.impaired);
    }
    return y;
  };
}
