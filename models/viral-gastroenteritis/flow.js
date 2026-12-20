import * as T from 'three';
import {grid,put,orb,instances,fract} from './tissue.js';

export function arrow(parent,paint,color,filled=true) {
  const group=new T.Group();
  parent.add(group);
  const shape=new T.Shape();
  const points=filled?[[-.105,.028],[0,.153],[.105,.028],[.038,.028],[.038,-.106],[-.038,-.106],[-.038,.028]]:
    [[-.115,.018],[0,.153],[.115,.018],[.072,-.017],[0,.07],[-.072,-.017]];
  points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
  shape.closePath();
  const geom=new T.ShapeGeometry(shape);
  const edge=put(group,geom,paint(0x102331,'SYMBOL'));
  edge.scale.set(1.35,1.33,1);edge.position.z=-.006;
  put(group,geom,paint(color,'SYMBOL'));
  return group;
}

function current(parent,paint) {
  const surface=grid(136,14,(u,v)=>[u,v,0]);
  const front=grid(136,12,(u,v)=>[u,v,0]);
  const edge=grid(136,1,(u,v)=>[u,v,0]);
  const back=grid(136,1,(u,v)=>[u,v,0]);
  put(parent,back,paint(0x0b4d69,'WATER'),'lumen');
  put(parent,surface,paint(0x339ebf,'WATER',.88),'lumen',3);
  put(parent,front,paint(0x259bc4,'WATER WASH',.23),'lumen',4);
  put(parent,edge,paint(0x99fffe,'SYMBOL',.89),'lumen',6);
  const trails=instances(parent,orb,91,paint(0x7ce3f4,'SHINE'),'lumen');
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

// Solid drops enter the villus. Hollow rings leave the crypt for the lumen.
export function transport(parent,paint) {
  const fluid=current(parent,paint);
  const solid=instances(parent,orb,12,paint(0x89ffde,'SHINE'),'enterocyte');
  const hollow=instances(parent,new T.TorusGeometry(.8,.20,6,20),12,paint(0xe1c2ff,'SYMBOL'),'lumen');
  const down=[-1,1].map(()=>arrow(parent,paint,0x75ffde));
  const up=[-1,1].map(()=>arrow(parent,paint,0xe0b3ff,false));
  const parallel=[0,1,2].map(()=>arrow(parent,paint,0xb0f6ff,false));
  return (state,tops)=>{
    const y=fluid(state);
    const capacity=1-.52*state.impaired, discharge=.56+.73*state.impaired;
    for(const i of [0,1]){
      const x=i?1.145:-1.145, apex=i?tops.right:tops.left;
      const d=down[i],s=up[i];
      d.rotation.z=Math.PI;
      d.position.set(x,apex-.29,.685);
      d.scale.setScalar(1.11*capacity);
      s.position.set(x*.5,.46+.36*state.retention,.695);
      s.scale.setScalar(1.01*discharge);
      for(let j=0;j<5;j++){
        const a=fract(j/5+state.inward+i*.271);
        const b=fract(j/5+state.outward+i*.174);
        const width=.071*capacity*(.46+.54*Math.sin(Math.PI*a));
        const r=.068*discharge*(.46+.54*Math.sin(Math.PI*b));
        solid.set(x-.169*a+.03*Math.sin(a*9),apex+.34-a*1.52,.66,width,width*1.18,width);
        hollow.set(x*.5+.02*Math.sin(9*b),-.97+b*(y+.79),.65,r,r,r);
      }
    }
    for(const [i,m] of parallel.entries()){
      m.rotation.z=-Math.PI/2;
      m.scale.setScalar(.67+.29*state.retention);
      m.position.set(-.24+i*.218,y-.146,.676);
      m.visible=i===0||state.retention>i*.34;
    }
    solid.finish();hollow.finish();
    return y;
  };
}
