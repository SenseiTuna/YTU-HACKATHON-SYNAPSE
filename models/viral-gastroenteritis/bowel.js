import * as T from 'three';
import {grid,put,combine,instances,orb,tau,fract,tube} from './tissue.js';

const span=5.38;
const axis=x=>.097*Math.sin(1.53*x+.24)-.056*Math.cos(.94*x);
const fold=(x,a)=>.032*Math.sin(2.4*x+.3)+.015*Math.sin(6*a+3*x)
  -.153*(.5+.5*Math.cos(14*x+.38*Math.sin(5*x+a*3)+.78*Math.cos(3*a)))**2.6;
const lumenRadius=(x,a)=>.919+fold(x,a);
const radius=(x,a,f)=>f===0?lumenRadius(x,a):1.018+f*.255+.028*Math.sin(x*2.4)+.008*Math.cos(x*10+a);
function ring(x,a,f) {
  const r=radius(x,a,f);
  return [x,axis(x)+r*Math.cos(a),r*Math.sin(a)];
}
const along=u=>span*(u-.5);

function wall(model,paint) {
  const tubeWall=front=>grid(360,72,(u,v)=>ring(along(u),v*Math.PI*(front?1:-1),front?1:0));
  put(model,tubeWall(false),paint(0xc9726c,'MUCOSA BOWEL'),'bowel');
  put(model,tubeWall(true),paint(0x6dc6d5,'SHELL BOWEL',.40),'bowel',9);
  const layers=[
    [0,.13,0xffbd87],[.13,.36,0xffded0],[.36,.73,0xa54c67],[.73,.945,0xd78181],[.945,1,0xfbd2b6],
  ];
  for(const [a,b,color] of layers){
    const pieces=[];
    for(const sign of [-1,1]){
      // Expose the two cut edges and the annular wall at either end.
      pieces.push(grid(320,4,(u,v)=>{
        const x=along(u), angle=sign>0?0:Math.PI;
        const r=radius(x,angle,a)*(1-v)+radius(x,angle,b)*v;
        return [x,axis(x)+sign*r,.022*Math.sin(v*Math.PI)];
      }));
      pieces.push(grid(112,4,(u,v)=>{
        const x=sign*span*.5, angle=tau*u;
        const r=radius(x,angle,a)*(1-v)+radius(x,angle,b)*v;
        return [x+.01*sign*Math.sin(v*Math.PI),axis(x)+r*Math.cos(angle),r*Math.sin(angle)];
      }));
    }
    put(model,combine(pieces),paint(color,'FIBRE BOWEL'),'bowel');
  }
  const vessels=[];
  for(const sign of [1,-1]){
    const path=Array.from({length:88},(_,i)=>{
      const x=along(i/87);
      return [x,axis(x)+sign*(1.093+.022*Math.cos(10*x)+.017*Math.sin(7*x)),.01];
    });
    vessels.push(tube(path,.014,100));
    for(let j=0;j<17;j++){
      const [x,y]=path[3+5*j];
      vessels.push(tube([[x,y,.01],[x+.042,y-.026*sign,.014],[x+.012,y-.083*sign,.002]],.008,7));
    }
  }
  put(model,combine(vessels),paint(0xb0425c,'BOWEL'),'bowel');
  // A fine fringe along the cut mucosa locates the subsequent enlargement.
  const fringe=instances(model,orb,438,paint(0xe7997b,'BOWEL'),'villi');
  for(const sign of [-1,1])for(let i=0;i<219;i++) {
    const x=along((i+.5)/219),angle=sign>0?0:Math.PI;
    const slope=(lumenRadius(x+.003,angle)-lumenRadius(x-.003,angle))/.006;
    fringe.set(x,axis(x)+sign*(lumenRadius(x,angle)-.016),.014,.016,.039+.011*Math.sin(3.7*i),.016,
      sign*Math.atan(slope)*.6);
  }
  fringe.finish();
}

function water(model,paint) {
  const surface=grid(172,12,(u,v)=>[along(u),0,v]);
  const sheet=grid(172,18,(u,v)=>[along(u),v,0]);
  const stream=grid(172,1,(u,v)=>[along(u),v,0]);
  const ends=[-1,1].map(()=>grid(40,1,(u,v)=>[u,v,0]));
  for(const g of ends)put(model,g,paint(0x147299,'WATER BOWEL',.79),'lumen',4);
  put(model,sheet,paint(0x0b729d,'WATER BOWEL',.84),'lumen',3);
  put(model,surface,paint(0x3ebcdb,'WATER BOWEL',.87),'lumen',5);
  put(model,stream,paint(0xa1ffff,'SYMBOL BOWEL',.93),'lumen',6);
  const ripples=instances(model,orb,66,paint(0x97f5f8,'SHINE BOWEL'),'lumen');
  const altitude=(x,state)=>axis(x)-.292+state.retention*.74+
    .034*Math.sin(6.3*x-state.flow*19)+.019*Math.cos(13*x-state.flow*31);
  return state=>{
    for(const [index,g] of ends.entries()) {
      const x=(index-.5)*span,level=altitude(x,state);
      const bottom=axis(x)-lumenRadius(x,Math.PI);
      for(let j=0;j<=40;j++){
        const y=bottom+(level-bottom)*j/40;
        const z=-Math.sqrt(Math.max(0,lumenRadius(x,Math.PI)**2-(y-axis(x))**2));
        g.attributes.position.setXYZ(j*2,x,y,z);
        g.attributes.position.setXYZ(j*2+1,x,y,.048);
      }
    }
    for(let i=0;i<=172;i++){
      const x=along(i/172),y=altitude(x,state);
      const a=surface.attributes.position,b=sheet.attributes.position,c=stream.attributes.position;
      for(let j=0;j<=12;j++){
        const z=(j/12-1)*.81+.048;
        a.setXYZ(i*13+j,x,y+.013*Math.cos(4*x+6*z),z);
      }
      for(let j=0;j<=18;j++){
        const v=j/18;
        const bottom=axis(x)-lumenRadius(x,Math.PI);
        b.setXYZ(i*19+j,x,bottom*(1-v)+v*y,.048);
      }
      c.setXYZ(i*2,x,y-.017,.061);
      c.setXYZ(i*2+1,x,y+.012,.061);
    }
    for(const g of [surface,sheet,stream,...ends]){
      g.attributes.position.needsUpdate=true;
      g.computeVertexNormals();g.boundingSphere=null;
    }
    const count=22+Math.round(44*state.retention);
    for(let i=0;i<count;i++){
      const x=along(fract(.019+i*.618+state.flow*(1+.04*(i%3))))*.94;
      const y=altitude(x,state)-(.09+fract(.37*i)*(.255+.61*state.retention));
      const w=.012+.007*Math.cos(i);
      ripples.set(x,y,.093,w*(2.9+state.retention*4),w,w);
    }
    ripples.finish();
  };
}

export function bowel(parent,paint) {
  const model=new T.Group();
  parent.add(model);
  wall(model,paint);
  const flow=water(model,paint);
  const spot=new T.Vector3(0,axis(0)-lumenRadius(0,Math.PI),0);
  return {model,spot,flow};
}
